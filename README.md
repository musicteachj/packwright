# Packwright

A packaging label generator that knows **why** a label is non-compliant, and cites the rule.

**[Try it live](https://packwright.jameslittlefield.net)** · [Use it from your AI](docs/USE-FROM-YOUR-AI.md) ·
[What it does not check](docs/WHAT-IS-NOT-CHECKED.md) · [Every source it was built from](docs/SOURCES.md)

![The Packwright editor: a UPC-A label with a brand block placed too close to the bars, and the finding beside it, "The left quiet zone measures 1.33 mm; UPC-A requires 2.97 mm", citing GS1 General Specifications 26.0 §5.2.3.4, table 5-11](docs/images/editor-quiet-zone-finding.png)

Barcodes are one element of a packaging label. The rest (net quantity statements, hazard pictograms, nutrition
panels, type sizes measured in fractions of an inch) is governed by real, citable regulation. Packwright
generates print-accurate labels and checks them against that regulation, reporting each finding with the
provision behind it.

```
UPC-A label, with a brand block set against the left margin

▲ WARNING   The left quiet zone measures 1.33 mm; UPC-A requires 2.97 mm.
            GS1 General Specifications 26.0 §5.2.3.4, table 5-11

US food label, with the net quantity's type size set to the height its letters must reach

▲ WARNING   The declaration measures 2.60 mm on the lowercase "o"; a 44.6 in² panel requires 4.76 mm.
            21 CFR 101.7(i)
```

Those two findings, and their citations, are the engine's own output on two of its known-bad fixtures
(`packages/label-core/src/rules/fixtures/`), run on 2026-10-19. The same runs passed 5 other checks on the UPC-A
label and 19 on the food label, and declined one check on the food label, naming the facts it needs to run. In the
editor, clicking a finding outlines the offending element on the label.

## What makes it non-trivial

**Preview equals print, by construction.** A layout engine resolves a template plus data into a flat list of
primitives positioned in millimeters. Two renderers consume that same resolved layout, SVG for the browser and
PDFKit for export, so the preview cannot drift from the artifact. Compliance rules then run against the
_resolved geometry_, which is why a rule like "the net quantity statement must sit within the bottom 30% of the
principal display panel" can be checked at all. The second finding above is the same idea at the scale of a
letter: the rule measures the lowercase "o" the font actually prints, not the type size that was asked for.

```mermaid
flowchart LR
  doc["Label document<br/>(typed in the editor, or read from a photo and confirmed)"]
  engine["Layout engine<br/>label-core"]
  layout["ResolvedLayout<br/>primitives in millimeters"]
  svg["SVG preview<br/>(browser)"]
  pdf["PDF export<br/>(PDFKit)"]
  rules["Rules<br/>each with a citation"]
  findings["Findings<br/>editor, audit, /mcp"]
  doc --> engine --> layout
  layout --> svg
  layout --> pdf
  layout --> rules --> findings
```

![A US food label in the editor: the Nutrition Facts panel drawn to the regulation's geometry, and beside it a check that did not run, naming the facts it needs and citing 21 CFR 101.9(b)(12)(i)](docs/images/editor-us-food-label.png)

**The engine is framework-free.** `label-core` imports no Vue, no Express, no Node globals. It runs in the
browser for live preview, on the server for PDF generation, and in tests, unchanged. This is enforced
mechanically by an ESLint rule and an empty `types: []` in its tsconfig, not by convention.

**Nothing unverifiable ships.** Every regulatory constant is cited to a source document read for this project,
and every rule ships with a known-bad label asserting the exact code, severity and citation it produces. Where a
figure could not be confirmed, the rule says nothing: the quiet-zone check issues neither a pass nor a finding
for a symbology whose figures were never confirmed, because a pass resting on the general 7X minimum would
understate what the symbology requires. A confident pass on a label that will not scan is worse than no rule at
all. Golden test vectors are worked by hand from published algorithms, never produced by running the
implementation. Every such decision is written down in [what is not checked](docs/WHAT-IS-NOT-CHECKED.md),
because a clean report is only worth something if you know what it covered.

## The AI boundary

The label audit photographs an existing GHS chemical label and reports its compliance. The division of labor is
deliberate and absolute:

> **The LLM reads. The rule engine judges.**

Claude vision extracts what is printed on the label into a typed structure: the label's own data type, cut down to
what a photograph can show, and re-validated with Zod before anything is read out of it. The model is asked for no
layout and writes no prose, only values and how confident it is in each. Nothing it reads
becomes label data until a person accepts it, field by field, and what a photograph cannot show (the market, the
package capacity, the measured size) is typed by that person, never defaulted. The confirmed label then feeds the
same deterministic rules as the editor. **Every finding a user sees originates in ordinary code with a real
citation.** No compliance verdict, and no regulatory text, is ever generated by a language model: models are
fluent at producing plausible-looking CFR references, and a user has no way to tell a real one from an invented
one.

Reading a photograph spends real money, so the public demo guards it: a Cloudflare Turnstile bot check, five
reads per visitor a day, and a spend ledger that reserves each call's worst-case cost before it is sent and stops
live reads once the month's budget is spent. Anyone can also try the page with its sample label, a recorded reading
of a label printed with both DANGER and WARNING, which CLP Article 20(3) forbids, and nothing is sent to be read.

Text printed on a photographed label can at most sway what the model proposes. Its reply is held to a schema, with
closed sets for signal words and pictograms; every value waits for a person to compare it with the photo and
accept it; and the rules that judge the result are ordinary code that no model output can rewrite. Nothing anyone
types into the editor reaches a language model at all.

## Use it from your AI

Packwright also serves a public MCP server at `/mcp`, so Claude or any
assistant that speaks the Model Context Protocol can ask it about a label. Four read-only tools: `check_label`, `list_rules`, `ghs_statement_text` and `check_gtin`.
The assistant does the explaining; Packwright supplies the verdicts and the citations, so the assistant does not
have to recall them. [Use Packwright from your AI](docs/USE-FROM-YOUR-AI.md) says how to connect it.

It was built because an assistant answering alone gets label law wrong. In an evaluation on 2026-10-10, Sonnet
5.5's answers carrying a wrong or nonexistent citation fell from 33 of 36 to 20 with the tools, and it cleared no
defective label (2 without); Haiku 4.5's fell from 36 of 36 to 7. The write-up, including the new failures the
tools bring, is in [`docs/experiments/2026-10-10-mcp-with-and-without/`](docs/experiments/2026-10-10-mcp-with-and-without/),
with the re-checks after each fix beside it.

## Status

Phases 1 to 8 of [`docs/DESIGN.md`](docs/DESIGN.md) are complete. `v1.0.0` was the first release, and `v1.0.1`
the current one. The public demo has been live at https://packwright.jameslittlefield.net since 2026-11-24;
Packwright's part of the portfolio deployment is [`docs/plans/2026-11-19-portfolio-demo-readiness.md`](docs/plans/2026-11-19-portfolio-demo-readiness.md).

- **Labels:** GS1 retail (UPC-A), GHS chemical (EU CLP, and US OSHA in part) and US FDA food labels, each drawn to
  millimeter geometry, rendered to SVG and PDF from one resolved layout, and judged on what was drawn. The editor at
  `/labels/new` puts the form, the label and the findings side by side; `/rules` lists every rule with its
  citation, generated from the registry.
- **Also built:** a barcode scanner (`BarcodeDetector`, or a bundled zxing-wasm reader), saved labels changed only
  with an edit token held by the browser that saved them, the photo audit, and the `/mcp` server.
- **Checked before deployment:** on 2026-10-17, whether any source had been revised since it was read and whether
  each citation says what its finding claims ([`docs/verification-2026-10-17.md`](docs/verification-2026-10-17.md));
  on 2026-10-18, a security review of everything public, whose five must-fix findings are all fixed
  ([`docs/security-review-2026-10-18.md`](docs/security-review-2026-10-18.md)).
- **Tests:** 3,394 passing unit tests and 96 in a real browser, as of 2026-12-05. CI runs lint, formatting, type
  checks, the unit suite, the build, and the browser suite against the built server, and a weekly job scans the
  history for secrets and the dependencies for advisories.
- **Still to do by hand:** scanning a printed label with a phone. The browser suite feeds the engine's own barcode
  to a fake camera and reads it back, which is what a headless browser can prove; a printer, paper and a real
  camera are not among them ([the steps](docs/plans/2026-10-08-phone-scan-back.md)).

See [`CHANGELOG.md`](CHANGELOG.md) for detail.

## How this was built

Packwright was built by one developer working with Claude Code as a pair. The interesting part is not that an AI
wrote code; it is what kept the result trustworthy on a project whose only value is being right:

- **Invariants written down before the code** ([`CLAUDE.md`](CLAUDE.md)): never generate regulatory text, never let
  a model author a verdict or a citation, never ship a rule whose citation cannot be verified, and read the modal
  verb (*shall*, *may*) and the scope before enforcing a figure.
- **Every citation read from the primary source in the session that wrote it**, recorded beside the figure with
  the date it was read, and indexed in [`docs/SOURCES.md`](docs/SOURCES.md). An agent is as fluent at inventing a
  CFR reference as any model, so nothing was taken from memory.
- **A known-bad fixture for every rule**, golden vectors worked by hand from the published algorithm, and every fix
  checked by reverting it to confirm a named test fails.
- **A code review on every commit and a deeper one on every pull request**, both run as separate passes that did
  not see the author's reasoning. Most of the defects that mattered, including every false clearance, were found
  this way rather than by the suite, which is written down where each was fixed.

## Stack

TypeScript throughout. Vue 3 · Vite · Pinia · Tailwind v4, Express 5 · Mongoose · MongoDB, bwip-js for
symbology, PDFKit for print-accurate export, Zod for schemas shared across form validation, API validation and AI
extraction. The Anthropic SDK for the photo audit, and the MCP TypeScript SDK for `/mcp`. Vitest, Playwright,
ESLint, Prettier, `vue-tsc`, GitHub Actions.

## Running it

Requires **Node 24** (pinned in `.nvmrc`) and **npm ≥ 11**: npm 10 fails to resolve this dependency graph.

```bash
npm ci
cp apps/api/.env.example apps/api/.env
docker compose up -d   # mongo on :27017
npm run dev            # api on :3000, web on :5173
npm test
npm run lint && npm run typecheck && npm run build
```

The `.env` goes in `apps/api/`, not the repository root: `dotenv` resolves it against the working directory, and
npm runs a workspace script from that workspace. At the root it is silently ignored.

**The API will not start without `MONGODB_URI`**, and that is deliberate: a server that boots with nowhere to save
reports healthy to its load balancer and then fails on the first save, which is a worse failure than refusing to
start.

**The photo audit needs `ANTHROPIC_API_KEY`**, and without it answers 503 while everything else runs. Every live
read is also paid from a monthly budget, `AI_MONTHLY_BUDGET_USD`, which production requires with the key and which
is 0, live reads off, wherever it is unset outside production. In production the server takes one of two paths:
`AUDIT_PUBLIC=true`, open to anyone behind a Cloudflare Turnstile bot check and a per-visitor daily allowance, or
`AUDIT_API_KEY`, for the owner alone. `apps/api/.env.example` explains each variable, including the ones a
deployment behind a load balancer must set.

**Run the production image locally** with `docker compose --profile prod up -d --build`. It serves at
`http://localhost:8080`, on its own database (`packwright_prodlike`), on the public audit path with Cloudflare's test
keys, and with live reads off: its budget is fixed at 0, so nothing in it can spend money. `npm run verify:image`
builds the image and checks it the way production will run it: no `.env` inside, running as `node`, no key baked
into the client, liveness and readiness, a PDF export, and a clean stop within 30 s.

The tests need none of this. `npm run verify:build` and the browser suite start their own `mongod` through
`mongodb-memory-server`, and `npm test` needs no database at all, so a clean checkout with no Docker runs the whole
suite.

## Documentation

| File | Purpose |
|---|---|
| [`docs/WHAT-IS-NOT-CHECKED.md`](docs/WHAT-IS-NOT-CHECKED.md) | For anyone relying on a report: the requirements this tool does not check, and why |
| [`docs/USE-FROM-YOUR-AI.md`](docs/USE-FROM-YOUR-AI.md) | Connecting Packwright to Claude or another MCP client, and its limits |
| [`docs/SOURCES.md`](docs/SOURCES.md) | Every official regulation, statute, standard and specification the app was built from, with editions and links |
| [`docs/CLP-P-STATEMENT-TEXTS.md`](docs/CLP-P-STATEMENT-TEXTS.md) | Where CLP's two English texts of the precautionary statements differ, and which one is printed |
| [`docs/verification-2026-10-17.md`](docs/verification-2026-10-17.md) | Every citation and figure re-checked against its primary source before deployment |
| [`docs/security-review-2026-10-18.md`](docs/security-review-2026-10-18.md) | The security review before deployment, and its fixes |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Full design: architecture, rule sets, design system, all 8 phases |
| [`CLAUDE.md`](CLAUDE.md) | What the code must uphold: the correctness invariants, architecture and conventions |
| [`CHANGELOG.md`](CHANGELOG.md) | Development log |
