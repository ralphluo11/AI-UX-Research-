from __future__ import annotations

from typing import Any

from .models import (
    DeterministicValidation,
    PipelineStageStatus,
    ValidationIssue,
)


RULE_IDS = [
    "quote_exact_substring",
    "evidence_has_turn",
    "insight_has_evidence",
    "recommendation_has_insight",
    "rejected_evidence_excluded",
    "raw_and_final_preserved",
    "version_metadata_present",
]


def validate_report_bundle(bundle: dict[str, Any]) -> DeterministicValidation:
    evidence = _objects_by_id(bundle.get("evidence"), "evidence_id")
    insights = _objects_by_id(bundle.get("insights"), "insight_id")
    recommendations = _objects_by_id(bundle.get("recommendations"), "recommendation_id")
    report = bundle.get("report") if isinstance(bundle.get("report"), dict) else {}
    issues: list[ValidationIssue] = []

    for evidence_id, item in evidence.items():
        transcript = item.get("full_answer")
        quote = item.get("exact_quote")
        if not isinstance(transcript, str) or not isinstance(quote, str) or quote not in transcript:
            issues.append(
                _issue(
                    "quote_exact_substring",
                    "critical",
                    evidence_id,
                    "Direct quote is not an exact substring of the source answer.",
                )
            )
        if not isinstance(item.get("turn_id"), str) or not item["turn_id"].strip():
            issues.append(
                _issue(
                    "evidence_has_turn",
                    "critical",
                    evidence_id,
                    "Evidence Unit has no valid Interview Turn link.",
                )
            )
        if item.get("ai_raw") is None or item.get("human_final") is None:
            issues.append(
                _issue(
                    "raw_and_final_preserved",
                    "high",
                    evidence_id,
                    "AI raw output and human final output must both be preserved.",
                )
            )

    for insight_id, item in insights.items():
        linked_ids = _string_list(item.get("evidence_ids"))
        valid_ids = [item_id for item_id in linked_ids if item_id in evidence]
        if not valid_ids:
            issues.append(
                _issue(
                    "insight_has_evidence",
                    "critical",
                    insight_id,
                    "Insight has no valid supporting Evidence.",
                    linked_ids,
                )
            )
        rejected_ids = [
            item_id
            for item_id in valid_ids
            if str(evidence[item_id].get("review_status", "")).lower() == "rejected"
        ]
        if rejected_ids:
            issues.append(
                _issue(
                    "rejected_evidence_excluded",
                    "critical",
                    insight_id,
                    "Insight links to rejected Evidence.",
                    rejected_ids,
                )
            )

    for recommendation_id, item in recommendations.items():
        linked_ids = _string_list(item.get("insight_ids"))
        if not any(item_id in insights for item_id in linked_ids):
            issues.append(
                _issue(
                    "recommendation_has_insight",
                    "critical",
                    recommendation_id,
                    "Recommendation has no valid Insight link.",
                    linked_ids,
                )
            )

    versions = report.get("versions")
    required_versions = {"prompt", "model", "schema", "rubric"}
    if not isinstance(versions, dict) or not required_versions.issubset(versions):
        issues.append(
            _issue(
                "version_metadata_present",
                "high",
                str(report.get("report_id") or "report"),
                "Report is missing prompt, model, schema, or rubric version metadata.",
            )
        )

    direct_quotes = report.get("direct_quotes", [])
    if isinstance(direct_quotes, list):
        for index, item in enumerate(direct_quotes):
            if not isinstance(item, dict):
                continue
            evidence_id = item.get("evidence_id")
            quote = item.get("quote")
            source = evidence.get(evidence_id) if isinstance(evidence_id, str) else None
            if source is None or quote != source.get("exact_quote"):
                issues.append(
                    _issue(
                        "quote_exact_substring",
                        "critical",
                        f"report_quote_{index + 1}",
                        "Report quote does not exactly match its linked Evidence quote.",
                        [evidence_id] if isinstance(evidence_id, str) else [],
                    )
                )

    status = PipelineStageStatus.PASSED
    if any(issue.severity == "critical" for issue in issues):
        status = PipelineStageStatus.BLOCKED
    elif issues:
        status = PipelineStageStatus.FAILED
    return DeterministicValidation(
        status=status,
        checked_rule_ids=RULE_IDS,
        issues=issues,
    )


def _objects_by_id(value: Any, id_key: str) -> dict[str, dict[str, Any]]:
    if not isinstance(value, list):
        return {}
    result: dict[str, dict[str, Any]] = {}
    for item in value:
        if not isinstance(item, dict):
            continue
        object_id = item.get(id_key)
        if isinstance(object_id, str) and object_id:
            result[object_id] = item
    return result


def _string_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, str) and item]


def _issue(
    rule_id: str,
    severity: str,
    target_id: str,
    message: str,
    related_ids: list[str] | None = None,
) -> ValidationIssue:
    return ValidationIssue(
        rule_id=rule_id,
        severity=severity,
        target_id=target_id,
        message=message,
        related_ids=related_ids or [],
    )
