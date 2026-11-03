import json
import tempfile
import unittest
import urllib.error
from pathlib import Path

from brightdesk_ai.audit import load_config, run_audit, render_markdown


class PortfolioAuditTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.config_path = Path(self.temp.name) / "portfolio.json"
        source = Path(__file__).resolve().parents[1] / "config" / "portfolio.json"
        self.config = json.loads(source.read_text(encoding="utf-8"))
        self.config_path.write_text(json.dumps(self.config), encoding="utf-8")

    def tearDown(self):
        self.temp.cleanup()

    def test_approved_portfolio_has_exactly_ten_apps(self):
        self.assertEqual(len(load_config(self.config_path)["applications"]), 10)

    def test_rejects_an_extra_application(self):
        self.config["applications"].append({"name": "Mail", "repository": "Brightdesk-Mail"})
        self.config_path.write_text(json.dumps(self.config), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "exactly ten"):
            load_config(self.config_path)

    def test_missing_repositories_are_not_falsely_reported_as_existing(self):
        report = run_audit(self.config_path, token=None)
        missing = [x for x in report["applications"] if x["application"] in ("Lists", "Planner", "To Do", "Workspace")]
        self.assertTrue(all(x["status"] == "repository-not-created" for x in missing))

    def test_no_credential_never_claims_private_repositories_were_checked(self):
        report = run_audit(self.config_path, token=None)
        existing = [x for x in report["applications"] if x.get("repository")]
        self.assertTrue(all(x["status"] == "not-checked" for x in existing))

    def test_unauthorized_private_repo_is_reported_as_inaccessible_not_missing(self):
        def denied(_request, timeout=20):
            raise urllib.error.HTTPError("https://api.github.com", 404, "Not Found", {}, None)
        report = run_audit(self.config_path, token="test-token", opener=denied)
        pages = next(x for x in report["applications"] if x["application"] == "Pages")
        self.assertEqual(pages["status"], "inaccessible")
        self.assertIn("existence is not inferred", pages["reason"])

    def test_report_states_that_it_does_not_modify_code(self):
        report = run_audit(self.config_path, token=None)
        markdown = render_markdown(report)
        self.assertIn("read-only", markdown)
        self.assertIn("no code changes, merges, or releases", markdown)


if __name__ == "__main__":
    unittest.main()
