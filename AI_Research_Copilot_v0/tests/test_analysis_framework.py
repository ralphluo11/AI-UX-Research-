import json
import unittest
from pathlib import Path

from ai_ux_core.analysis import (
    AnalysisPipeline,
    PipelineStageStatus,
    ReportJudgeService,
    ResearchLogicRepository,
    validate_report_bundle,
)


ROOT = Path(__file__).parents[1]


class AnalysisFrameworkTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repository = ResearchLogicRepository(ROOT)
        case_path = ROOT / "evals" / "report_cases" / "valid_traceability_case.json"
        self.case = json.loads(case_path.read_text(encoding="utf-8"))

    def test_all_pipeline_assets_are_linked_and_versioned(self) -> None:
        framework = self.repository.describe()

        self.assertEqual(framework["pipeline_id"], "interview_to_reviewed_report")
        self.assertEqual(framework["version"], "1.0.0")
        self.assertEqual(framework["status"], "awaiting_methodology")
        self.assertEqual(framework["asset_errors"], [])
        self.assertEqual(len(framework["stages"]), 11)
        self.assertEqual(len(framework["hard_rules"]), 7)

    def test_valid_bundle_passes_hard_validation(self) -> None:
        result = validate_report_bundle(self.case["bundle"])

        self.assertEqual(result.status, PipelineStageStatus.PASSED)
        self.assertEqual(result.issues, [])
        self.assertFalse(result.publish_blocked)

    def test_quote_mismatch_and_rejected_evidence_block_publication(self) -> None:
        bundle = json.loads(json.dumps(self.case["bundle"], ensure_ascii=False))
        bundle["evidence"][0]["exact_quote"] = "不存在于原回答的引语"
        bundle["evidence"][0]["review_status"] = "rejected"

        result = validate_report_bundle(bundle)
        rule_ids = {issue.rule_id for issue in result.issues}

        self.assertEqual(result.status, PipelineStageStatus.BLOCKED)
        self.assertTrue(result.publish_blocked)
        self.assertIn("quote_exact_substring", rule_ids)
        self.assertIn("rejected_evidence_excluded", rule_ids)

    def test_report_judge_waits_for_provider_after_hard_rules_pass(self) -> None:
        pipeline = AnalysisPipeline(self.repository)
        evaluation = ReportJudgeService(pipeline).evaluate(self.case["bundle"])

        self.assertEqual(
            evaluation["deterministic_validation"]["status"],
            "passed",
        )
        self.assertEqual(
            evaluation["judge_trace"]["status"],
            "waiting_for_provider",
        )
        self.assertEqual(
            evaluation["judge_trace"]["error"],
            "analysis_provider_not_configured",
        )

    def test_hard_rule_failure_prevents_llm_judge(self) -> None:
        bundle = json.loads(json.dumps(self.case["bundle"], ensure_ascii=False))
        bundle["insights"][0]["evidence_ids"] = ["EV-MISSING"]

        evaluation = ReportJudgeService(
            AnalysisPipeline(self.repository)
        ).evaluate(bundle)

        self.assertEqual(
            evaluation["deterministic_validation"]["status"],
            "blocked",
        )
        self.assertEqual(evaluation["judge_trace"]["status"], "blocked")
        self.assertEqual(
            evaluation["judge_trace"]["error"],
            "hard_validation_blocked_judge",
        )


if __name__ == "__main__":
    unittest.main()
