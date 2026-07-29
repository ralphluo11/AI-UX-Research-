from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class ResearchLogicConfigurationError(ValueError):
    pass


class ResearchLogicRepository:
    """Loads versioned research methodology assets without provider coupling."""

    def __init__(self, project_root: str | Path) -> None:
        self.project_root = Path(project_root).resolve()
        self.logic_root = self.project_root / "research_logic"
        self.pipeline_path = self.logic_root / "pipeline_v1.json"

    def pipeline(self) -> dict[str, Any]:
        payload = self._load_json(self.pipeline_path)
        stages = payload.get("stages")
        if not isinstance(stages, list) or not stages:
            raise ResearchLogicConfigurationError("pipeline_stages_missing")
        return payload

    def stage(self, stage_id: str) -> dict[str, Any]:
        for stage in self.pipeline()["stages"]:
            if stage.get("id") == stage_id:
                return stage
        raise ResearchLogicConfigurationError(f"unknown_pipeline_stage:{stage_id}")

    def read_prompt(self, stage_id: str) -> str:
        stage = self.stage(stage_id)
        prompt_path = stage.get("prompt")
        if not isinstance(prompt_path, str):
            raise ResearchLogicConfigurationError(f"stage_has_no_prompt:{stage_id}")
        return self._asset_path(prompt_path).read_text(encoding="utf-8")

    def read_schema(self, stage_id: str) -> dict[str, Any] | None:
        stage = self.stage(stage_id)
        schema_path = stage.get("schema")
        return self._load_json(self._asset_path(schema_path)) if isinstance(schema_path, str) else None

    def read_rubric(self, stage_id: str) -> dict[str, Any] | None:
        stage = self.stage(stage_id)
        rubric_path = stage.get("rubric")
        return self._load_json(self._asset_path(rubric_path)) if isinstance(rubric_path, str) else None

    def read_policy(self) -> dict[str, Any]:
        return self._load_json(self.logic_root / "policies" / "hard_rules_v1.json")

    def validate_assets(self) -> list[str]:
        errors: list[str] = []
        known_ids: set[str] = set()
        for stage in self.pipeline()["stages"]:
            stage_id = stage.get("id")
            if not isinstance(stage_id, str) or not stage_id:
                errors.append("stage_missing_id")
                continue
            if stage_id in known_ids:
                errors.append(f"duplicate_stage:{stage_id}")
            known_ids.add(stage_id)
            for key in ("prompt", "schema", "rubric", "policy"):
                relative = stage.get(key)
                if isinstance(relative, str) and not self._asset_path(relative).is_file():
                    errors.append(f"missing_{key}:{stage_id}:{relative}")
        return errors

    def describe(self) -> dict[str, Any]:
        pipeline = self.pipeline()
        methodology_path = self.logic_root / "inbox" / "research_methodology.md"
        methodology = methodology_path.read_text(encoding="utf-8")
        awaiting_content = "Waiting for researcher content" in methodology
        stages = []
        for index, stage in enumerate(pipeline["stages"], start=1):
            stages.append(
                {
                    "order": index,
                    "id": stage["id"],
                    "label": stage["label"],
                    "kind": stage["kind"],
                    "reasoning_effort": stage.get("reasoning_effort"),
                    "prompt_version": self._version_from_path(stage.get("prompt")),
                    "schema_version": self._version_from_path(stage.get("schema")),
                    "rubric_version": self._version_from_path(stage.get("rubric")),
                }
            )
        policy = self.read_policy()
        return {
            "pipeline_id": pipeline["pipeline_id"],
            "version": pipeline["version"],
            "status": "awaiting_methodology" if awaiting_content else "configured",
            "methodology_inbox": "research_logic/inbox/research_methodology.md",
            "asset_errors": self.validate_assets(),
            "hard_rules": [
                {
                    "id": item["id"],
                    "severity": item["severity"],
                    "description": item["description"],
                }
                for item in policy["rules"]
            ],
            "stages": stages,
        }

    def _asset_path(self, relative: str) -> Path:
        candidate = (self.logic_root / relative).resolve()
        if candidate != self.logic_root and self.logic_root not in candidate.parents:
            raise ResearchLogicConfigurationError("asset_path_outside_research_logic")
        return candidate

    @staticmethod
    def _load_json(path: Path) -> dict[str, Any]:
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError as exc:
            raise ResearchLogicConfigurationError(f"asset_not_found:{path.name}") from exc
        except json.JSONDecodeError as exc:
            raise ResearchLogicConfigurationError(f"invalid_json:{path.name}") from exc
        if not isinstance(payload, dict):
            raise ResearchLogicConfigurationError(f"asset_must_be_object:{path.name}")
        return payload

    @staticmethod
    def _version_from_path(relative: Any) -> str | None:
        if not isinstance(relative, str):
            return None
        stem = Path(relative).stem
        return stem.rsplit("_", maxsplit=1)[-1] if "_" in stem else stem
