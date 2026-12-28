from types import SimpleNamespace

from clean_files import labels_found, tally


def _issue(agent, *agreed, line=1, category="security"):
    return SimpleNamespace(agent=agent, agent_agreement=list(agreed or [agent]), line=line, category=category,
                           issue_type="SQL Injection", severity="high")


def test_tally_follows_findings_through_the_stages_and_leaves_failed_runs_out():
    untouched = {"fixed_code": "x = 1  \n\n", "final_issues": []}
    advice = {
        "fixed_code": "x: int = 1",
        "maintainability_issues": [_issue("maintainability"), _issue("maintainability")],
        "confirmed_issues": [_issue("maintainability")],
        "final_issues": [_issue("synthesizer", "maintainability"), _issue("synthesizer", "synthesizer")],
    }
    failed = {"failed_agents": ["security"], "fixed_code": "x = 1", "final_issues": []}

    totals = tally([("x = 1", untouched), ("x = 1", advice), ("x = 1", failed)])

    assert (totals["files"], totals["failed"], totals["unchanged"], totals["quiet"], totals["added"]) == (2, 1, 1, 2, 1)
    assert totals["raw"]["maintainability"] == 2 and totals["kept"]["maintainability"] == 1


def test_labels_found_shows_where_a_real_issue_was_lost():
    entry = {"file": "dev/d01.py", "labels": [
        {"line": 1, "class": "sql_injection", "category": "security", "severity": "high", "ambiguous": False}]}
    state = {"security_issues": [_issue("security")], "confirmed_issues": [], "final_issues": []}

    assert labels_found([(entry, state)]) == {
        "specialists": (1, 1), "after checker": (0, 1), "after synthesizer": (0, 1)}
