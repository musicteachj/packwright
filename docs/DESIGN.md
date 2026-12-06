# Packwright — packaging label compliance generator

## Context

`barcode-crud` is a working portfolio piece: Vue 2.6 + Vuetify 2 + Express + MongoDB, generating 8 barcode
formats and printing them through the browser dialog. The goal is to expand the idea into a **packaging label
generator** — barcodes are one element of a packaging label, and the surrounding content is governed by real,
citable regulation. That regulatory depth is the differentiator: not "an app that draws labels," but "an app
that knows why a label is non-compliant and cites the rule."

**Decision: build this as a new repository**, with `barcode-crud` kept intact as a separate portfolio piece.
Nothing meaningful survives the transition — `vue-barcode` is 1D-only, `printd` prints HTML at browser scale
rather than physical dimensions, the flat `Barcode` model can't express a label document, and Vue 2/Vuetify 2
have been EOL since Dec 2023. Expanding in place would mean replacing every layer while the old code
constrains each step. The knowledge ports; the code does not.

**Scope decisions made during brainstorming:**

| Decision | Choice |
|---|---|
| Positioning | Portfolio piece. Real rules, real citations — but no liability posture, auth, or billing. |
| Label types | GS1 retail product, GHS chemical, US food (FDA) |
| Editing model | Guided template wizard (not a free-form canvas) |
| Scanning | Yes — modern lib, feeding the retail wizard |
| AI | Vision-based label audit only. LLM extracts; deterministic engine judges. |
| Design | New system, derived from print production. ANSI Z535.4 severity scale in Z535.1 colors, IBM Plex, graphite/paper. |
| Stack | Vue 3 + Vite + TS + Pinia, Tailwind v4 + shadcn-vue, Express + Mongoose + MongoDB |

The wizard model is deliberate: because the template owns layout, compliance can be **enforced** rather than
merely suggested. A free-form canvas would undermine the one thing that makes this project interesting.

---

## Architecture

### The central idea

A **layout engine produces a resolved layout** — a flat list of primitives positioned in millimetres — and
**two renderers consume it**: SVG for the browser preview, PDFKit for the export.

```
template + data + stock ──► layout engine ──► ResolvedLayout (mm)
                                                    │
                                        ┌───────────┴───────────┐
                                        ▼                       ▼
                                   SVG renderer            PDFKit renderer
                                   (browser preview)       (server export)
```

This guarantees preview == print, which is the property a label generator lives or dies on. It also means the
compliance rules run against the *resolved layout*, so a rule like "net quantity must sit in the bottom 30% of
the principal display panel" is checked against actual computed geometry rather than intent.

### Repository shape

npm workspaces — no extra monorepo tooling needed at this size.

```
packwright/
packages/label-core/     @packwright/label-core — plain TypeScript, zero framework dependency
  gs1/                   check digits, AI table, element strings, Digital Link URIs, SSCC
  geometry/              mm/in/pt units, X-dimension ↔ magnification, quiet zones, PDP area
  symbology/             bwip-js adapter — physical-size-correct symbol generation
  templates/             per-label-type element definitions and anchors
  layout/                template + data + stock → ResolvedLayout
  rules/                 validators returning Findings with regulation citations
  render/                toSVG(layout) · toPDF(layout, pdfkitDoc)

apps/web/                Vue 3 + Vite + Pinia + Tailwind v4 + shadcn-vue
apps/api/                Express + Mongoose + PDFKit
```

`label-core` having no Vue dependency is not incidental — it is what lets the same layout and rule code run in
the browser for live preview and on the server for PDF generation.

### Key dependencies

- **[bwip-js](https://github.com/metafloor/bwip-js/)** (MIT) — the library that makes this project viable.
  90+ symbologies including [GS1-128, GS1 DataMatrix, GS1 Digital Link DataMatrix, and GS1 Digital Link QR
  Code](https://github.com/metafloor/bwip-js/wiki/BWIPP-Barcode-Types). Framework-agnostic. It has **no
  PDFKit output** — an earlier draft of this document said otherwise. What it has is better for us: a
  pluggable `DrawingContext`, so one adapter emits our own millimetre primitives and both renderers consume
  them. `render`, `raw`, `toSVG` and `drawingSVG` are present in both its browser and node builds; only
  `toCanvas` and `toBuffer` differ, so `label-core` stays platform-identical.
- **[PDFKit](https://npm-compare.com/pdf-lib,pdfkit,pdfmake)** — chosen over pdf-lib because it is built for
  low-level precise positioning and custom vector drawing and includes an SVG path parser. pdf-lib is oriented
  toward modifying existing PDFs, which is not the problem here.
- **BarcodeDetector API + zxing-wasm fallback** — replaces Quagga.js, which has been unmaintained for years.
  Dramatically less code than the current 880-line `Scan.vue`.
- **Zod** — one schema per label type, shared between client form validation and API validation. It also
  doubles as the vision-extraction contract via `zodOutputFormat` (see the AI layer below), so a single schema
  definition drives three consumers.
- **`@anthropic-ai/sdk`**: Claude vision extraction on the API server. Model `claude-opus-5-5`, at effort `high`.

### Tooling

| Concern | Choice |
|---|---|
| Node | 24 LTS (Active) |
| Package manager | npm workspaces — matches the old repo, no extra tooling to learn |
| Test runner | **Vitest** across all three packages |
| Component tests | Vue Test Utils on Vitest |
| API tests | Vitest + Supertest |
| Coverage | `@vitest/coverage-v8` |
| E2E | **Playwright** — critical paths only, not a suite |
| Lint | ESLint flat config + `eslint-plugin-vue` + `eslint-plugin-vuejs-accessibility` |
| Format | Prettier + `prettier-plugin-tailwindcss`, plus `.editorconfig` |
| Typecheck | **`vue-tsc`**, not bare `tsc` |
| Pre-commit | `simple-git-hooks` + `lint-staged` on staged files |
| CI | GitHub Actions — lint, typecheck, test, build |
| Deploy | Docker → ECR → **AWS ECS Fargate**, matching the existing portfolio infrastructure |

Vitest rather than Jest is a deliberate change from the old repo: Vite is already the build tool, and Vitest
shares its transform pipeline, so there is no second config to keep in sync.

Three of those are easy to omit and each prevents a real class of problem:

- **`vue-tsc` rather than bare `tsc`.** Plain `tsc` does not type-check inside `<template>` — it sees the SFC's
  script block and stops. This app binds a lot of computed geometry into templates, so template-level type
  errors are exactly the kind it would otherwise ship. The CI typecheck step runs `vue-tsc --noEmit`.
- **`prettier-plugin-tailwindcss`.** Sorts utility classes into canonical order on save. Removes a whole
  category of diff noise and makes "is this class already applied twice" answerable by looking.
- **`eslint-plugin-vuejs-accessibility`.** The design section commits to specific accessibility behaviour; a
  lint rule can't verify all of it, but it catches the baseline — missing alt text, unlabelled form controls,
  click handlers on non-interactive elements — so the commitment isn't purely aspirational.

Playwright is deliberately scoped small: the responsive collapse at each breakpoint, a keyboard-only walk of
the editor, the finding → canvas highlight, and a PDF export whose page box is asserted after download. Those
four are hard to check by hand every time and cheap to automate. Everything else stays in Vitest.

### Deployment

> **Superseded for the AWS layout on 2026-11-19.** The table and pipeline below are the plan of 2026-10: a Fargate
> task on the old shared cluster, with Secrets Manager. Packwright now deploys through `portfolio-infra` (AWS CDK:
> ECS tasks on one EC2 instance behind a shared load balancer, secrets in SSM Parameter Store), as Phase 8 below
> and `docs/plans/2026-11-19-portfolio-demo-readiness.md` record. The section is kept for its reasoning.

**Phase 8 work — nothing here is provisioned until the app is finished.** It then slots into the shared
portfolio infrastructure already running `barcode-crud` rather than standing up anything new. Per
`DEPLOYMENT.md` in the old repo:

| Resource | Existing | For this app |
|---|---|---|
| ECS cluster | `portfolio-cluster` | **reuse** |
| Load balancer | `portfolio-alb` (cost split across apps) | **reuse** — add a listener rule |
| Region | `us-east-1` | same |
| Database | MongoDB Atlas (external) | same cluster, new database |
| ECR repo | `barcode-crud` | `packwright` |
| ECS service + task def | `barcode-service` / `barcode-task` | `packwright-service` / `packwright-task` |
| Target group | `barcode-tg-service` | `packwright-tg-service` |
| Route 53 | `barcode.jameslittlefield.net` | `packwright.jameslittlefield.net` |
| Secrets Manager | `barcode-mongo-uri` | `packwright-mongo-uri` **+ `packwright-anthropic-key` + `packwright-audit-key`** |
| Logs | CloudWatch `/ecs/barcode-crud` | `/ecs/packwright` |

Marginal cost is roughly **$3–4/month**, since the ALB — the expensive part at ~$17/month — is already paid
for and shared.

Deploy pipeline is the same shape as the old repo's `.github/workflows/deploy.yml`: push to `main` → build
image → push to ECR → render task definition → update the ECS service with `wait-for-service-stability`, with
the deployment circuit breaker handling rollback. The ALB target group checks liveness at `/health/live`, which
does not ask the database (since 2026-11-22), so a Mongo outage cannot have every task restarted in a loop;
`/health` stays the readiness check a deploy's smoke test reads.

**Single container, as before.** Even though the repo is a workspace, the production build compiles `apps/web`
to static assets that `apps/api` serves — so this is one ECS service, not two. Same pattern as `barcode-crud`,
and it keeps the marginal cost at one Fargate task.

**One new thing to get right:** the Anthropic API key is a server-side secret. It goes in Secrets Manager and
is injected into the task definition — it must never reach the browser bundle. This is part of why vision
extraction lives in `apps/api` rather than being called from the client.

**And the audit key beside it (2026-10-18; reversed for the public demo on 2026-11-18, see Phase 8's "Public
photo reads").** `AUDIT_API_KEY` is required in production whenever
`ANTHROPIC_API_KEY` is set, and the server refuses to start without it, because an audit open to anyone spends
a budget anyone can exhaust (`docs/security-review-2026-10-18.md`, finding 3 and James's decision). It is never in
the bundle either: the audit page asks the person using it to type it in. **Since 2026-11-21** production starts
without it when `AUDIT_PUBLIC` is true, the audit page has no key field, and the key, now the owner's path alone,
is sent by the owner's own client in an `X-Audit-Key` header.

### Data model

```ts
LabelDocument {
  _id, name, labelType: 'gs1-retail' | 'ghs-chemical' | 'us-food',
  templateId,
  stock:  { widthMm, heightMm, marginMm },
  data:   <discriminated union by labelType>,
  createdAt, updatedAt
}
```

Findings are computed, never stored — they must always reflect the current rule set.

---

## The rule sets

Each rule is a pure function returning `Finding { severity, code, message, citation, elementId }`. The citation
field is what makes the compliance panel credible rather than decorative.

### GS1 retail product label

- GTIN mod-10 check digit; GTIN-8/12/13/14 normalisation
- Magnification constrained to **80–200%** of nominal; X-dimension derived from it
- Quiet zones: **9X left and right for UPC-A**, 9X left / 7X right for UPC-E, **7X** general
- GS1 Digital Link URI syntax — canonical form plus the convenience alphas (`/gtin/`, `/lot/`, `/ser/` for AIs
  01, 10, 21), with attributes such as expiry in the query string
- Sunrise 2027 guidance: place the 2D symbol adjacent to the linear symbol during transition
- Placement warnings: seams, curves, quiet-zone intrusion

### GHS chemical label

Six required elements — product identifier, signal word, hazard statements, pictograms, precautionary
statements, supplier identification.

- **Signal word precedence — CLP Article 20(3)**, verbatim: "Where the signal word 'Danger' is used on the
  label, the signal word 'Warning' shall not appear on the label."
- **Pictogram precedence — CLP Article 26**, which has five rules, not two, and they are not all suppression.
  Verbatim from the consolidated text: if GHS01 applies, GHS02 and GHS03 are **optional**; if GHS06 applies,
  GHS07 **shall not appear**; if GHS05 applies, GHS07 shall not appear **for skin or eye irritation**; if
  GHS08 applies for respiratory sensitisation, GHS07 shall not appear for skin sensitisation or skin and eye
  irritation; if GHS02 or GHS06 applies, GHS04 is **optional**. Treating the two "optional" rules as mandatory
  suppression would report violations that do not exist.
- 9 pictograms, red square-on-point border
- EU CLP sizing (Annex I §1.2.1). **Verified 2026-09-11** against the consolidated text
  `02008R1272 — EN — 01.09.2025 — 029.003`, Table 1.3. Three things the earlier summary here got wrong or
  left out:
  - The **2008 original is the wrong source.** Its Table 1.3 has no pictogram column at all — that was added
    by amendment — and its area rule measures "the surface area of the harmonised label" where the current
    text measures "the minimum surface area of the label dedicated to the information required by Article 17".
  - The label figure for ≤ 3 L is qualified **"If possible, at least 52 × 74"** in the legal text. Only that
    band is so qualified, so it is a weaker requirement than the three above it and a rule must not report it
    with the same severity.
  - Table 1.3 gives a pictogram dimension per band: 10 × 10 (16 × 16 if possible) ≤ 3 L, 23 × 23 to 50 L,
    32 × 32 to 500 L, 46 × 46 above. Read as the **square's own edge**, not the bounding box of the rotated
    square — §1.2.1.3's 1 cm² floor and the table's 10 × 10 agree exactly on that reading and differ by a
    factor of two on the other. See `ghs/labelDimensions.ts`.
- **Small containers. Corrected 2026-09-12** — the summary here was wrong in four ways. Read from the eCFR
  text of **29 CFR 1910.1200(f)(12)** and from **CLP Annex I 1.5**:
  - It is not a permission to use a fold-out label. It applies the other way round: (f)(12)(i) applies only
    where the manufacturer "can demonstrate that it is **not feasible** to use pull-out labels, fold-back
    labels, or tags containing the full label information".
  - The threshold is "**less than or equal to** 100 ml", not "under 100 mL".
  - The required set is the product identifier, pictogram(s), signal word, the **manufacturer's name and phone
    number**, and **a statement that the full label information is on the immediate outer package** — the last
    two were missing here entirely.
  - There is a second tier at **≤ 3 ml** that this summary never mentioned, where any label interfering with
    normal use means no label is required beyond the product identifier.
  - CLP is a different rule, not the same one renumbered: Annex I 1.5.2.1 grants a **permission** to omit
    statements at **≤ 125 ml** for listed hazard categories, and 1.5.1.2 sets a minimum inner-package set of
    pictograms, product identifier and the supplier's name and telephone number — with no signal word and no
    outer-package statement.
- Surface the compliance deadlines in the UI. **Corrected 2026-09-11** — the dates previously given here
  ("substances 19 Jul 2026, mixtures 19 Jan 2028") were wrong, and were in any case superseded by an
  extension. Read from the eCFR text of **29 CFR 1910.1200(j)**, issue date 2026-09-09:

  | Paragraph | Who | Deadline |
  |---|---|---|
  | (j)(2)(i) | Substances — manufacturers, importers, distributors | 19 May 2026 *(passed)* |
  | (j)(2)(ii) | Substances — employers | 20 Nov 2026 |
  | (j)(3)(i) | Mixtures — manufacturers, importers, distributors | 19 Nov 2027 |
  | (j)(3)(ii) | Mixtures — employers | 19 May 2028 |

  The distinction between the manufacturer date and the employer date is the part that was lost; they are
  six months apart in both rows and apply to different people.

### US food label (21 CFR 101)

- **PDP area calculation** — rectangular: `h × w`; cylindrical: `40% × (h × circumference)`; other shapes:
  `40% of total surface`
- **Net quantity type size by PDP area** — 21 CFR 101.7(i): ≤5 in² → 1/16"; >5–25 in² → 1/8";
  >25–100 in² → 3/16"; >100–400 in² → 1/4"; >400 in² → 1/2". Add 1/16" where the declaration is blown,
  embossed or molded into the surface rather than printed on it.
- **Which letter is measured is 101.7(h)(2), and it is conditional. Corrected 2026-09-12** — this line
  previously said "measured by the lowercase 'o'" flatly, and cited 101.7(i), which is only the table. The
  text reads: "Letter heights pertain to upper case or capital letters. When upper and lower case or all lower
  case letters are used, it is the lower case letter 'o' or its equivalent that shall meet the minimum
  standards." Capitals are the default; the "o" is the exception. `NET WT 12 OZ` is judged on its capitals,
  and assuming the "o" always applies over-demands type by a third. Neither is the em: for IBM Plex Sans an em
  is 1.433 capitals or 1.852 "o"s, so a rule comparing a requirement against `TextPrimitive.fontSizeMm`
  directly clears type at 54% of the legal minimum.
- **21 CFR 101.105 does not exist.** Much of the secondary literature cites it for net quantity; it was this
  same section's number until **81 FR 59129** (29 Aug 2016) redesignated it as 101.7, out of subpart G, where
  FDA noted it had never belonged. Paragraph letters survived unchanged. Cite 101.7, always.
- Net quantity in the **bottom 30% of the PDP** — 101.7(f), with its own exemption for panels of 5 in² or
  less.
- **Dual metric and inch/pound units are statutory, not 21 CFR 101. Corrected 2026-09-12** — this line filed
  them under part 101. FDA proposed SI declarations in 1993 and never took final action; 81 FR 59129 says so
  while renumbering the section. The requirement is **15 U.S.C. 1453(a)(2)**, from the Fair Packaging and
  Labeling Act as amended in 1992, with exceptions for random packages at (a)(3)(A)(ii) and foods packaged at
  the retail store level at (a)(6).
- Nutrition Facts panel — format selected by package size across the six approved variants (vertical,
  dual-column, tabular, linear, aggregate, bilingual); 13 mandatory nutrients; %DV column
- **The Nutrition Facts type scale is binding; its rule weights are not. Established 2026-09-12.** 21 CFR
  101.9 states type sizes numerically — ≥16 pt bold for Calories except in the tabular displays, ≥10 pt bold
  for Serving size (≥9 pt tabular), ≥8 pt for the nutrient block, ≥6 pt or all upper case at 1/16 inch
  minimum on small packages, ≥1 pt leading and ≥4 pt for the nutrient rows. Those can ship as rules.
  The **bar and rule thicknesses cannot**, because they are recommended rather than required. 101.9 defers to
  the graphic fifteen times ("as shown in paragraph (d)(12)") and says only that "for uniformity of
  presentation, FDA **strongly recommends** that the nutrition information be presented using the graphic
  specifications set forth in appendix B to part 101". Appendix B is two images and 55 words of boilerplate,
  and the figures are in neither the regulation, the 292,000-word preamble to the 2016 final rule (81 FR
  33742, which mentions "hairline" once and defines it as "a thin line"), nor the 2018 technical amendment
  (83 FR 65493, which corrects errors in both 2016 rules and states no bar or rule weights; re-read 2026-10-17).

  **Corrected 2026-09-12.** This entry previously concluded the figures were "stated nowhere" and that the
  renderer would have to use house defaults. They are stated — in FDA's own illustrations, [The New Nutrition
  Facts Label — Examples of Different Label Formats](https://www.fda.gov/media/99151/download): "All labels
  enclosed by ½ point box rule within 3 point of text measure", "7 pt rule", "3 pt rule", "¼ pt rule centered
  between nutrients (2 pt leading above and below)". That document had been fetched while reaching the
  original conclusion and could not be read, and "I could not read it" was recorded as "it does not say".
  The renderer follows those figures and cites them; because the document is guidance, **no rule judges a bar
  weight**. Same shape as the GHS pictogram artwork: draw what can be verified, record what cannot.

  The illustrations also specify Helvetica — "Text in bold font is Helvetica Black; text not bolded is
  Helvetica Regular". That one is **not** followed. 101.9 requires only an "easy-to-read type style", and
  this project embeds IBM Plex, whose letter heights `text/metrics.ts` measures and every type-size rule
  depends on. A face this build cannot measure would turn those rules into guesses.
- **Nine** major allergens including sesame — "Contains" statement or in-line parenthetical
- Ingredient list in descending order by weight; manufacturer/packer/distributor name and address
- FDA's front-of-pack "Nutrition Info box" is **proposed, not final. Re-checked 2026-09-12** against the
  Federal Register: proposed at **90 FR 5426** (16 Jan 2025), comment period extended by 90 FR 19664 (9 May
  2025), and no final rule twenty months on. **Decision: defer it entirely** rather than build it behind a
  flag. A proposed rule changes materially before finalisation, so a UI built against this one is speculative
  work that will need redoing; recording the deferral costs nothing and reverses the day it is finalised.

---

## The AI layer — label audit from a photo

This is the fourth AI-integration pattern in the portfolio, after prompt/response, tool use, and RAG:
**multimodal extraction behind a hard verification boundary.**

### The boundary

> **The LLM reads. The rule engine judges.**

Claude vision is very good at looking at a label photo and reporting what's on it — signal word, net quantity,
H-statements, ingredient list. That's perception: fuzzy input, structured output. It is also *fluent* at
declaring a label non-compliant and citing a regulation, sometimes wrongly. The deterministic rule engine
already answers that correctly.

So extraction feeds the existing validators, and **every finding the user sees comes from deterministic code
with a real citation**. No compliance verdict is ever generated by a language model. Documenting this boundary
in the README is part of the deliverable — the restraint is the point.

Three hard rules, enforced in code, not just prompt text:

1. **Never generate H- or P-statements.** They are codified fixed strings looked up by code from a table. A
   paraphrased "H225 Highly flammable liquid and vapour" is a non-compliant label.
2. **Never author the compliance verdict or the citation.**
3. **Never fill a field silently.** Extracted values arrive as unverified with confidence surfaced, and the
   user confirms before they become label data.

### The extraction contract

Define this in `label-core` in phase 1, long before any extraction code exists — it is what makes the SDS path
and the eval harness additive later rather than a refactor:

```ts
ExtractionResult<T> {
  fields:   Record<FieldPath, { value, confidence, sourceRegion? }>
  warnings: ExtractionWarning[]
}
```

The photo path produces one. An SDS-PDF path would produce one. An eval harness scores anything that produces
one. New producers plug into an existing socket.

### Implementation

Server-side, in `apps/api`. Claude vision with structured outputs — `output_config.format` built with
`zodOutputFormat` from `@anthropic-ai/sdk/helpers/zod`.

**Corrected 2026-09-15**, from running it rather than reading about it. This section said the format was built
from "the **same Zod schema** the wizard form already validates against, so extraction cannot return a shape
the wizard can't consume". Two things in that are wrong.

- **The schema is a projection of the form's, not the form's.** `GhsRequest` carries `pictogramSideMm`,
  `stock` and the type defaults; handing those to a vision model invites it to invent layout it cannot see.
  Extraction supplies content. The physical facts a photograph cannot show — the regime, the package
  capacity, the measured label size — come from the user, and none of them is defaulted, because
  `DEFAULT_GHS_STOCK` is the CLP minimum for its band and defaulting it would hand `ghs/label-dimensions` a
  guaranteed pass on a label nobody measured.
- **`output_config.format` constrains types and keys and nothing else.** The SDK's `transformJSONSchema`
  keeps `type`, `description`, `title`, `format`, `items`, `required` and a forced
  `additionalProperties: false`, and appends everything else to the description as prose — so an enum and a
  pattern arrive as advice, not as constraints, even though the API itself supports `enum`. The guarantee is
  real only because the reply is re-validated with the real schema on receipt. That makes a schema violation
  a second clean-error path alongside refusal, rather than an edge case.

Three things to get right, all easy to miss:

- **Check `stop_reason === "refusal"` before reading `response.content`.** Claude Opus 5.5 runs safety
  classifiers, biology among them since 5.5 ("What's new in Claude Opus 5.5", read 2026-11-18), which a
  chemical label can brush against; a declined request returns HTTP 200 with empty or partial content.
- **Find the text block by type, never by position.** This entry used to say that indexing `content[0]`
  breaks on a refusal, which understates it in the more awkward direction. Two live calls with identical
  parameters returned different layouts — `[thinking, text]` against one image, `[text]` against another,
  because adaptive thinking decides per request. A positional read is *intermittently* wrong on the success
  path, which is the kind of wrong that survives a green suite.
- **High-resolution vision is automatic** on Opus 5.5, 2576 px on the long edge, so don't downsample below
  it. Do normalise to it: the API downsamples anything larger anyway, so capping the long edge at 2576 loses
  nothing and keeps the request small. And Claude receives **no image metadata**, so a phone photograph
  carrying EXIF orientation 6 is read on its side unless the pixels themselves are rotated first.

Flow: capture → extract → present every field as unverified with confidence → user confirms → the confirmed
data enters the wizard's normal path → existing validators run unchanged.

### Deliberately deferred (the contract makes these cheap to add)

- **SDS → GHS label.** PDF upload, Section 2 GHS classification extraction, prefill the GHS wizard. Claude
  accepts PDFs directly as `document` content blocks.
- **Eval harness.** Golden label images with hand-verified ground truth, per-field accuracy scored in CI.
  Possible only because the rule engine gives you ground truth to score against — but the labelled dataset is
  real manual work.

---

## Design system

### The idea

The visual language comes from **print production and technical specification**: die lines, registration
marks, dimension callouts and spec sheets, not SaaS dashboard convention. That isn't decoration. It is the
actual visual vocabulary of the industry the app serves, and it is almost unused on the web.

### Severity follows ANSI Z535

The decision everything else follows from. Two standards are involved, and citing the wrong one is easy:
**ANSI Z535.4** (Product Safety Signs and Labels) defines the signal words, and therefore the scale: DANGER,
WARNING, CAUTION, NOTICE. **[ANSI Z535.1](https://www.safetysign.com/what-is-ansiz5351)** (Safety Colors)
defines only the colors they are printed in: red, orange, yellow and blue, with green for safety instructions.
That scale is precisely the shape of a compliance findings panel.

So the app's own error states use the hazard-communication standard of its own subject matter. Nothing
arbitrary, and it explains itself in one sentence during a demo.

| Finding severity | Signal word and color | A finding the rules produce |
|---|---|---|
| Blocking | DANGER, red | A GTIN whose check digit is wrong, so no symbol can be drawn |
| Violation | WARNING, orange | A quiet zone narrower than the specification requires |
| Advisory | CAUTION, yellow | A Digital Link that uses the deprecated convenience alphas |
| Guidance | NOTICE, blue | A container small enough for the small-container exemption |

A blocking finding means the label is non-compliant as drawn. Where part of the label could not be drawn at
all, as with that check digit, Export is disabled; otherwise Export asks for confirmation before it goes ahead.
A check that passed is shown in green with the word PASS, which is the app's own word, not a Z535.4 signal
word, and the passes are collapsed at the bottom of the list.

Never color alone: every severity carries an icon and a text label.

Two kinds of entry are deliberately not verdicts, and sit apart below the findings, under a divider headed "Not
verdicts". **Cannot be checked** is something the engine cannot certify on this drawing,
such as a pictogram frame with no symbol in it. **Checks that did not run** names a rule that stood down
because the label has not stated what it needs; each entry says what to state, with "State" links that jump to
the field, and carries an "A limit of this tool" tag where the limit is the tool's rather than the label's.
Neither uses a severity color.

### Chrome and canvas

**Deep graphite chrome, true paper-white canvas**: the design-tool convention (Figma, InDesign), where the
artboard floats on a neutral field. Two reasons it's right here rather than merely conventional:

1. **The label must read as paper.** It is the artifact; everything else is apparatus.
2. **The ANSI palette requires it.** Safety colors are high-chroma by design, meant to be legible across a
   factory floor. On white they are aggressive; on graphite they are calm and readable. The chrome is derived
   from the palette, not chosen ahead of it.

Graphite is warm-neutral (ink, not blue-black) so paper-white reads warm against it rather than glaring. The
interface is dark only.

### Typography

**IBM Plex Sans + IBM Plex Mono** ([OFL, open source](https://github.com/IBM/plex)), each in two weights only,
Regular (400) and SemiBold (600).

- Designed as the typeface of an engineering company, for technical UI: the brief matches exactly
- Plex Sans's figures sit cleanly alongside Plex Mono in tabular contexts. This matters concretely: dimensions
  update live as you type, and non-tabular figures make the readout jitter on every keystroke
- It does not carry the Inter/Roboto "generated app" signal

Mono for anything that is an identifier or a measurement: GTINs, element strings
`(01)09506000134352(10)ABC7`, H-codes, millimeter values. Sans for everything else.

### Motifs

- **Dimension callouts**: thin rules with tick ends and a measurement label, straight out of engineering
  drawing. Used literally on the canvas: the label's size under every preview, and, with the Dimensions overlay
  on, a callout under each barcode symbol. The app is about measuring things against a standard, so
  measurement notation *is* the brand.
- **Registration target on a dimension line**: the logo mark (`BrandMark.vue`), chosen in Claude Design on
  2026-10-17 as direction 2b. A registration target whose horizontal arm ends in dimension ticks, set in
  `chrome-100`; until then the mark was the font glyph ⊕ in `notice` blue. The rounds, the masters and the reasons
  are in `docs/design/logo/README.md`. Claude Design also specified it as a loading indicator (one turn every
  2.4 s, still under reduced motion), kept in `brand/loading-indicator.css` for the day the app has something to
  wait on.
- **Crop marks** at the canvas corners.

### Density and anti-patterns

Spec-sheet dense, on a 4px rhythm. Hairline rules in preference to cards; small interface type (mostly 12 and
14px) with generous line-height. Lavish whitespace reads as marketing; this is a professional instrument.

Explicitly avoided: **purple/pink gradients** (the current generated-app signature), glassmorphism, floating
cards with large shadows, emoji as icons, uniformly rounded corners. The subject matter is exacting; the
interface should look exacting.

---

## Screens

| Route | Purpose |
|---|---|
| `/` | Landing, the portfolio front door. Three labels (GS1, GHS, FDA food) rendered live in the page by the same engines the PDF export uses, and a grid of dimensions traced to their sources. |
| `/labels` | Saved labels: the labels this browser saved, one row each with its name, type, date and a Delete that confirms inline. The app keeps 1,000 labels and removes each one 7 days after its last change, and 30 days after it was first saved at the latest. |
| `/labels/new` | The editor, on a new, unsaved document: the GS1 starter label on a fresh load, or otherwise whatever the editor last held, unnamed and no longer attached to a saved label. The audit's "Open in the editor" also lands here. The label type is chosen with the select in the editor header. |
| `/labels/:id` | **The editor**, on a saved label. This is the app. Only the browser that saved a label can change it; anyone else can Save as new. |
| `/audit` | Photo or camera label audit (mobile-first), with a sample label that needs no audit key. |
| `/rules` | The rule catalog: every encoded rule with its citation, browsable. |
| `/design` | The interface catalog: the severity colors and every form control, rendered by the app's own components. |
| any other path | A 404 page that names the missing path. |

`/rules` renders the rule registry directly, and it is the single strongest proof of domain depth anywhere in
the app.

### The editor

```
┌─ mark · type ▾ · name ─── Save · Save as new · Export PDF ────┐
│ Form       │            Preview             │ Compliance      │
│            │                                │ ▲ 1  ✓ 5  □ 1   │
│ Product    │      ┌──────────────┐          │ ▲ WARNING       │
│ Symbol     │   ⌐  │              │  ⌐       │   Left quiet    │
│ Stock      │      │  paper-white │          │   zone 1.33 mm, │
│ Artwork    │      │    label     │          │   needs 2.97 mm │
│ Digital    │   ⌐  │              │  ⌐       │   GS1 Gen Specs │
│ Link       │      └──────────────┘          │                 │
│            │      |◄── 60.00 mm ──►|        │ NOT VERDICTS    │
│            │                                │ □ Cannot be     │
│            │   Fit · 100% · 200%            │   checked       │
│            │   ☑ Quiet zones  ☐ Dimensions  │                 │
│            │                                │ ▸ ✓ 5 passed    │
└────────────┴────────────────────────────────┴─────────────────┘
```

- **Header.** The mark, the label type select, the label's name (required to save), its save state, Save,
  Save as new (on saved labels only), and Export PDF.
- **Left rail (380px): the form.** Sectioned, **not stepped**. A linear stepper fights label editing, where you
  jump between fields constantly. Sections stay open, and many show a status figure in their heading, such as
  "12 digits" or "60 × 40 mm".
- **Center: the preview.** True-scale SVG on the neutral field, with crop marks and the label's dimensions
  beneath. Zoom (Fit / 100% / 200%), a live readout (for GS1: the GTIN, X-dimension, clear space and the quiet
  zone it needs), and two overlay toggles: Quiet zones (hatched, on by default) and Dimensions. A "Label contents
  as text" table sits under the preview.
- **Right rail (340px): compliance.** A count strip, then findings grouped by ANSI severity. Each states the
  claim, the measured-vs-required value, and the citation. Below them, the "Not verdicts" entries. Passes are
  collapsed at the bottom: "6 checks passed" is both reassuring and evidence of thoroughness.

### The signature interaction

**Click a finding, and the element it is about is outlined on the canvas; where a form section drives that
element, the section is highlighted and scrolled into view.** It works both ways: focusing a field selects the
element its section drives.

That one link is what turns the compliance engine from a wall of text into something you can *see*. It is also
the demo moment.

### Responsive

An honest split rather than one-size-fits-all:

- **Editor: desktop-first.** A phone is a bad place to lay out a 100 × 150 mm label, and pretending otherwise
  produces a worse desktop tool. Below 1024px the three panes become Form / Preview / Checks tabs, opening on
  Preview.
- **Scan and audit: mobile-first.** These are inherently phone tasks: camera in hand, label on the shelf.

### Accessibility

Beyond the baseline (visible labels, focus order, a skip link):

- **Severity never by color alone**: icon plus text on every finding.
- **The canvas is an SVG and needs a text equivalent.** A "label contents as text" view listing every element
  and its position. It's an accessibility requirement that turns out to be broadly useful: it is also the
  fastest way to eyeball what the layout engine actually produced.
- **GHS pictograms are named by their hazard symbol**, not just "pictogram": the text view lists each one as,
  for example, "GHS02 pictogram (flame)". The SVG carries one `<title>` for the whole drawing.
- **In the editor, findings are announced politely, as one summary line**, through a single announcer, rather
  than as alerts. The audit's findings are not announced. A save or an open that fails is said with
  `role="alert"`.
- **Motion is near-zero.** The interface has no animation; the only motion is the smooth scroll that brings a
  form section into view. `prefers-reduced-motion` shortens CSS animations and transitions to almost nothing,
  but it does not reach that scripted scroll.

---

## Development phases

Seven phases, each ending somewhere demoable. Two ordering constraints aren't obvious from the sequence, so
they're placed deliberately: **`ExtractionResult` is defined in phase 1** even though the AI work is phase 7
(retrofit it and the SDS path and eval harness become refactors instead of additions), and **design tokens land
in phase 2** so that no screen is ever built against placeholder styling.

### Phase 1 — Foundation

*Build:* workspace scaffold (npm workspaces, Vite, Vitest, ESLint, GitHub Actions), plus `CLAUDE.md` and
`CHANGELOG.md` at the root — first commit, so neither is retrofitted. `gs1/` — GTIN and SSCC
check digits, the Application Identifier table with format/length/FNC1 rules, element-string parse and build,
Digital Link URI construction. `geometry/` — mm/in/pt conversion, X-dimension ↔ magnification, quiet-zone
widths per symbology, PDP area. The `ExtractionResult` contract. Port the constraints table from
`client/src/constants/barcodeTypes.ts` as reference data.

*Done when:*
- Check-digit and AI-parsing tests pass against golden vectors **taken from GS1 documentation**, not invented
- PDP area matches the worked examples for all three container shapes (rectangular, cylindrical, other)
- CI runs lint, typecheck and test on push
- `CLAUDE.md` and `CHANGELOG.md` exist at the root, and the changelog already has entries
- No *product* UI exists — `label-core` is pure functions, and `apps/web` is a scaffold whose only screen
  exists to prove the wiring end to end: that the browser bundle resolves `label-core` from source and its
  output is real. It is placeholder styling by definition and phase 2 replaces it. The original wording here
  was "no UI exists yet", which the scaffold could never satisfy — a workspace needs a bootable app to prove
  it boots

### Phase 2 — Rendering spine + design tokens

*Build:* `ResolvedLayout`, the layout engine, the SVG renderer, the PDFKit renderer, the bwip-js adapter, and
the Tailwind theme (graphite chrome, ANSI severity scale, IBM Plex scale, 4px rhythm). One label type only.

*Done when:*
- A UPC-A label renders in the browser and exports to PDF
- The exported PDF's MediaBox and symbol bounding boxes match the requested millimetres within tolerance
- **The printed label scans with a phone and decodes to the expected GTIN** — the real gate
- No screen uses placeholder styling

The riskiest phase. If preview ≠ print, everything after it is built on sand — which is why only one label type
exists at this point.

### Phase 3 — Rule engine + findings rail

*Two things this plan assumed turned out to be wrong, and are recorded here rather than only in the changelog:*

- **The engine had to stop refusing.** It threw when a quiet zone would not fit or a magnification fell
  outside 0.8–2.0, so no non-compliant label could be resolved — and therefore none could be measured, and no
  rule could ship with the known-bad fixture this project requires. It now draws what it was asked for and
  `rules/` judges the result. `LayoutError` survives only for input that describes no drawing at all.
- **A GTIN with a wrong check digit cannot be drawn by anyone.** bwip-js rejects it, correctly: a UPC-A's
  twelfth digit *is* the check digit. So that rule reads the document rather than the geometry, and the engine
  records an explicit omission instead of throwing or silently encoding a corrected GTIN. The editor lives at
  `/labels/new` rather than `/labels/:id`, since persistence is phase 6.

*Build:* the `Finding` type, the GS1 retail validators (check digit, 80–200% magnification, quiet zones,
Digital Link syntax, 2D placement guidance), the three-pane editor shell, the findings rail, and the
finding ↔ canvas ↔ form highlight link.

*Done when:*
- A deliberately non-compliant label produces the expected finding codes and citations
- Clicking a finding outlines the offending element on the canvas and highlights its form field
- Findings announce via `role="alert"`; every severity carries icon **and** text, never colour alone

### Phase 4 — GHS chemical label

*Build:* nine pictogram SVGs, H- and P-statement libraries (GHS Rev. 7), signal-word precedence, pictogram
precedence, CLP sizing (≥ 52 × 74 mm under 3 L; pictogram ≥ 1/15 of label area and ≥ 1 cm²), sub-100 mL
fold-out handling.

*Done when:*
- A chemical with overlapping hazard classes resolves to exactly one signal word and the correct pictogram set
- A 50 mL container triggers the fold-out path, with the required elements still on the immediate container
- Statement text is **looked up from the table, never generated**

### Phase 5 — US food label

*Build:* PDP area wired to stock geometry, the net-quantity type-size table, the Nutrition Facts renderer
across its six format variants, ingredient list, nine-allergen handling.

*Stages, in this order.* Nutrition Facts moves to the end, which is not the order this list was written in:

1. **Net quantity on the principal display panel** — `geometry/pdp.ts` wired to a real label at last, five
   rules under 21 CFR 101.7 and 15 U.S.C. 1453. **Complete.**
2. Ingredient list (101.4) and manufacturer, packer or distributor (101.5).
3. The nine major allergens — FD&C Act §201(qq) for what they are, §403(w) for how they are declared.
4. Nutrition Facts *content* — 13 nutrients, order, rounding, Daily Values, %DV.
5. The standard vertical format rendered. One variant only.
6. The remaining five variants and the format-selection rule at 101.9(j)(13).

Two reasons for that order. **Allergens depend on the ingredient list**: §403(w)(1)(A) sizes the "Contains"
statement against the ingredient list's own type and requires it adjacent, and (w)(1)(B) is a parenthetical
*inside* the list. And Nutrition Facts depends on nothing while nothing depends on it — so if the largest
piece overruns, what exists is still a complete food label with net quantity, ingredients, allergens and a
responsible firm on it, rather than a nutrition panel with no label around it. Stage 5 renders one variant
before stage 6 renders six, for the reason phase 2 built one label type: if the first is wrong, the other
five are built on sand.

*Done when:*
- A 30 in² PDP demands ≥ 3/16" net-quantity type and flags anything smaller
- The Nutrition Facts panel renders on both its axes — the display it is arranged in (standard vertical,
  tabular, linear) and the columns of values it carries (single, dual) — with correct type scale and rule
  weights. Those are two axes rather than one list of six variants, because 101.9(e)(6)(ii) illustrates a
  dual-column *tabular* panel and (d)(1)(iii) gives it type sizes of its own: a flat union cannot describe a
  label the regulation itself draws. The aggregate display, the bilingual one and the permitted abbreviations
  are in `BACKLOG.md`
- Sesame is present in the allergen set

Largest single piece of work in the project — budget accordingly.

### Phase 6 — Scanning, persistence, catalogue

*Build:* BarcodeDetector scanner with zxing-wasm fallback feeding the retail form, saved-label CRUD, the
`/rules` catalogue, the landing page.

*Done when:*
- Scanning a real product barcode prefills the retail form with a valid GTIN
- `/rules` lists every encoded rule with its citation, **generated from the registry** rather than hand-written
- The three-pane → segmented-control collapse works at 375 / 768 / 1024 / 1440
- `npm run build` collapses to a single artifact — `apps/web`'s static output served by `apps/api` — verified
  by running it locally. No container, no cloud; this is just the one assumption phase 8 rests on

### Phase 7 — Label audit from a photo

*Build:* the Claude vision extraction endpoint, the confirm-before-commit UI, the audit report.

*Done when:*
- A photographed label produces an `ExtractionResult` with per-field confidence
- Nothing enters label data without explicit user confirmation
- `stop_reason: "refusal"` returns a clean error rather than throwing
- Every finding in the audit report still originates from the deterministic engine

### Phase 8 — Deployment

**Deliberately last.** Everything up to here runs locally. No AWS resource is created, and nothing is paid for,
until there is a finished application to put behind it.

*Build* (rewritten 2026-11-22; Phase 1 of `docs/plans/2026-11-19-portfolio-demo-readiness.md` is the record of
this work): the Dockerfile has three `node:24-slim` stages. The first runs `npm ci` and the root `npm run build`;
the second installs the API workspace's run-time dependencies alone
(`npm ci --omit=dev --omit=optional --workspace=@packwright/api`); the image ships that `node_modules` and
`apps/api/dist`, and runs as `node`. `label-core` has no build step of its own, since tsup bundles it into the
API. The AWS resources move to `portfolio-infra`, in AWS CDK: the ECR repository, the task definition and an ECS
service on one EC2 instance, the target group and listener rule on the shared load balancer, Route 53, and SSM
Parameter Store rather than Secrets Manager. The deploy workflow follows section 5.5 of the portfolio-infra design.
It is the `deploy` job at the end of `.github/workflows/ci.yml` (added 2026-11-23): on a push to `main`, or a run
by hand on `main`, once `verify` has passed and James has approved the `production` environment, it builds the
image (with `--provenance=false --sbom=false`, so each tag is one plain image manifest that ECR's scan on push and the keep-5 lifecycle rule can count), pushes it to ECR as `portfolio/packwright:<commit>-<run id>-<run attempt>`, and runs `deploy/deploy.sh`. That registers
`deploy/ecs/web.json`, creates or updates the `packwright` service on the `portfolio` cluster from
`deploy/ecs/service.json`, waits for the service to settle on the new revision, and runs `deploy/smoke.sh`
through the load balancer.

*Done when:*
- `packwright.jameslittlefield.net` serves the app over HTTPS
- The ALB target group checks liveness, `/health/live`, and reflects it; the deploy's smoke test reads
  readiness, `/health`
- Every secret resolves from SSM Parameter Store (`/portfolio/packwright/*`) into the task, and **the Anthropic
  key and the Turnstile site key are absent from the browser bundle**: grep the built assets to confirm, as step 4
  of `npm run verify:image` does locally. The page reads the site key from `/api/audit/status` at run time, so no
  build carries a deployment's value
- Push to `main` deploys. The deployment circuit breaker rolls back a release whose tasks fail their health
  checks; a failed smoke test stops the job, with no job revision written, but leaves the new version serving,
  and the manual rollback is in portfolio-infra's incident runbook ("A deploy's smoke test failed")
- CloudWatch `/portfolio/packwright` shows application logs

*Settle before deploying* (recorded 2026-10-09; the reasoning for each is in `docs/BACKLOG.md`):
- **A `dev` → `main` release.** A push to `main` deploys, and `main` is far behind `dev` and left alone by
  agreement until then.
- ~~**Unknown routes answer 200.**~~ **Done, 2026-10-11.** The client build writes its page list
  (`apps/web/src/router/pages.ts`, held to the router by a test) as `routes.json`; the server reads it from the
  build it serves and answers any other address 404 with the client's own not-found page, refusing to start from a
  build without the list.
- **Labels saved before #65 carry seeded zeros.** Only development databases hold them, so this is a line in
  the release notes, not a migration: start the deployed database empty.
- **The first schema change after deploying needs a migration.** `GET /api/labels/:id` re-validates a stored
  document and answers 500 when it no longer matches, and `PUT` validates the same shape, so nothing in the
  application can repair one. Before any further tightening, decide on a migration or a read path that repairs.
  **Decided with James, 2026-10-11: a one-off migration script per schema change, run before the
  deploy that needs it.** The store is capped at 1,000 labels in all (20 until 2026-10-18, 200 until 2026-11-21), so a migration is
  seconds of work against a few hundred documents at most, and a script can be run against a copy first; a read path that repairs would carry every
  old shape forever in code that serves every request. The 500 on a document that no longer validates stays the
  alarm that one was missed.
- **Rate limits and quotas are per process.** They hold for the single container this plan deploys; a second
  task would double the audit route's daily cap (retired since 2026-11-21, below). Keep the service at one task, or move to a shared store.
  **Decided with James, 2026-10-11: one task.** The label cap (counted in the database, 200 from 2026-10-18 and 1,000 since 2026-11-21),
  the audit route's spending caps and
  `/mcp`'s allowances are all held in the process, and this app's traffic does not need a second; a shared store
  is work to do the day it does. The deployment circuit breaker still replaces a failed task. **Since 2026-10-18
  the audit route's daily count is in the database** (`audit/dailyAllowance.ts`), so neither a restart nor a
  second task resets or doubles what it may spend; its hourly per-client limit is still per process. **Since
  2026-11-21 the daily count is retired:** the per-visitor daily reads and the spend ledger are in the database
  (`audit/visitorAllowance.ts`, `audit/ledgerStore.ts`), and only the hourly limiters are per process.
- **Edge-level limits.** Every limit today is middleware in this process. An ALB rule or a WAF is the place
  to refuse traffic cheaply. The audit route parsed its 10 MB body before its guards ran until 2026-10-18; it now
  reads it only after its limiter and its key have let the request through. Since 2026-11-21 the public path
  reads it after its limiter and the Turnstile check, and the limit is 6 MB.
  **Decided with James, 2026-10-11: one AWS WAF rate-based rule, about $6 a month** — $5 for the web
  ACL, $1 for the rule and $0.60 per million requests (aws.amazon.com/waf/pricing, read 2026-10-11). It is the one
  limit that counts every request before this process reads a byte: `/mcp`'s handshake requests and the audit
  route's 10 MB bodies included, which the in-process limits do not reach. The ALB is shared with other services,
  so the rule is scoped to this app's host; the per-client threshold, and whether Anthropic's range gets its own,
  follow from the `/mcp` allowances below. Since security fix 4 (2026-10-18), `/mcp` takes one message per
  request, so an uncounted request answers at most one `tools/list` (about 25 KB). Claude Code makes four uncounted
  requests per connection, one of them `tools/list`.
  **The WAF is now the shared web ACL in `portfolio-infra`** (section 5.5 of its design of 2026-11-18): three
  rate-based rules over 5-minute windows, a general one of about 2,000 requests per address, one of about 100 on
  the routes that do real work (for Packwright `/api/audit/*`, the PDF exports and `/mcp`), and a higher one for
  Anthropic's ranges. It has no AWS managed rule groups, whose 8 KB body rule would block photo uploads.
- **Public photo reads (James, 2026-11-18).** This reverses the shared key of 2026-10-18: the public demo reads
  photographs for anyone, and four things bound what that can spend. Cloudflare Turnstile checks each read before
  its body is read; each visitor (an HMAC-SHA256 of their network, keyed by `AUDIT_IP_HASH_KEY`, at least 32
  characters) gets 5 reads a UTC day; a paced ledger reserves each read's worst case, $0.112, against
  `AI_MONTHLY_BUDGET_USD` (set to 10 for the demo; production refuses to start without it), letting a day spend up to 3 times an even share of what is left, with a $0.50
  floor (`AI_PACING_MULTIPLIER`, `AI_DAILY_FLOOR_USD`); and the Anthropic workspace has its own $12 monthly
  limit. `AI_MONTHLY_BUDGET_USD=0` turns live reads off. `TRUST_PROXY_HOPS=1` is required in production public
  mode, or every visitor would share the load balancer's count. Draining the budget is accepted as an
  availability outcome, bounded in dollars: once it is spent, the page offers the recorded sample. `AUDIT_API_KEY`
  remains as the owner's path, metered by the same ledger, and the server refuses it and `AUDIT_PUBLIC` together.
- **Saved labels (2026-10-18, security fix 3).** Three things, each of which fails quietly if missed:
  - Start the database empty. A label stored before edit tokens has none, so no browser can change or delete it;
    it can only be read by its link until it expires.
  - Check the expiry index exists once the task is up: `db.labeldocuments.getIndexes()` should show
    `{ updatedAt: 1 }` with `expireAfterSeconds: 604800` (7 days, since 2026-11-21, when the cap rose to 1,000
    labels of at most 64 KB each), and `{ createdAt: 1 }` with `expireAfterSeconds: 2592000` (30 days from the
    first save, which no later save restarts, since the portfolio review of 2026-12-05). Mongoose builds both when
    the server connects
    and reports a failure only as an event nothing listens to, so a label would simply never expire.
  - Since 2026-12-05 every field has invisible characters (Unicode's Default_Ignorable_Code_Point) removed when it is
    parsed, on the way in and on every read, so a label saved earlier with one still opens, without it.
  - `TRUST_PROXY_HOPS=1` governs the saved-label write limits too: unset, the world shares one address's ten new
    labels an hour. Leave `LABEL_CREATES_PER_HOUR` unset in production; it exists for the end-to-end suite.
- **`/mcp` (recorded 2026-10-10, stage 18 of `docs/plans/2026-10-10-mcp.md`).** Six things, each of which
  fails quietly if missed:
  - `MCP_ALLOWED_HOSTS=packwright.jameslittlefield.net`. Without it `/mcp` answers 403 to every request,
    because the `Host` check admits only localhost unless told otherwise.
  - `TRUST_PROXY_HOPS=1`. Without it every caller appears to come from the load balancer, so nothing is
    recognised as Anthropic's range and the whole world shares one per-client allowance of 60 an hour.
  - The first connector test, by hand in claude.ai: read the `mcp: Origin …` lines in the log. Claude Code
    sends no `Origin` (observed 2026-10-10), but what Anthropic's hosted connector sends is documented nowhere;
    if it sends one, add its hostname to `MCP_ALLOWED_ORIGINS`, or every claude.ai call is a 403.
  - The ALB's idle timeout against SSE answers: Claude's clients speak the older protocol, which is answered as
    an event stream. Only answers stream: since 2026-10-18 the server says its tool list never changes, so a
    `subscriptions/listen` is acknowledged and closed at once rather than held open on keep-alives.
  - `WHAT_IS_NOT_CHECKED_URL` in `apps/api/src/mcp/server.ts` names `main` since 2026-11-22, and resolves once
    the release in Phase 3 of the portfolio deployment (`portfolio-infra/PLAN.md`) fast-forwards `main` to `dev`: `docs/WHAT-IS-NOT-CHECKED.md` is not on `main` yet.
  - `MCP_ANTHROPIC_CALLS_PER_HOUR` (1,000 unless set, since 2026-11-22) is the tool calls an hour shared by
    everything from Anthropic's two outbound ranges, `160.79.104.0/21` and `153.61.208.0/20`, both recognized
    since the same day.
- **The live address in the docs (recorded 2026-10-19). Done, 2026-11-22:** `README.md` said there was no
  public address until phase 8, and `docs/USE-FROM-YOUR-AI.md` opened with a "Not live yet" notice. The README
  now names the address the demo will have once Phase 3 deploys it, and the connector page gives its address and
  says it serves once the deployment is live.
- **Link-preview tags (recorded 2026-10-17). Done, 2026-11-22:** `index.html` carries them, held by
  `apps/web/src/linkPreview.test.ts`; the check in a link debugger waits for the host. As recorded:
  `apps/web/public/og-image.png` (1200 × 630) ships already, but
  nothing points at it: `og:image` needs an absolute address, which exists only once the host serves. Add
  `og:title`, `og:description`, `og:image` (`https://packwright.jameslittlefield.net/og-image.png`), `og:url` and
  `twitter:card` (`summary_large_image`) to `apps/web/index.html`, then check a preview in one link debugger.

This should be a short phase. `barcode-crud` already proves this exact shape — Vue + Express + Mongo, single
container, shared cluster and ALB — so it is provisioning against a known-good reference rather than working
anything out.

**One cheap hedge, no cloud spend involved:** verify during phase 6 that the production build actually
collapses to a single artifact — `apps/web` compiling to static assets that `apps/api` serves. That is the one
assumption phase 8 rests on, and confirming it locally costs nothing. Everything else about deployment is
copy-adapt from the old repo.

---

## Verification

- **Unit tests** on `label-core` — check digits and AI parsing against golden vectors taken from GS1
  documentation, not hand-invented values. Geometry math against worked examples from the specs.
- **SVG snapshot tests** on resolved layouts, so a rendering regression fails loudly.
- **PDF dimension assertions** — generate a PDF, parse it back, assert the MediaBox and symbol bounding boxes
  land within tolerance of the requested millimetre values. This is the test that proves preview == print.
- **Scan-back test** — the one that actually matters. Generate a label, print or display it, scan it with a
  phone, confirm it decodes to the expected GTIN/element string. A barcode that validates but won't scan is a
  failure the unit tests cannot catch.
- **Rule-engine fixtures** — a table of known-bad label documents, each asserting the specific finding code and
  citation it should produce.
- **Extraction tests with the model stubbed** — assert that a fixed `ExtractionResult` flows correctly into the
  wizard and that nothing lands as confirmed without an explicit user action. The model's accuracy is a
  separate question from whether the plumbing is correct; test the plumbing deterministically.
- **Refusal-path test** — assert the API returns a clean error rather than throwing when `stop_reason` is
  `"refusal"` and `content` is empty.
- **Accessibility pass** — keyboard-only walk of the editor; contrast-check every ANSI severity pairing against
  the graphite chrome (safety colours are chosen for factory-floor legibility, not for screens, so none of them
  can be assumed to pass); confirm the editor announces its findings politely, as one summary line, and that
  a failed save or open is said with `role="alert"`; confirm the canvas text-equivalent
  view lists every element.
- **Responsive check** at 375 / 768 / 1024 / 1440, including the three-pane → segmented-control collapse, and
  with `prefers-reduced-motion` enabled.

---

## Status

| Phase | State |
|---|---|
| 1 · Foundation | **Complete** — 146 tests, CI green; reviewed and remediated |
| 2 · Rendering spine + design tokens | **Complete** — preview == print asserted against a real exported PDF |
| 3 · Rule engine + findings rail | **Complete** — six GS1 rules, each with a known-bad fixture |
| 4 · GHS chemical label | **Complete** — seven rules, reviewed and remediated; merged in #4 |
| 5 · US food label | **Complete** — six stages; the aggregate and bilingual displays deferred to `BACKLOG.md` |
| 6 · Scanning, persistence, catalogue | **Complete** — code-complete; scanning a real product barcode by phone is outstanding |
| 7 · Label audit from a photo | **Complete** — three stages; a photographed label is read, confirmed and judged |
| 8 · Deployment | **Complete**: live at https://packwright.jameslittlefield.net since 2026-11-24, and `v1.0.0` tagged on 2026-12-05 (`docs/plans/2026-11-19-portfolio-demo-readiness.md`) |

The app runs on AWS behind the portfolio's shared infrastructure (the `portfolio-infra` repository), with MongoDB
Atlas for saved labels. An Anthropic API key stays **optional** locally, so that a checkout without one runs the
whole suite and boots the server; only `/api/audit` notices, and it answers 503.

## Open items (non-blocking)

- Whether the old `barcode-crud` README should link across to `packwright` as a spiritual successor
- ~~Saved-label cap: the old app capped at 20; 50 is more realistic and still free-tier safe~~ **Decided
  2026-10-08: 20, across the whole collection.** The API has no owner concept, so the cap is global; `POST`
  refuses the twenty-first with a 409 and `PUT` still works at the cap. Twenty fits one page, so the list can be
  fetched once, without "load more". **Superseded 2026-10-18 (security fix 3):** the list of every label is gone,
  each browser lists the labels it holds edit tokens for, labels expire 30 days after their last change, and the
  cap is 200 (`docs/security-review-2026-10-18.md`, finding 4). **Since 2026-11-21** for the public demo: 7 days
  after the last change and a cap of 1,000 labels of at most 64 KB each.
- `barcode-crud`'s README still cites Railway under Deployment while the workflow deploys to AWS ECS — stale on
  a portfolio-facing doc, worth a one-line fix next time you're in that repo

---

## Repository conventions

This plan creates a new repository. Nothing in `barcode-crud` is modified.

### `CLAUDE.md` — project rules

Committed at the repo root, created in phase 1. It restates the git rule locally rather than relying on the
global one, and encodes the project invariants a fresh session would otherwise violate.

**Git — hard rule**

- Never `git commit`, `git push`, or open a pull request without explicit, per-action approval.
- "Build X" / "fix Y" is **not** approval. It means implement to a reviewable state and stop, leaving the
  changes uncommitted in the working tree.
- Approval is per-action and does not carry over — approving one commit does not authorize the next.
- Drafting a commit message or PR body and proposing it is fine. Running the command is not.
- This includes the repository's very first commit.

**Correctness invariants.** These are what make the project trustworthy, and they are the ones an assistant is
most likely to violate without noticing:

- **Never generate regulatory text.** H- and P-statements, and every other codified string, are looked up from
  the reference tables. A paraphrase produces a non-compliant label.
- **Never author a compliance verdict or a citation from a model.** Findings originate in `rules/` only.
- **Never invent a citation.** If a CFR section or GS1 clause cannot be verified against a source, the rule
  does not ship.
- **Every rule ships with a fixture** — a known-bad document asserting the exact finding code and citation.
- **`label-core` imports no framework.** No Vue, no Express. If a change seems to need one, the boundary is in
  the wrong place.
- **Golden vectors come from source documents**, never hand-computed to match the implementation.

**Stack notes:** Vitest not Jest · npm workspaces · Node 24 · `<script setup>` + Pinia · Tailwind tokens, never
raw hex in components.

### `CHANGELOG.md` — development log

[Keep a Changelog](https://keepachangelog.com) format, created in phase 1 alongside the scaffold.

- Entries accumulate under `## [Unreleased]`, grouped **Added / Changed / Fixed / Removed**
- **Updated as part of the change, in the same edit** — never as a separate pass afterwards, which is exactly
  how changelogs silently fall behind
- No auto-versioning; entries sit under Unreleased until you decide to cut a version
- Deliberately dev-facing. It doubles as a build log, which earns its keep when you return after a gap and
  again when you write the portfolio narrative

```markdown
## [Unreleased]

### Added
- GS1 Digital Link URI builder with convenience alphas (`/gtin/`, `/lot/`, `/ser/`)
- Quiet-zone validator — 9X for UPC-A, 7X general

### Fixed
- PDP area for cylindrical containers used full height instead of 40%
```
