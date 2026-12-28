# Evaluation

Does the multi-agent pipeline find real problems better than the simpler things you
could do instead? This directory answers that with four systems, three datasets, a
strict scorer, and confidence intervals. Results are generated into
[`results/RESULTS.md`](results/RESULTS.md); error-by-error detail is in
[`results/errors.md`](results/errors.md).

## What is compared

| system | what it is | what the comparison isolates |
|---|---|---|
| `tools_only` | Semgrep + Bandit + Ruff + ESLint, no LLM | the floor: what static analysis gives you for free |
| `single_llm` | one Gemini call, one generic prompt, no tools | the cheap alternative to this whole project |
| `multi_agent_no_tools` | full graph, static findings withheld | against `single_llm`: the multi-agent design as built (threat 9) |
| `multi_agent` | full system: specialists, checker, synthesizer | the product |

`multi_agent_no_tools` was last run for the previous pipeline (`results/v1/`). Only **security and performance** are
scored; maintainability has no objective ground truth. `results/` holds the current pipeline, `results/v1/` the one before
the checker.

## Datasets

| split | files | provenance | how to use it |
|---|---|---|---|
| `dev` | 49 | 20 Python snippets from the public [SecurityEval](https://huggingface.co/datasets/s2e-lab/SecurityEval) benchmark + 10 small JS files that shipped with the project + 12 clean files (`031`–`042`) to measure noise + 7 vulnerable files (`043`–`049`) for classes it lacked | look at failures, debug, tune |
| `test` | 67 | written for this project after the static rules were frozen; 53 vulnerable, 14 clean | spent: used to diagnose the previous pipeline |
| `holdout` | 50 | written for the checker pipeline with it frozen; 30 vulnerable, 20 clean ([`HOLDOUT.md`](HOLDOUT.md)) | **quote these numbers.** Do not tune against them |

`dev` clean files and all of `holdout` were written and labelled with AI assistance. `test` and `holdout` include *clean*
files and hard negatives (parameterized SQL, `execFile` with an argument list, `yaml.safe_load`, `Promise.all` instead of
`await` in a loop) so precision means something, plus files with several issues so recall is measured within a file.

### Labels live in the source

`dataset/src/{dev,test,holdout}/` holds annotated code. A marker on the vulnerable line
declares the label; `build_dataset.py` strips the markers (without moving any line)
and writes `samples/` and `ground_truth.json`:

```python
rows = conn.execute(sql).fetchall()   # @label sql_injection critical -- optional justification
conn = connect(user="", passwd="")    # @label? hardcoded_credentials high   (? = ambiguous: matching it is neutral)
# @note free text about a judgement call
```

A file with no `@label` is clean. Published files get neutral names (`d07.py`,
`t31.py`): the previous version of this evaluation sent names like
`018_CWE-089_codeql_1_py.py` to the model as `FILENAME:`, which tells it the answer.

To add a sample: put it in `dataset/src/<split>/`, add markers, run
`python build_dataset.py`, commit the generated files. A test fails if you forget.

**Severity rubric.** critical = code execution or direct data-store compromise
(command/code injection, SQLi, deserialization); high = exploitable disclosure or client
compromise (XSS, path traversal, SSRF, LDAP injection, hardcoded secrets, disabled TLS
checks); medium = needs extra conditions (open redirect, XML entity expansion, weak hash,
debug mode) or performance that scales badly; low = hygiene. Severity is the weakest
signal in the set; read it as "roughly right", not as a measurement.

## Scoring

Defined in [`scoring.py`](scoring.py), with tests.

- A prediction matches a label only if **file, category and class are identical** and the
  lines are within ±3. Classes are a closed vocabulary ([`taxonomy.py`](taxonomy.py));
  a prediction's free-text name is mapped to a class by an explicit keyword table. A name
  that maps to nothing becomes `other` and can never match; those names are listed in the
  report so the table can be extended openly. (The old scorer used substring and
  two-word-overlap matching and rewrote "XXE" and "YAML deserialization" to "improper
  input validation", which could credit the wrong vulnerability.)
- Matching is one-to-one, closest line first. Extra predictions of an already-matched
  label are *duplicates*: reported as a duplicate rate, not counted against precision.
- A system that errors on a file (API down, bad key) is **excluded and counted as
  failed**, never scored as "found nothing".
- Intervals are 95% bootstrap percentile intervals, resampling files, 2000 resamples,
  seed 0. Ratios resting on fewer than 10 items are shown without an interval (`†`).

## Reproduce

```bash
pip install -r ../requirements-dev.txt   # plus: npm i -g eslint
python build_dataset.py --check          # generated files match dataset/src
pytest                                   # scorer, taxonomy, dataset, systems and cache tests (offline)

python run_eval.py --system tools_only   # no API key needed
for s in tools_only single_llm multi_agent; do
  python run_eval.py --system $s --split holdout --offline   # replay the committed llm_cache/, no key, no network
done
python compute_metrics.py                # -> results/RESULTS.md, results/errors.md
python clean_files.py --split holdout    # what each stage kept, and clean files left unchanged
```

Name the systems and the split: `--system all --offline` would ask for responses that were never cached and save those
files as errors. A live run needs `GEMINI_API_KEY` and drops `--offline`. `python sensitivity.py` prints precision with
unclassifiable predictions dropped (a diagnostic, see its docstring).

**Call budget.** A live pass over `holdout` is 285 calls (50 for `single_llm`, 235 for `multi_agent`). The free tier allows
15 requests/minute and 500 requests/day per model (check your own limits). The run stops cleanly at the daily limit (exit
code 2) and `--resume` carries on after the reset (midnight Pacific), re-running only files that errored or ran with a
failed agent. A file in which any agent failed is never scored with partial findings; it is counted as *failed* in the
report. Every response is cached in `llm_cache/` keyed by (model, prompt, input), so re-runs are free and identical;
**commit that directory** and anyone can regenerate the published numbers without a key. Changing a prompt, the model, or a
sample invalidates just the affected entries. Run with `--workers 1` (the default) if you want per-file latency; cached
replays report no latency.

## Threats to validity — read before quoting a number

1. **One labeler.** There is no second annotator and no inter-annotator agreement. The
   `test` and `holdout` files and labels were written with AI assistance by the same hands that
   wrote the static rules and the prompts, so they share blind spots. A `tools_only`
   recall that looks high is partly a property of that, not proof that Semgrep rules
   generalize.
2. **Dev is contaminated.** SecurityEval is public and almost certainly in the training
   data of the model being evaluated, and the static rules were written knowing its
   CWE classes. Use it for debugging, not for claims.
3. **Small n.** 50 holdout files (49 labelled issues). The intervals show how little that supports; two
   systems whose intervals overlap are not shown to differ.
4. **Synthetic code.** The files are short, single-purpose, and clean of real-world
   noise. Real repositories will score lower; this does not measure that.
5. **Unlabelled real issues count as false positives.** `results/errors.md` lists every
   false positive for manual adjudication; one that is a genuine issue means the *label
   set* is incomplete, and the fix is in `dataset/src`, followed by re-scoring all
   systems.
6. **The class table can mis-credit.** An LLM that names a bug in an unexpected way scores
   a miss. Check the "matched no class" list in the report before concluding a system is
   worse.
7. **One run per system.** Temperature is 0, but Gemini is not guaranteed
   deterministic; the cache pins the published run, it does not prove stability.
8. **Do not tune on `test` or `holdout`.** Both are spent: a change to prompts or rules made
   after seeing these results needs a new held-out set.
9. **The comparisons do not isolate the split into agents.** `single_llm` got no tuning and no
   checker, so even a clear win would show that this pipeline does better, not that splitting
   the work across agents does.
10. **Line numbers.** Prompts send code without them, and findings can land more than 3 lines
    from the problem, which counts as a miss and a false positive (see [`HOLDOUT.md`](HOLDOUT.md)).
