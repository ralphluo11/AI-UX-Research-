import json
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from ai_ux_core.application import build_demo_application
from ai_ux_core.llm import GeneratedProbe
from ai_ux_core.web import build_server


ROOT = Path(__file__).parents[1]


class FakeProbeGenerator:
    model_name = "fake-web-model"

    def generate(self, context, cards, hits):
        return GeneratedProbe(
            action="probe",
            proposed_question="这种情况在冰箱装满时会更明显吗？",
            probe_intent="理解装载情境",
            detected_signal="后面冻",
            information_gap="装载状态",
            candidate_hypotheses=["食物遮挡影响冷气循环"],
            grounded_card_ids=[hits[0].card_id] if hits else [],
            rationale="需要补足问题发生时的装载情境。",
        )


class InterviewWebTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        application = build_demo_application(
            ROOT,
            generator=FakeProbeGenerator(),
            load_generator_from_env=False,
        )
        cls.server = build_server(
            host="127.0.0.1",
            port=0,
            application=application,
            static_dir=ROOT / "static",
        )
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        host, port = cls.server.server_address
        cls.base_url = f"http://{host}:{port}"

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def request_json(
        self,
        path: str,
        *,
        method: str = "GET",
        payload: dict | None = None,
    ) -> tuple[int, dict]:
        data = None if payload is None else json.dumps(payload).encode("utf-8")
        request = Request(
            f"{self.base_url}{path}",
            data=data,
            method=method,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlopen(request, timeout=2) as response:
                return response.status, json.loads(response.read())
        except HTTPError as exc:
            return exc.code, json.loads(exc.read())

    def create_session(self) -> dict:
        status, session = self.request_json(
            "/api/sessions",
            method="POST",
            payload={},
        )
        self.assertEqual(status, 201)
        return session

    def test_health_and_static_participant_page(self) -> None:
        status, health = self.request_json("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")
        self.assertEqual(health["generation_mode"], "llm")
        self.assertEqual(health["model"], "fake-web-model")

        with urlopen(f"{self.base_url}/", timeout=2) as response:
            html = response.read().decode("utf-8")
        self.assertIn("AI Research Copilot", html)
        self.assertIn("/api.js", html)

        with urlopen(f"{self.base_url}/app.js", timeout=2) as response:
            app_js = response.read().decode("utf-8")
        self.assertIn("Research setup", app_js)
        self.assertIn("Evidence & insights", app_js)
        self.assertIn("Research report", app_js)

        with urlopen(f"{self.base_url}/api.js", timeout=2) as response:
            api_js = response.read().decode("utf-8")
        self.assertIn('baseUrl: ""', api_js)
        self.assertIn("createParticipantLink", api_js)

    def test_evaluation_framework_and_hard_validation_api(self) -> None:
        status, framework = self.request_json("/api/evaluation-framework")
        self.assertEqual(status, 200)
        self.assertEqual(framework["pipeline_id"], "interview_to_reviewed_report")
        self.assertEqual(framework["asset_errors"], [])
        self.assertEqual(len(framework["stages"]), 11)

        case_path = ROOT / "evals" / "report_cases" / "valid_traceability_case.json"
        case = json.loads(case_path.read_text(encoding="utf-8"))
        status, result = self.request_json(
            "/api/evaluation-framework/validate",
            method="POST",
            payload=case["bundle"],
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["deterministic_validation"]["status"], "passed")
        self.assertEqual(result["judge_trace"]["status"], "waiting_for_provider")

    def test_create_session_and_knowledge_enhanced_answer(self) -> None:
        session = self.create_session()
        self.assertEqual(session["status"], "active")
        self.assertEqual(session["current_guide_order"], 1)

        status, result = self.request_json(
            f"/api/sessions/{session['id']}/answers",
            method="POST",
            payload={
                "final_transcript": "后面的菜经常冻住，但是门边饮料不够冷。",
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["decision"]["question_source"], "knowledge")
        self.assertEqual(result["decision"]["generation_mode"], "llm")
        self.assertIn(
            "fridge_airflow_001",
            result["decision"]["retrieved_card_ids"],
        )
        self.assertEqual(result["session"]["turn_count"], 1)

    def test_complete_interview_through_api(self) -> None:
        session = self.create_session()
        answers = [
            "后面的菜经常冻住，但是门边饮料不够冷。",
            "通常就在后壁附近，塞满东西的时候更明显。",
            "蔬菜保存时间变短了，只能换一个位置。",
        ]
        result = None
        for answer in answers:
            status, result = self.request_json(
                f"/api/sessions/{session['id']}/answers",
                method="POST",
                payload={"final_transcript": answer},
            )
            self.assertEqual(status, 200)

        assert result is not None
        self.assertEqual(result["decision"]["action"], "end")
        self.assertEqual(result["session"]["status"], "completed")
        self.assertEqual(result["session"]["turn_count"], 3)

    def test_invalid_answer_does_not_mutate_session(self) -> None:
        session = self.create_session()
        status, payload = self.request_json(
            f"/api/sessions/{session['id']}/answers",
            method="POST",
            payload={"final_transcript": "   "},
        )
        self.assertEqual(status, 400)
        self.assertIn("empty", payload["error"].lower())

        status, unchanged = self.request_json(f"/api/sessions/{session['id']}")
        self.assertEqual(status, 200)
        self.assertEqual(unchanged["turn_count"], 0)

    def test_unknown_session_returns_404(self) -> None:
        status, payload = self.request_json("/api/sessions/session_missing")
        self.assertEqual(status, 404)
        self.assertEqual(payload["error"], "session_not_found")

    def test_researcher_edit_and_evaluation_export(self) -> None:
        session = self.create_session()
        status, result = self.request_json(
            f"/api/sessions/{session['id']}/answers",
            method="POST",
            payload={"final_transcript": "后面的菜经常冻住。"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["decision"]["action"], "probe")

        edited = "这种情况通常在放入哪些食物后出现？"
        status, reviewed = self.request_json(
            f"/api/sessions/{session['id']}/reviews",
            method="POST",
            payload={
                "action": "edit",
                "edited_question": edited,
                "ratings": {
                    "relevance": 5,
                    "depth": 4,
                    "neutrality": 5,
                    "grounding": 4,
                    "non_redundancy": 5,
                },
                "notes": "更贴近受访者语言",
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(reviewed["session"]["current_question"], edited)
        self.assertEqual(
            reviewed["session"]["current_question_source"],
            "researcher",
        )

        status, evaluation = self.request_json(
            f"/api/sessions/{session['id']}/evaluation"
        )
        self.assertEqual(status, 200)
        self.assertEqual(evaluation["summary"]["reviewed_count"], 1)
        self.assertEqual(evaluation["summary"]["review_actions"]["edit"], 1)
        self.assertEqual(evaluation["summary"]["average_ratings"]["relevance"], 5.0)


if __name__ == "__main__":
    unittest.main()
