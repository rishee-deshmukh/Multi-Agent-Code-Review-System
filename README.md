# Multi-Agent Code Review

Automated code review for Python and JavaScript. Static analysers (Semgrep, Bandit, Ruff, ESLint) feed three parallel
Gemini specialists (security, performance, maintainability); a checker rejects findings that do not hold up, and a
synthesizer merges, ranks and proposes fixed code. Code is only changed for a confirmed security or performance finding.
FastAPI backend with a JSON endpoint and an SSE stream, React + TypeScript UI.

The more interesting part is the evaluation: **the first multi-agent design lost to the simpler alternatives**, and the
fix for that scores higher than them, though not by enough to prove it.

**Live demo: https://code-review.risheedeshmukh.com** (free plan: the page loads at once, the backend takes a few seconds to wake after
idle, and a review takes about 10 seconds). "See an example review" replays a saved review without calling the server.

## Does the multi-agent pipeline actually work better?

### Current pipeline, on the holdout set

50 files (49 labelled issues, 20 clean), written with the pipeline frozen and the pass marks written down before any model
saw them ([`evaluation/HOLDOUT.md`](evaluation/HOLDOUT.md)). One run. Scoring is strict: a prediction counts only if file,
category and vulnerability class match a label within ±3 lines. Brackets are 95% bootstrap intervals over files.

| system | what it is | precision | recall | F1 | clean files with a false alarm | LLM calls / file | latency |
|---|---|---|---|---|---|---|---|
| `tools_only` | the four static analysers, no LLM | 0.62 [0.47–0.77] | 0.65 [0.50–0.81] | **0.63** [0.51–0.75] | 5 / 20 | 0 | 0.9 s |
| `single_llm` | one Gemini call, one generic prompt, no tools | 0.47 [0.35–0.60] | 0.65 [0.48–0.84] | **0.55** [0.41–0.69] | 14 / 20 | 1 | 1.6 s |
| previous pipeline | three specialists and a synthesizer | 0.22 [0.16–0.28] | 0.71 [0.58–0.85] | **0.34** [0.26–0.41] | 20 / 20 | 4 | 7.5 s |
| `multi_agent` | the current system, with the checker | 0.71 [0.60–0.83] | 0.82 [0.67–0.95] | **0.76** [0.64–0.88] | 3 / 20 | up to 5 (4.7) | 6.6 s |

**What this says**

- **Clean code is mostly left alone.** 17 of the 20 clean files came back unchanged; the previous pipeline changed all 20.
- **It scores highest, but this is not proven.** Its F1 interval (0.64–0.88) overlaps those of `single_llm` and
  `tools_only`, so by this project's own rule it is not shown to beat either.
- **The checker threw out no labelled issue** that the specialists had found.
- **Performance is still the weak side:** 7 of 13 labels, precision 0.37.
- **Line numbers drift.** 5 of the 9 missed labels have a finding of the right class more than 3 lines away. The likely
  cause, not yet tested, is that prompts send code without line numbers. The app highlights the reported line.

**Read before quoting these numbers.** One labeler, who also wrote the prompts; short synthetic files (at most 87 lines); one
run per system with a small "flash-lite" model; `single_llm` got no tuning. Maintainability is generated but not scored.

### What changed, and why

The first design, on an earlier held-out set of 67 files (56 labels, 14 clean):

| system | precision | recall | F1 | clean files with a false alarm |
|---|---|---|---|---|
| `tools_only` | 0.68 | 0.68 | **0.68** | 4 / 14 |
| `single_llm` | 0.59 | 0.84 | **0.70** | 12 / 14 |
| `multi_agent_no_tools` | 0.22 | 0.73 | **0.34** | 14 / 14 |
| `multi_agent` | 0.25 | 0.79 | **0.37** | 14 / 14 |

It found as much as the others but reported about three issues per clean file. Replaying the cached run showed why: the
specialists almost never returned an empty list (1 of 28 security and performance responses on clean files), nothing could
reject a finding, and the synthesizer added its own. So the specialists got a reporting bar, a checker step was added that
also sees the static findings, maintainability notes and synthesizer additions became suggestions, and code is now changed
only for a confirmed security or performance finding. These numbers replay at commit `88bfce0` and are kept in
[`evaluation/results/v1/`](evaluation/results/v1/).

**Reproduce the holdout numbers without an API key.** Every Gemini response is cached and committed, and a replay
reproduces every prediction:

```bash
make install                                   # venv + dependencies; ESLint separately: npm i -g eslint
make eval                                      # replays the holdout run and rebuilds results/RESULTS.md
cd evaluation && python clean_files.py --split holdout   # clean files left unchanged
```

The full protocol, the dev split, per-class recall and every false positive are in
[`evaluation/README.md`](evaluation/README.md), [`evaluation/results/RESULTS.md`](evaluation/results/RESULTS.md) and
[`evaluation/results/errors.md`](evaluation/results/errors.md).

## How it works

```mermaid
flowchart LR
    A[POST /review or /stream] --> B[language detection]
    B --> C[Semgrep · Bandit · Ruff · ESLint]
    C --> D[normalize findings]
    D --> E1[security agent]
    D --> E2[performance agent]
    D --> E3[maintainability agent]
    E1 --> K[checker: rejects what does not hold up]
    E2 --> K
    E3 --> K
    K --> F[synthesizer: merge, rank, fixed code]
    F --> G[ReviewResponse]
```

- `server/tool_runner.py` runs the analysers with bundled rules (`server/rules/`); a tool that fails is reported in
  `warnings`, never silently treated as "no findings".
- `server/agents/` holds one implementation of the specialist (`base.py`), the prompts, and the LangGraph fan-out/fan-in.
  `server/llm.py` is the only code that talks to Gemini (retry, rate-limit waits, JSON extraction).
- If every specialist fails, `/review` returns **502** and `/stream` emits an `error` event. A failure never looks like a clean review.
- If the checker fails, findings are kept, a warning is added and the code is returned unchanged.
- `server/pipeline.py` is shared by the API and the evaluation, so the numbers above come from the code that serves requests.
- Runtime model: `gemini-3.1-flash-lite` (`GEMINI_MODEL` to override).

## Run it

You need a [Gemini API key](https://aistudio.google.com/apikey).

```bash
cp .env.example .env            # put GEMINI_API_KEY in it
docker compose up --build       # http://localhost:8000
```

Or without Docker (Python 3.10+, Node 22):

```bash
make install && npm i -g eslint
make run                        # builds the UI, serves everything on http://localhost:8000
make dev                        # API with reload; `cd client && npm run dev` for the UI on :5173
make test                       # server, evaluation and dataset checks, all offline
```

```bash
curl -X POST localhost:8000/review -H 'Content-Type: application/json' \
  -d '{"code": "import os\nos.system(input())", "filename": "t.py"}'
```

To try it on something realistic, paste [`examples/sample.py`](examples/sample.py) or [`examples/sample.js`](examples/sample.js) into the app.
Each contains a dozen deliberate security, performance and maintainability problems (SQL injection, command injection,
N+1 queries, quadratic loops, ...).

`POST /stream` sends Server-Sent Events: `language`, `tools_done`, `security_done`, `performance_done`,
`maintainability_done`, `synthesis_done`, `done`, or `error`. Responses carry `warnings` when a tool or an agent did not run.

## Deploying

The repository ships one Docker image (API, analysers and built UI on one port; non-root; no secrets baked in).

The live demo runs on Vercel. [`vercel.json`](vercel.json) serves the UI as a static site and runs the Dockerfile as a container
service: import the repo, set `GEMINI_API_KEY`, `PORT=8000` and `TRUST_PROXY_HEADERS=true`, and deploy.

[`render.yaml`](render.yaml) deploys the same image to Render: New → Blueprint → this repo, then enter `GEMINI_API_KEY`. The free
instance has 512 MB; two simultaneous reviews fit (tested with `docker run --memory=512m`).

A public instance can spend your Gemini quota, so it is limited by environment variables (`0` disables each; all in
[`.env.example`](.env.example)): 20 000 characters per submission, 6 reviews/min per IP, 100 reviews/day overall, 3 at a time.
Set `TRUST_PROXY_HEADERS=true` only behind a proxy that sets `X-Forwarded-For`.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the server and evaluation tests with the real analysers,
checks the generated dataset files, builds the client, and smoke-tests the image without any API key.

## Limitations

- Python and JavaScript only. TypeScript files are routed to the JavaScript path, but the ESLint configuration parses plain
  JavaScript, so they produce parse errors.
- The evaluation is small and synthetic (see above). It says little about large real-world repositories.
- Large inputs can hit the model's output limit; truncated output is retried rather than repaired.
- In-memory rate limits are per process. On a host that scales to zero or runs several instances (Vercel does both), each
  instance counts separately and forgets on shutdown, so set a spend cap with the model provider.
- Some hosts put a web firewall in front of the app (Render did), which can reject a submission containing a known attack string
  (for example a literal `../../etc/passwd`) with a 403 before it reaches the server. Running the app yourself is unaffected.
- Reported line numbers can be off in longer files (see above).

## Repository layout

```
server/       FastAPI app, pipeline, agents, bundled Semgrep rules, tests
client/       React + Vite + TypeScript UI
evaluation/   dataset (annotated source), runner, scorer, results, committed LLM cache
scripts/      image smoke test
```

## License

[MIT](LICENSE)
