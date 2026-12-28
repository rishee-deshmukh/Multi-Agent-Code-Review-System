import json

from agents.checker import checker_agent
from agents.synthesizer_agent import synthesizer_agent
from main import app
from tests.conftest import make_issue, specialist_json
from fastapi.testclient import TestClient


def state(*issues):
    return {
        "code": "orig", "filename": "app.py",
        "security_issues": [i for i in issues if i.agent == "security"],
        "performance_issues": [i for i in issues if i.agent == "performance"],
        "maintainability_issues": [i for i in issues if i.agent == "maintainability"],
    }


def test_rejected_findings_are_dropped_and_unmentioned_ones_kept(fake_llm):
    fake_llm.respond = lambda s, u: json.dumps([
        {"index": 0, "reason": "handled", "real": False},
        {"index": 9, "real": False},       # out of range
        {"index": 1, "real": "false"},     # not a boolean: not a rejection
        "noise",
    ])
    result = checker_agent(state(make_issue(line=1), make_issue(line=2), make_issue(line=3)))
    assert [i.line for i in result["confirmed_issues"]] == [2, 3]


def test_no_findings_means_no_call(fake_llm):
    assert checker_agent(state()) == {"confirmed_issues": []}
    assert fake_llm.calls == 0


def test_checker_failure_keeps_findings_and_says_so(fake_llm):
    fake_llm.respond = lambda s, u: "not json"
    result = checker_agent(state(make_issue()))
    assert len(result["confirmed_issues"]) == 1
    assert result["failed_agents"] == ["checker"]
    assert "checker agent failed" in result["warnings"][0]


def reply(s, u):
    return json.dumps({"merged_issues": [], "new_issues": [], "summary": "s", "fixed_code": "fixed"})


def test_code_is_left_alone_when_only_advice_survives_or_nothing_was_checked(fake_llm):
    fake_llm.respond = reply
    advice_only = {"code": "orig", "confirmed_issues": [make_issue("maintainability")]}
    unchecked = {"code": "orig", "confirmed_issues": [make_issue()], "failed_agents": ["checker"]}
    assert synthesizer_agent(advice_only)["fixed_code"] == "orig"
    assert synthesizer_agent(unchecked)["fixed_code"] == "orig"
    assert synthesizer_agent({"code": "orig", "confirmed_issues": [make_issue()]})["fixed_code"] == "fixed"


def test_nothing_confirmed_returns_the_original_without_calling_the_model(fake_llm):
    result = synthesizer_agent({"code": "orig", "confirmed_issues": []})
    assert (result["final_issues"], result["fixed_code"], fake_llm.calls) == ([], "orig", 0)


def test_stream_still_finishes_when_every_finding_is_rejected(fake_llm, monkeypatch):
    import main
    import pipeline
    from limits import RequestGuard
    from tool_runner import ToolReport

    monkeypatch.setattr(pipeline, "run_tools", lambda code, language, filename=None: ToolReport())
    monkeypatch.setattr(main, "guard", RequestGuard(max_code_chars=0, per_minute=0, daily_budget=0, max_concurrent=0))
    fake_llm.respond = lambda s, u: (
        json.dumps([{"index": i, "real": False} for i in range(3)]) if "one verdict per finding" in u else specialist_json()
    )
    body = TestClient(app).post("/stream", json={"code": "print(1)", "filename": "app.py"}).text
    done = next(json.loads(line[6:]) for line in body.splitlines() if "synthesis_done" in line)
    assert (done["issues"], done["fixed_code"]) == ([], "print(1)")


def test_checker_sees_what_the_static_tools_reported(fake_llm):
    seen = []
    fake_llm.respond = lambda s, u: (seen.append(u), "[]")[1]
    tool = {"line": 10, "rule_id": "B701", "message": "autoescape is off by default"}
    checker_agent({**state(make_issue()), "security_findings": [tool]})
    checker_agent(state(make_issue()))
    assert "autoescape is off by default" in seen[0] and "STATIC ANALYSIS" not in seen[1]
