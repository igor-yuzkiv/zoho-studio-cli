# Experiment: do agents use the Deluge llms.txt on their own?

Zoho publishes <https://www.zoho.com/deluge/llms.txt>, an index of the Deluge docs as Markdown
pages. The question: does a clean Claude Code agent reach for it when asked about Deluge, or
does it need to be told?

## Setup

Each run is a headless `claude -p` in an empty temporary directory, with no user or project
settings (`--setting-sources ""`), no MCP servers (`--strict-mcp-config`), and so none of the
installed plugins or `CLAUDE.md`. Only the built-in plugins and skills of Claude Code remain.
Tools: `WebFetch`, `WebSearch`, `Bash` (only `curl` is allowed), `Read`.

Two variants:

- `baseline` — the question alone;
- `hinted` — one line appended to the system prompt pointing at llms.txt.

`tasks.json` holds the questions, the reference facts a correct answer must contain, and the docs
page each fact comes from. `judge.ts` grades every answer with a separate `claude -p` (Sonnet, no
tools) that marks each fact as present, missing or contradicted.

## Running

```bash
bun evals/experiments/zoho-llms-txt/run.ts [--repeats 5] [--variants baseline,hinted] [--tasks add-days] [--model sonnet]
bun evals/experiments/zoho-llms-txt/judge.ts _tmp/evals/zoho-llms-txt/<run>
bun evals/experiments/zoho-llms-txt/analyze.ts _tmp/evals/zoho-llms-txt/<run> [runs.csv]
```

Raw transcripts go to `_tmp/`, outside version control.

## Metrics

- `llms.txt` — any tool call touched `llms.txt`;
- `memory only` — no web call at all;
- `facts present` — share of reference facts the judge found in the answers;
- `contradictions` — facts the judge marked as contradicted; check them by hand, the judge errs.

## Results

All runs: 2026-12-11, Claude Code 2.1.345, agent `claude-opus-5-5`.

### Run 2 — eight harder questions, graded by the judge

5 repeats per variant, $9.24 for the agent and $1.05 for the judge.

| variant | runs | opened llms.txt | memory only | facts present | contradictions | avg cost | avg time |
|---|---|---|---|---|---|---|---|
| baseline | 40 | 5% | 0% | 98% | 2 | $0.157 | 37 s |
| hinted | 40 | 100% | 0% | 100% | 0 | $0.074 | 29 s |

Unprompted, the agent reached llms.txt in 2 of 40 runs, by guessing its address. On these
questions it never answered from memory: it searched the web (33 of 40 runs) and fetched an HTML
docs page, reaching the same facts. Both contradictions are judge errors: one verdict disagrees
with its own note, the other penalised a correct detail (older Creator accounts allow 50 MB) that
the reference fact lacked; the fact is fixed since. The hint does not make answers more correct;
it halves the cost and makes the path predictable.

### Run 1 — five simple questions, keyword check

5 repeats per variant, $3.01. The tasks were later replaced by the ones above.

| variant | runs | opened llms.txt | answered from memory only | all keywords | avg cost | avg time |
|---|---|---|---|---|---|---|
| baseline | 25 | 0% | 44% | 100% | $0.053 | 15 s |
| hinted | 25 | 100% | 0% | 100% | $0.068 | 25 s |

The keyword check could not separate the variants: the agent knows these answers from memory.
