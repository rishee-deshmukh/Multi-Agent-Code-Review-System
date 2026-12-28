"""What does the full pipeline return for files with no security or performance label?

    python clean_files.py                 # dev split
    python clean_files.py --split test

compute_metrics.py cannot answer this: results/*.json keeps neither maintainability findings
nor the fixed code. This replays llm_cache/ offline (no key, no API calls). The static tools
must be installed, because their findings are part of the cache key.
"""
import argparse
import sys
from pathlib import Path

from run_eval import CACHE_DIR, SAMPLES_DIR, load_files  # also puts server/ on sys.path
from llm_cache import CachedLLM
from agents.graph import review_graph
from pipeline import analyze

AGENTS = ("security", "performance", "maintainability")
SOURCES = (*AGENTS, "synthesizer")


def _lines(text: str) -> list[str]:
    return [line.rstrip() for line in text.rstrip().splitlines()]


def tally(runs: list[tuple[str, dict]]) -> dict:
    """Count findings per source over (code, final graph state) pairs.

    "synthesizer" means findings it added itself, not ones it merged. A run with a failed
    agent is counted as failed and left out: its missing findings are not "nothing found".
    """
    totals = {"files": 0, "failed": 0, "unchanged": 0,
              "findings": dict.fromkeys(SOURCES, 0), "flagged": dict.fromkeys(SOURCES, 0)}
    for code, state in runs:
        if state.get("failed_agents"):
            totals["failed"] += 1
            continue
        totals["files"] += 1
        totals["unchanged"] += _lines(state["fixed_code"]) == _lines(code)
        counts = {agent: len(state.get(f"{agent}_issues", [])) for agent in AGENTS}
        counts["synthesizer"] = sum(i.agent_agreement == ["synthesizer"] for i in state["final_issues"])
        for source, count in counts.items():
            totals["findings"][source] += count
            totals["flagged"][source] += count > 0
    return totals


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--split", default="dev", choices=["dev", "test"])
    args = parser.parse_args()

    CachedLLM(CACHE_DIR, offline=True).install()
    runs = []
    for entry in load_files(args.split, None, None):
        if entry["labels"]:
            continue
        code = (SAMPLES_DIR / entry["file"]).read_text(encoding="utf-8")
        _, state, _ = analyze(code, Path(entry["file"]).name, entry["language"])
        runs.append((code, review_graph.invoke(state)))

    totals = tally(runs)
    files = totals["files"]
    print(f"{args.split} split: {files} clean file(s) scored, {totals['failed']} failed\n")
    if files:
        print("| source | findings | per file | files with at least one |")
        print("|---|---|---|---|")
        for source in SOURCES:
            found = totals["findings"][source]
            print(f"| {source} | {found} | {found / files:.2f} | {totals['flagged'][source]} / {files} |")
        print(f"\nfixed code returned unchanged: {totals['unchanged']} / {files}")
    if totals["failed"]:
        print(f"\nFailed files are not in the numbers above. If they are not cached yet, fill the cache with\n"
              f"python run_eval.py --system multi_agent --split {args.split} --resume")
    return int(bool(totals["failed"]))


if __name__ == "__main__":
    sys.exit(main())
