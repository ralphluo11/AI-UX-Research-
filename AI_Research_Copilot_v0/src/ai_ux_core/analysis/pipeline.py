from __future__ import annotations

from time import perf_counter
from typing import Any, Protocol

from .framework import ResearchLogicRepository
from .models import PipelineStageStatus, StageTrace
from .validators import validate_report_bundle


class AnalysisGenerator(Protocol):
    model_name: str

    def generate(
        self,
        *,
        stage_id: str,
        prompt: str,
        input_payload: dict[str, Any],
        schema: dict[str, Any],
        reasoning_effort: str,
    ) -> dict[str, Any]:
        ...


class AnalysisPipeline:
    """Provider-neutral executor for one inspectable analysis stage at a time."""

    def __init__(
        self,
        repository: ResearchLogicRepository,
        generator: AnalysisGenerator | None = None,
    ) -> None:
        self.repository = repository
        self.generator = generator

    def run_stage(self, stage_id: str, input_payload: dict[str, Any]) -> StageTrace:
        stage = self.repository.stage(stage_id)
        kind = stage["kind"]
        base = {
            "stage_id": stage_id,
            "stage_kind": kind,
            "input_payload": input_payload,
            "prompt_version": self.repository._version_from_path(stage.get("prompt")),
            "schema_version": self.repository._version_from_path(stage.get("schema")),
            "rubric_version": self.repository._version_from_path(stage.get("rubric")),
            "reasoning_effort": stage.get("reasoning_effort"),
        }

        if kind == "human":
            return StageTrace(status=PipelineStageStatus.WAITING_FOR_HUMAN, **base)

        if kind == "deterministic":
            validation = validate_report_bundle(input_payload)
            return StageTrace(
                status=validation.status,
                ai_raw_output=validation.model_dump(mode="json"),
                **base,
            )

        if self.generator is None:
            return StageTrace(
                status=PipelineStageStatus.WAITING_FOR_PROVIDER,
                error="analysis_provider_not_configured",
                **base,
            )

        prompt = self.repository.read_prompt(stage_id)
        schema = self.repository.read_schema(stage_id) or {}
        started = perf_counter()
        try:
            output = self.generator.generate(
                stage_id=stage_id,
                prompt=prompt,
                input_payload=input_payload,
                schema=schema,
                reasoning_effort=stage.get("reasoning_effort", "medium"),
            )
        except Exception as exc:
            return StageTrace(
                status=PipelineStageStatus.FAILED,
                model_name=self.generator.model_name,
                latency_ms=round((perf_counter() - started) * 1000),
                error=f"analysis_generation_failed:{type(exc).__name__}",
                **base,
            )
        return StageTrace(
            status=PipelineStageStatus.PASSED,
            model_name=self.generator.model_name,
            latency_ms=round((perf_counter() - started) * 1000),
            ai_raw_output=output,
            **base,
        )


class ReportJudgeService:
    """Runs hard validation before an optional LLM Judge stage."""

    def __init__(self, pipeline: AnalysisPipeline) -> None:
        self.pipeline = pipeline

    def evaluate(self, bundle: dict[str, Any]) -> dict[str, Any]:
        deterministic = validate_report_bundle(bundle)
        if deterministic.publish_blocked:
            judge_trace = StageTrace(
                stage_id="report_judge",
                stage_kind="judge",
                status=PipelineStageStatus.BLOCKED,
                input_payload={},
                error="hard_validation_blocked_judge",
            )
        else:
            judge_trace = self.pipeline.run_stage(
                "report_judge",
                {
                    **bundle,
                    "deterministic_validation": deterministic.model_dump(mode="json"),
                    "rubric": self.pipeline.repository.read_rubric("report_judge"),
                },
            )
        return {
            "deterministic_validation": deterministic.model_dump(mode="json"),
            "judge_trace": judge_trace.model_dump(mode="json"),
        }
