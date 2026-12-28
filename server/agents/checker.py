"""Second look at the specialists' findings. It can reject them; nothing else in the graph can."""
import json
import logging

from agents.prompts import CHECKER_PROMPT
from agents.state import AgentState
from llm import LLMError, generate_json

logger = logging.getLogger(__name__)


def checker_agent(state: AgentState) -> dict:
    issues = (
        state.get("security_issues", []) +
        state.get("performance_issues", []) +
        state.get("maintainability_issues", [])
    )
    if not issues:
        return {"confirmed_issues": []}

    # the specialist's reasoning is left out so the checker is not argued into agreeing
    findings = [
        {"index": i, "agent": issue.agent, "issue_type": issue.issue_type,
         "line": issue.line, "evidence": issue.evidence}
        for i, issue in enumerate(issues)
    ]
    # without these the checker overruled a correct finding from its own wrong idea of a library default
    static = [
        {"line": f.get("line"), "rule": f.get("rule_id"), "message": f.get("message")}
        for f in state.get("security_findings", []) + state.get("performance_findings", [])
    ]
    static_text = (
        "\nSTATIC ANALYSIS (it can be wrong about this code, but rely on what it says about library defaults):\n"
        f"{json.dumps(static, indent=2)}\n" if static else ""
    )
    user_message = f"""
FILENAME: {state.get("filename") or "submitted_code"}
{static_text}
FINDINGS:
{json.dumps(findings, indent=2)}

SOURCE CODE:
{state["code"]}

Return one verdict per finding as a JSON array.
"""
    try:
        verdicts = generate_json(CHECKER_PROMPT, user_message, list)
    except LLMError as e:
        logger.error("checker agent failed: %s", e)
        return {
            "confirmed_issues": issues,
            "failed_agents": ["checker"],
            "warnings": [f"checker agent failed, findings were not checked and no code was changed: {e}"],
        }

    # only an explicit "real": false rejects; a missing or garbled verdict keeps the finding
    rejected = {
        v["index"] for v in verdicts
        if isinstance(v, dict) and v.get("real") is False and type(v.get("index")) is int
    }
    confirmed = [issue for i, issue in enumerate(issues) if i not in rejected]
    logger.info("Checker kept %d of %d findings", len(confirmed), len(issues))
    return {"confirmed_issues": confirmed}
