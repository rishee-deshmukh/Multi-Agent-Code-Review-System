# Holdout run: protocol, fixed before any model saw the files

50 files (30 with 49 firm and 2 ambiguous labels, 20 clean), written on 2026-12-28 for the checker pipeline. No file has
been sent to a model at the time of writing. The author of the files also wrote the prompts, so they share blind spots.

**Frozen:** `server/`, `taxonomy.py`, `scoring.py`, `systems.py`. They do not change until the run is scored.

**Systems:** `single_llm`, the previous pipeline (commit `4e1ac1a`), and the new pipeline. `multi_agent_no_tools`
is skipped. Both pipelines are classified with the same `taxonomy.py`.

**Pass marks**

1. At least 14 of the 20 clean files are returned unchanged.
2. The new pipeline finds at most 3 fewer labels than the old one.
3. The checker throws out at most 2 labels that the specialists had found.

`single_llm` is reported alongside, whichever way it goes. One run only: if it fails, that is the result, and any later
tuning spends this set.

(This protocol was written before the run and committed together with the result.)

## Result (one run, 2026-12-28, 485 calls, no failed files, frozen files unchanged)

| system | labels found (of 49) | false positives | precision | recall | F1 | clean files flagged (of 20) |
|---|---|---|---|---|---|---|
| `tools_only` (added after the protocol) | 32 | 20 | 0.62 [0.47–0.77] | 0.65 [0.50–0.81] | 0.63 [0.51–0.75] | 5 |
| `single_llm` | 32 | 36 | 0.47 [0.35–0.60] | 0.65 [0.48–0.84] | 0.55 [0.41–0.69] | 14 |
| previous pipeline (`4e1ac1a`) | 35 | 122 | 0.22 [0.16–0.28] | 0.71 [0.58–0.85] | 0.34 [0.26–0.41] | 20 |
| new pipeline | 40 | 16 | 0.71 [0.60–0.83] | 0.82 [0.67–0.95] | 0.76 [0.64–0.88] | 3 |

| pass mark | required | result |
|---|---|---|
| clean files returned unchanged | at least 14 of 20 | 17 (previous pipeline: 0) |
| labels found, compared with the previous pipeline | at most 3 fewer | 5 more |
| labels the checker threw out | at most 2 | 0 |

**Read with care.** The new pipeline's F1 interval (0.64–0.88) overlaps both `single_llm`'s and `tools_only`'s, so by
this repository's own rule it is not shown to be better than either. `single_llm` got no tuning and no checker: even a
clear win would show that this pipeline does better, not that splitting into agents does. The files are short, synthetic
and written by the author of the prompts.

**Found afterwards (post-hoc diagnostic; the numbers and pass marks above do not change).** Many misses are findings of
the right class on a distant line. The likely cause, not yet tested, is that prompts send code without line numbers. The
app highlights the reported line, so users see this too.

| system | misses at ±3 lines | of which same class, distant line | found at ±12 | F1 at ±12 |
|---|---|---|---|---|
| `tools_only` | 17 | 0 | 32 | 0.65 |
| `single_llm` | 17 | 8 | 40 | 0.68 |
| previous pipeline | 14 | 4 | 39 | 0.38 |
| new pipeline | 9 | 5 | 45 | 0.86 |

Of the new pipeline's other 4 misses, 3 have a finding nearby under a name the scorer does not map (`h40`, `h45`,
`h46` repeated work). Only `h47` missing validation has no related finding. These stay counted as misses.

This set is now spent: any tuning after this needs new files.
