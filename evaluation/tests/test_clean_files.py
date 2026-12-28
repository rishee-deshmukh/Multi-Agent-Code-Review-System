from types import SimpleNamespace

from clean_files import tally


def _issue(*agreed):
    return SimpleNamespace(agent_agreement=list(agreed))


def test_tally_counts_each_source_and_leaves_failed_runs_out():
    untouched = {"fixed_code": "x = 1  \n\n", "final_issues": []}
    changed = {
        "fixed_code": "x: int = 1",
        "maintainability_issues": [_issue("maintainability"), _issue("maintainability")],
        "final_issues": [_issue("maintainability"), _issue("synthesizer")],
    }
    failed = {"failed_agents": ["security"], "fixed_code": "x = 1", "final_issues": []}

    totals = tally([("x = 1", untouched), ("x = 1", changed), ("x = 1", failed)])

    assert (totals["files"], totals["failed"], totals["unchanged"]) == (2, 1, 1)
    assert totals["findings"] == {"security": 0, "performance": 0, "maintainability": 2, "synthesizer": 1}
    assert totals["flagged"] == {"security": 0, "performance": 0, "maintainability": 1, "synthesizer": 1}
