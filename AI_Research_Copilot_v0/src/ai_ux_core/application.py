from __future__ import annotations

from pathlib import Path
from threading import RLock

from .analysis import AnalysisPipeline, ReportJudgeService, ResearchLogicRepository
from .knowledge import load_knowledge_cards
from .llm import ProbeGenerator, build_probe_generator_from_env
from .models import (
    DecisionAction,
    DecisionReview,
    GuideQuestion,
    InterviewSession,
    KnowledgeCard,
    ResearchBrief,
    ReviewAction,
)
from .orchestrator import InterviewOrchestrator
from .planner import ProbePlanner


class SessionNotFoundError(KeyError):
    pass


class InterviewApplication:
    """In-memory application layer around the provider-neutral interview core.

    The HTTP layer, a future ASR client, and tests all call the same methods.
    Replacing the in-memory session store with a database should not change the
    interview orchestration contract.
    """

    def __init__(
        self,
        brief: ResearchBrief,
        guide: list[GuideQuestion],
        knowledge_cards: list[KnowledgeCard] | None = None,
        generator: ProbeGenerator | None = None,
        project_root: str | Path | None = None,
    ) -> None:
        self.brief = brief
        self.guide = sorted(guide, key=lambda item: item.order)
        self.engine = InterviewOrchestrator(
            brief=brief,
            guide=self.guide,
            knowledge_cards=knowledge_cards,
            planner=ProbePlanner(generator=generator),
        )
        self.generator = generator
        self.logic_repository = (
            ResearchLogicRepository(project_root) if project_root is not None else None
        )
        self.analysis_pipeline = (
            AnalysisPipeline(self.logic_repository)
            if self.logic_repository is not None
            else None
        )
        self._sessions: dict[str, InterviewSession] = {}
        self._lock = RLock()

    def study_payload(self) -> dict:
        return {
            "brief": self.brief.model_dump(mode="json"),
            "guide": [question.model_dump(mode="json") for question in self.guide],
        }

    def runtime_payload(self) -> dict:
        return {
            "status": "ok",
            "generation_mode": "llm" if self.generator is not None else "deterministic",
            "model": self.generator.model_name if self.generator is not None else None,
        }

    def evaluation_framework_payload(self) -> dict:
        if self.logic_repository is None:
            return {
                "status": "not_configured",
                "asset_errors": ["research_logic_repository_not_configured"],
                "stages": [],
                "hard_rules": [],
            }
        return self.logic_repository.describe()

    def validate_report_bundle(self, payload: dict) -> dict:
        if self.analysis_pipeline is None:
            raise ValueError("research_logic_repository_not_configured")
        return ReportJudgeService(self.analysis_pipeline).evaluate(payload)

    def create_session(self) -> dict:
        with self._lock:
            session = self.engine.start()
            self._sessions[session.id] = session
            return self._session_payload(session)

    def get_session(self, session_id: str) -> dict:
        with self._lock:
            session = self._require_session(session_id)
            return self._session_payload(session)

    def submit_answer(self, session_id: str, final_transcript: str) -> dict:
        with self._lock:
            session = self._require_session(session_id)
            decision = self.engine.submit_answer(session, final_transcript)
            return {
                "decision": decision.model_dump(mode="json"),
                "session": self._session_payload(session),
            }

    def review_last_decision(
        self,
        session_id: str,
        *,
        action: str,
        edited_question: str | None = None,
        ratings: dict | None = None,
        notes: str | None = None,
    ) -> dict:
        with self._lock:
            session = self._require_session(session_id)
            if not session.turns:
                raise ValueError("No decision is available for review.")
            turn = session.turns[-1]
            if turn.decision.action != DecisionAction.PROBE:
                raise ValueError("The latest decision is not an active probe.")
            try:
                review_action = ReviewAction(action)
            except ValueError as exc:
                raise ValueError("review_action_must_be_accept_edit_or_reject") from exc

            clean_ratings = self._validate_ratings(ratings or {})
            original_question = turn.decision.proposed_question
            final_question = original_question

            if review_action == ReviewAction.EDIT:
                if not isinstance(edited_question, str) or not edited_question.strip():
                    raise ValueError("edited_question_is_required")
                edited_question = edited_question.strip()
                flags = self.engine.planner.guardrail.check(edited_question)
                if flags:
                    raise ValueError(f"edited_question_guardrail:{','.join(flags)}")
                self.engine.override_current_probe(session, edited_question)
                final_question = edited_question
            elif review_action == ReviewAction.REJECT:
                self.engine.reject_current_probe(session)
                final_question = None

            turn.review = DecisionReview(
                action=review_action,
                original_question=original_question,
                final_question=final_question,
                ratings=clean_ratings,
                notes=notes.strip() if isinstance(notes, str) and notes.strip() else None,
            )
            return {
                "review": turn.review.model_dump(mode="json"),
                "session": self._session_payload(session),
                "evaluation": self._evaluation_payload(session),
            }

    def get_evaluation(self, session_id: str) -> dict:
        with self._lock:
            return self._evaluation_payload(self._require_session(session_id))

    def _require_session(self, session_id: str) -> InterviewSession:
        try:
            return self._sessions[session_id]
        except KeyError as exc:
            raise SessionNotFoundError(session_id) from exc

    def _session_payload(self, session: InterviewSession) -> dict:
        current_order = (
            self.guide[session.current_guide_index].order
            if session.current_question is not None
            else len(self.guide)
        )
        return {
            **session.model_dump(mode="json"),
            "current_guide_order": current_order,
            "guide_question_count": len(self.guide),
            "turn_count": len(session.turns),
        }

    @staticmethod
    def _validate_ratings(ratings: dict) -> dict[str, int]:
        if not isinstance(ratings, dict):
            raise ValueError("ratings_must_be_an_object")
        allowed = {
            "relevance",
            "depth",
            "neutrality",
            "grounding",
            "non_redundancy",
        }
        clean: dict[str, int] = {}
        for key, value in ratings.items():
            if key not in allowed:
                raise ValueError(f"unknown_rating:{key}")
            if not isinstance(value, int) or isinstance(value, bool) or not 1 <= value <= 5:
                raise ValueError(f"rating_must_be_1_to_5:{key}")
            clean[key] = value
        return clean

    def _evaluation_payload(self, session: InterviewSession) -> dict:
        records = []
        rating_values: dict[str, list[int]] = {}
        action_counts = {action.value: 0 for action in ReviewAction}
        for turn in session.turns:
            review = turn.review
            if review is not None:
                action_counts[review.action.value] += 1
                for key, value in review.ratings.items():
                    rating_values.setdefault(key, []).append(value)
            records.append(
                {
                    "turn_id": turn.id,
                    "guide_question_id": turn.guide_question_id,
                    "question": turn.question,
                    "answer": turn.final_transcript,
                    "decision": turn.decision.model_dump(mode="json"),
                    "review": review.model_dump(mode="json") if review else None,
                }
            )
        averages = {
            key: round(sum(values) / len(values), 2)
            for key, values in rating_values.items()
            if values
        }
        return {
            "session_id": session.id,
            "study_id": session.study_id,
            "summary": {
                "turn_count": len(session.turns),
                "reviewed_count": sum(action_counts.values()),
                "review_actions": action_counts,
                "average_ratings": averages,
            },
            "records": records,
        }


def build_demo_application(
    project_root: str | Path,
    *,
    generator: ProbeGenerator | None = None,
    load_generator_from_env: bool = True,
) -> InterviewApplication:
    project_root = Path(project_root)
    cards = load_knowledge_cards(project_root / "knowledge" / "fridge_cards.json")
    brief = ResearchBrief(
        goal="了解用户对冷藏室温度分布的真实体验",
        target_user="家庭冰箱主要使用者",
        research_questions=["用户在什么情境下感受到温度不均？"],
        product_scope="refrigerator",
    )
    guide = [
        GuideQuestion(
            text="最近使用冰箱时，有没有让你困扰的温度问题？",
            intent="发现温度相关问题",
            research_question_id="rq_1",
            order=1,
            max_followups=1,
        ),
        GuideQuestion(
            text="这个问题对你保存食物造成了什么影响？",
            intent="理解结果和严重性",
            research_question_id="rq_1",
            order=2,
            max_followups=0,
        ),
    ]
    if generator is None and load_generator_from_env:
        generator = build_probe_generator_from_env()
    return InterviewApplication(
        brief=brief,
        guide=guide,
        knowledge_cards=cards,
        generator=generator,
        project_root=project_root,
    )
