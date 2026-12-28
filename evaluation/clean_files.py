"""Stage by stage: what survives for clean files, and are real issues still found?

    python clean_files.py                 # dev split
    python clean_files.py --split test

compute_metrics.py cannot answer this: results/*.json keeps neither maintainability findings,
the checker's verdicts nor the fixed code. This replays a response cache offline (no key, no
API calls). The static tools must be installed, because their findings are part of the cache key.
"""
import argparse
import sys
from pathlib import Path

from run_eval import CACHE_DIR, SAMPLES_DIR, load_files  # also puts server/ on sys.path
from llm_cache import CachedLLM
from scoring import Label, Pred, match_file
from taxonomy import classify
from agents.graph import review_graph
from pipeline import analyze

AGENTS = ("security", "performance", "maintainability")
SCORED = ("security", "performance")
STAGES = ("specialists", "after checker", "after synthesizer")


def _lines(text: str) -> list[str]:
    return [line.rstrip() for line in text.rstrip().splitlines()]


def _is_advice(issue) -> bool:
    return not set(issue.agent_agreement) & set(SCORED)


def tally(runs: list[tuple[str, dict]]) -> dict:
    """Count what happens to (code, final graph state) pairs for clean files.

    A run with a failed agent is counted as failed and left out: its missing findings are not
    "nothing found". "quiet" is a file left with no security or performance finding at all.
    """
    totals = {"files": 0, "failed": 0, "unchanged": 0, "quiet": 0, "added": 0,
              "raw": dict.fromkeys(AGENTS, 0), "kept": dict.fromkeys(AGENTS, 0)}
    for code, state in runs:
        if state.get("failed_agents"):
            totals["failed"] += 1
            continue
        totals["files"] += 1
        totals["unchanged"] += _lines(state["fixed_code"]) == _lines(code)
        totals["quiet"] += all(_is_advice(i) for i in state["final_issues"])
        totals["added"] += sum(i.agent_agreement == ["synthesizer"] for i in state["final_issues"])
        for agent in AGENTS:
            totals["raw"][agent] += len(state.get(f"{agent}_issues", []))
            totals["kept"][agent] += sum(i.agent == agent for i in state.get("confirmed_issues", []))
    return totals


def labels_found(runs: list[tuple[dict, dict]]) -> dict:
    """{stage: (matched, total)} over (ground-truth entry, final graph state) pairs that did not fail."""
    found = {stage: [0, 0] for stage in STAGES}
    for entry, state in runs:
        if state.get("failed_agents"):
            continue
        name = entry["file"]
        labels = [Label(name, l["line"], l["class"], l["category"], l["severity"], l["ambiguous"]) for l in entry["labels"]]
        issues = {
            "specialists": state.get("security_issues", []) + state.get("performance_issues", []),
            "after checker": state.get("confirmed_issues", []),
            "after synthesizer": state["final_issues"],
        }
        for stage in STAGES:
            preds = [Pred(name, i.line, classify(i.issue_type, i.category), i.category, i.severity, i.issue_type)
                     for i in issues[stage] if i.category in SCORED]
            result = match_file(name, preds, labels)
            found[stage][0] += len(result.tp)
            found[stage][1] += len(result.tp) + len(result.fn)
    return {stage: tuple(pair) for stage, pair in found.items()}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--split", default="dev", choices=["dev", "test", "holdout"])
    parser.add_argument("--cache-dir", type=Path, default=CACHE_DIR)
    args = parser.parse_args()

    CachedLLM(args.cache_dir, offline=True).install()
    clean, labelled = [], []
    for entry in load_files(args.split, None, None):
        code = (SAMPLES_DIR / entry["file"]).read_text(encoding="utf-8")
        _, state, _ = analyze(code, Path(entry["file"]).name, entry["language"])
        result = review_graph.invoke(state)
        if entry["labels"]:
            labelled.append((entry, result))
        else:
            clean.append((code, result))

    totals = tally(clean)
    files = totals["files"]
    failed = sum(bool(s.get("failed_agents")) for _, s in [*clean, *labelled])
    print(f"{args.split} split: {files} clean file(s) scored, {failed} file(s) failed\n")
    if files:
        print("| clean files | specialist findings | kept by the checker |\n|---|---|---|")
        for agent in AGENTS:
            print(f"| {agent} | {totals['raw'][agent]} | {totals['kept'][agent]} |")
        print(f"\nadded by the synthesizer: {totals['added']}")
        print(f"no security or performance finding: {totals['quiet']} / {files}")
        print(f"fixed code returned unchanged: {totals['unchanged']} / {files}\n")
    print("| real issues found | matched labels |\n|---|---|")
    for stage, (matched, total) in labels_found(labelled).items():
        print(f"| {stage} | {matched} / {total} |")
    if failed:
        print(f"\nFailed files are not in the numbers above. If they are not cached yet, fill the cache with\n"
              f"python run_eval.py --system multi_agent --split {args.split} --resume")
    return int(bool(failed))


if __name__ == "__main__":
    sys.exit(main())
