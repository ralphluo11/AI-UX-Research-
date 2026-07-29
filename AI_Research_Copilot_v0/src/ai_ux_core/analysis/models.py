from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from ..models import ModelMixin, new_id, now_utc


class PipelineStageStatus(str, Enum):
    PENDING = "pending"
    PASSED = "passed"
    FAILED = "failed"
    BLOCKED = "blocked"
    WAITING_FOR_PROVIDER = "waiting_for_provider"
    WAITING_FOR_HUMAN = "waiting_for_human"


@dataclass(kw_only=True)
class ValidationIssue(ModelMixin):
    rule_id: str
    severity: str
    target_id: str
    message: str
    related_ids: list[str] = field(default_factory=list)


@dataclass(kw_only=True)
class DeterministicValidation(ModelMixin):
    status: PipelineStageStatus
    checked_rule_ids: list[str]
    issues: list[ValidationIssue] = field(default_factory=list)

    @property
    def publish_blocked(self) -> bool:
        return any(issue.severity == "critical" for issue in self.issues)


@dataclass(kw_only=True)
class StageTrace(ModelMixin):
    stage_id: str
    stage_kind: str
    status: PipelineStageStatus
    trace_id: str = field(default_factory=lambda: new_id("trace"))
    prompt_version: str | None = None
    schema_version: str | None = None
    rubric_version: str | None = None
    model_name: str | None = None
    reasoning_effort: str | None = None
    latency_ms: int | None = None
    input_payload: dict[str, Any] = field(default_factory=dict)
    ai_raw_output: dict[str, Any] | None = None
    human_final_output: dict[str, Any] | None = None
    error: str | None = None
    created_at: Any = field(default_factory=now_utc)
