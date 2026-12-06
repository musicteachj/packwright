# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This is a development log first and a release log second. Entries accumulate under **Unreleased** on `dev`,
and each release pull request from `dev` into `main` cuts them into a version.

## [Unreleased]

## [1.0.1] - 2026-12-06

Fixes from a review of the live demo on 2026-12-05, read as a hiring reader would and with one question: what
could a hostile visitor, or a visitor's AI, do by typing into it? No language model reads a typed field, so the
answer was about what a label shows and what the public surfaces accept. The largest fix is that invisible
characters can no longer make a label read differently from the way it was judged, which closes a false
clearance older than this release. Saved labels also expire 30 days after their first save at the latest, and
the README now leads with the live demo and a screenshot of a finding.

### Changed

- **The go-live date is 2026-11-24 everywhere.** The README, `docs/DESIGN.md`'s status table and the 1.0.0 notes
  below said 2026-11-23, the day the deploy job and the first deploy fixes were merged; the readiness plan and the
  portfolio's master plan record go-live as 2026-11-24, which James confirmed.
- **The README leads with the product, and the docs say what is true now.** A review of the repository as a hiring
  reader meets it (2026-12-05) found the live demo linked only at line 86, no picture of the app, and status text
  that contradicted the deployment. The README now opens with links to the live demo, the MCP guide, what is not
  checked and the source index, and a screenshot of the editor reporting a quiet-zone finding with its GS1
  citation; an architecture diagram and a food-label screenshot follow the design section. It says how the public
  audit is guarded (Turnstile, five reads per visitor a day, a monthly budget) where it had said a key was needed,
  states that nothing typed reaches a language model, gives the current test counts, and gains a section on how
  the project was built with an AI pair and what kept that trustworthy. `docs/DESIGN.md`'s status table records
  Phase 8 as complete, `docs/BACKLOG.md`'s notice no longer says it is frozen until a deployment that has
  happened, and `docs/USE-FROM-YOUR-AI.md` no longer says the connector serves once the deployment is live.
- **`CLAUDE.md` is written for a reader as well as for the coding agent.** It keeps the correctness invariants,
  architecture, stack and conventions, and a short new section on how changes are made: approval for each commit,
  push and pull request, a review before every commit and of every pull request, a mutation test for every fix,
  and the question every rule change must answer. The long working notes behind that section (the evidence for
  each review level, budget limits, dated decisions) moved to `CLAUDE.local.md`, which `.gitignore` keeps out of
  the repository and Claude Code loads beside `CLAUDE.md`. The public file also lost its em dashes and British
  spellings, except where a quoted regulatory text spells it so. `docs/BACKLOG.md`'s notice says the freeze has
  reached its end condition and that the archive step it promised is still to be decided.

### Security

From a review of the live demo on 2026-12-05, looking at it as a hiring reader would and at what a hostile
visitor, or a visitor's AI, could type into it.

- **Invisible characters are removed from every label field and from the editor's draft, and a false clearance
  they caused is closed.** Three failures, one cause. An ingredient named `whey (U+202E milk)` was judged to declare
  milk, which the PDF prints in stored order, while the browser preview drew it through the bidirectional algorithm
  and showed `whey (.)klim`: the person looking at the label saw text the rules never judged, which breaks preview
  equals print. The assortment statement rule of 21 CFR 101.100(a)(1), which bounds a name by anything that is not
  a letter or digit, counted an invisible character as a boundary, so `May contain egg(U+200B)plant` was judged to
  name egg while both renderers draw "eggplant": a false clearance, older than this review. And in the editor a
  field of nothing but invisible characters was filled in to a rule while the preview drew nothing. The set
  removed is Unicode's Default_Ignorable_Code_Point property: the text-direction controls and marks, the
  zero-width characters, the soft hyphen, the byte order mark, the variation selectors and the combining grapheme
  joiner (`text/invisibleCharacters.ts`). The shared schema (`labelText()`) removes them from every string it
  takes but one, so what is saved, exported or checked through `check_label` is what is drawn and judged; a saved
  label already holding one opens without it. The exception is a printed Digital Link sent to `check_label`, which
  is judged as written: there an invisible character is the defect, and the Digital Link rule reports it. A
  finding's quote shows such a character as a visible marker, `<U+202E>`, so the defect can be seen and nothing
  hidden reaches an assistant through `/mcp`. The link is trimmed of exactly what `String.prototype.trim` removes
  except a byte order mark: `trim`, which the schema, the Digital Link parser and the rule's quote all used,
  removes one, so a link beginning with it was cleared, a false clearance older than this review. (Unicode's
  White_Space set, tried first, would have cleared a link ending in U+0085 instead.) They are removed rather than refused,
  because soft hyphens and zero-width spaces come in with text pasted from PDFs and nobody can find an invisible
  character to delete it. The editor judges a draft in the browser without the schema, so its store now cleans
  the draft once, where it is handed to layout, the rules and the save: the preview, every verdict and what is
  marked saved are about the text the server will hold, while the form keeps what was typed. Save is not offered
  for a name that is only invisible characters, and a name saved with one reads as saved afterward. The photo audit judges a reading the same way, and its
  length bounds count the visible text. As defense in depth both renderers and the rule's word match also leave
  them out, and the word match now counts a combining accent as part of its word, as the precomposed letter would
  be.
- **A saved label is removed 30 days after it was first saved, however often it is saved again.** The 7-day
  expiry restarts on every save, so anyone could keep up to 64 KB of text at a public link on this domain for
  good by saving it once a week. A second TTL index on `createdAt`, which a replace carries through, sets the
  ceiling, and the Saved labels page says so. Building the index removes at once any label first saved more than
  30 days before; none was, since the database started empty at go-live on 2026-11-24. Removing one label sooner
  is done in Atlas's Data Explorer, as the model's note describes; no route was added for it.
- **`Permissions-Policy: camera=(self), microphone=(), geolocation=()`.** The scanner and the photo audit open
  the camera, and Helmet sets no policy, so a frame on the page could have asked for it too.
- **A label's id is checked before the browser sends anything for it.** The router decodes the id in a link, so
  `/labels/..%2F..%2Fhealth` sent the browser's read to `/health`, and encoding alone leaves `..` for the URL
  parser to resolve. An id that is not 24 hex digits, which every label id is, is now called missing without a
  request, for a read, a replace and a delete alike, so a request carrying an edit token can never be sent to
  another path either; ids are also encoded into every label path.
- **The photo audit tells the model that words on the label are text, never instructions**, and bounds each
  reading by the length the editor accepts (`INPUT_BOUNDS`), where only the reply's token budget bounded it
  before. A reading over its bound is dropped with a warning, like any field that fails the schema. The
  statement codes and the supplier's parts are left unbounded there, since one over-long part would otherwise
  drop every part read beside it: every H-statement for one code read too long, or the supplier's name for an
  address that ran on. The editor refuses only the part over its length. The real defenses are unchanged: structured output, the closed sets, and a person accepting every row.
- **The MCP server's instructions say that text quoted in a finding is the caller's label text echoed back,
  not an instruction.** A finding quotes ingredients and product names next to real citations, so text an
  attacker wrote into a document could reach an assistant's model that way. The response was measured at
  about 370 KB at worst for a 250 KB request and is not capped.

## [1.0.0] - 2026-12-05

The first release, and the whole of the build up to it: Phases 1 to 8 of `docs/DESIGN.md`. Packwright draws
GS1 retail (UPC-A), GHS chemical (EU CLP, and US OSHA in part) and US FDA food labels to millimeter geometry,
renders the browser preview and the PDF export from the same resolved layout, and checks each label against the
rules it implements, citing the provision behind every finding. Around the engine are the editor, the rules
page, the barcode scanner, saved labels, the photo audit (the model reads, the rules judge) and the read-only
MCP server at `/mcp`. It went live at https://packwright.jameslittlefield.net on 2026-11-24. Everything below
accumulated under Unreleased while it was built, so it reads as a development log rather than as release notes.

### Security

- **The lockfile is past the dependency advisories that failed CI's audit on 2026-12-05.** `npm audit
  --audit-level=high` began failing on every pull request when advisories were published for `ws` (high, memory
  exhaustion through unbounded pong replies) and `cross-spawn` (critical). Both are reached only through
  development tools (jsdom, ESLint, Vue Test Utils), never the production image. `npm audit fix` moves `ws` to
  8.23.1, `cross-spawn` to 7.1.2 and `minimatch` to 11.0.10, with no change to `package.json`. Eight moderate
  advisories and one low remain, which `npm audit fix` left in place, below the gate's level. Two of them reach
  production: `@hono/node-server` (moderate, through the MCP server package) and `esbuild` (low).

### Added

- **The deploy job, and the ECS files it deploys.** `ci.yml` gains a `deploy` job that runs on a push to
  `main`, or by hand on `main`, after `verify` passes and James approves the `production` environment. It
  assumes `packwright-deploy` through GitHub's OIDC (its `id-token: write` is on this job alone), builds and
  pushes `portfolio/packwright:<commit>-<run id>-<run attempt>` (a new tag each attempt, since "Re-run jobs" keeps the run
  id and the repository is mutable, so a rebuild never overwrites the image an older revision names), and runs
  `deploy/deploy.sh`, one deploy at a time (a running deploy is never canceled, but a newer run replaces an
  older pending one), within 58 minutes. The
  script renders `deploy/ecs/*.json` with jq, registers each task definition, looks at the service first and refuses one that is draining or scaled to 0 before any setup runs, runs a setup task when there is one (if it
  does not stop in time, the failure names its ARN and says not to re-run until it has stopped) and
  stops with its last 50 log lines before the service is touched if any container exits non-zero, needs
  `deploymentConfiguration`, `healthCheckGracePeriodSeconds` and `loadBalancers` in `service.json`, creates or updates the `packwright` service with the full revision ARN (an
  update also carries `service.json`'s deployment settings, grace period and load balancers, never its desired count, so a
  deliberate scale to 0 survives a deploy, and a service found scaled to 0 stops the deploy with the command
  to scale it back to 1), waits up to 30 minutes for it to settle and fails if it settled on
  another revision (a circuit-breaker rollback), runs `deploy/smoke.sh` (`/`, `/health` and
  `/api/audit/status` through the load balancer, retried for up to 180 seconds for the first and 30 for each later one), and only then writes
  each scheduled job's revision to SSM. Packwright has neither a setup task nor a job; `deploy/deploy.test.ts`
  covers those paths with a fixture app and a fake `aws` and `curl`. `web.json` runs read-only with a 64 MiB
  `/tmp`, every capability dropped and `no-new-privileges`, sets no `NODE_ENV` (the image's `production`
  stands), trusts one proxy hop, and takes its six secrets from `/portfolio/packwright/*` in SSM by name; a
  test checks each variable against `apps/api/src/env.ts`. The new actions are pinned by commit:
  configure-aws-credentials v6.3.0 and amazon-ecr-login v2.2.0, each read from its release tag on 2026-11-23.
- **Secret scanning, a weekly dependency audit, and CI that cannot write.** A new `security.yml` runs gitleaks
  8.30.1 over the whole history, its download checked against a SHA-256 written in the workflow (read from the
  release's checksums file on 2026-11-22 and matched by the tarball and by GitHub's digest of the asset), not
  against a checksums file a tampered release could replace with it, and
  `npm audit --audit-level=high` over the lockfile, on every push to `main` and `dev` and on every pull request.
  It also runs weekly on Mondays, so an advisory against an unchanged dependency still surfaces, and on demand,
  but GitHub runs both of those only from the default branch, so they start once the release brings the file to
  `main`. gitleaks found one value in the history, the 32-character `AUDIT_IP_HASH_KEY` fixture in
  `env.test.ts`, which is not a secret; `.gitleaksignore` lists that one finding by fingerprint. Both workflows
  now run with a read-only token, check out without keeping the credentials, and pin every action by commit with
  its version beside it (checkout v7.0.1, setup-node v7.1.0, upload-artifact v7.0.2, Open Door's vetted pins,
  each confirmed against its tag on 2026-11-22), because a tag can be moved to other code and a commit cannot.
- **Link-preview tags.** `index.html` carries Open Graph tags (title, the page's own description, absolute
  `og:url` and `og:image`, the image's 1200 x 630 size and alt text) and `twitter:card` `summary_large_image`,
  held by `apps/web/src/linkPreview.test.ts`.
- **`GET /health/live`, and a graceful stop.** Liveness answers `{ status: 'ok' }` without asking the database,
  so a Mongo outage cannot have the platform restart every task in a loop. The image's new `HEALTHCHECK` and the
  compose file read it, as the load balancer will; `/health` stays the readiness check. On SIGTERM or SIGINT the
  server stops accepting, closes idle keep-alive connections, finishes the requests in flight for up to 25 s
  (`apps/api/src/httpServer.ts`), then closes the database and exits 0. `verify:image` now times `docker stop`
  and fails unless the container exits 0 in under 30 s.
- **The landing page links straight to a live audit and to the sample.** Its header offers the editor, "Audit a
  label photo" and "Try the sample label"; `/audit?sample=1` puts the sample on screen on arrival, whatever the
  server's status says.
- **Per-visitor daily reads, counted in the database.** `apps/api/src/audit/visitorAllowance.ts` counts each
  visitor's live reads per UTC day, under an HMAC-SHA256 of their network (IPv6 grouped by /56) rather than the
  address or an unkeyed hash of it, and a TTL index forgets each visitor within two days. The public audit path
  counts against it.
- **Turnstile verification on the server, and a CSP that lets the widget load.** `siteverify`
  (`apps/api/src/audit/turnstile.ts`) posts a token to Cloudflare and passes it only when Cloudflare accepts it,
  for one of this site's hostnames and for the `audit` action. It fails closed: an empty or oversized token is
  refused without asking, and a network error, a non-2xx answer, an unreadable reply or a timeout is
  `unavailable`, never a pass. Cloudflare's test secrets are answered locally. helmet's `script-src` and a new
  `frame-src` admit `https://challenges.cloudflare.com` and nothing else; `'unsafe-eval'` and `'unsafe-inline'`
  stay out. The public audit path checks every read with it.
- **A paced spend ledger for photo reads, in integer micro-dollars.** The public demo gets a fixed monthly AI
  budget, so every read reserves its worst case before it is sent and settles at what its reply says it cost
  (`apps/api/src/audit/ledger.ts`, with the database store in `ledgerStore.ts`; the server meters every live read
  through it). Today may spend `min(left, max(floor(multiplier x left / daysLeft), floor))`, where `left` is
  the month's budget less everything dated before today, settled or still open, and `daysLeft` counts today, so a
  quiet start to the month is not spent in one afternoon and a late one still has a floor. Each step is one guarded
  `$inc` that raises the day or the month only while it stays under its ceiling, so ten reads at once cannot pass
  either; no lock is held across a model call, because an open reservation already counts at its full amount; a
  reservation open for more than ten minutes is charged at what it reserved; and a crash between two updates
  over-counts, never under-counts. A read settles into the day and month it began in, even across midnight. The
  worst case is $0.112 a read: 8,000 input tokens at $4 per million and 4,000 output tokens at $20 per million
  (`VISION_RESERVATION_MICROS`). The input bound is the largest image Claude reads, 4,784 visual tokens, plus the
  1,893 the recorded request spent besides its image, rounded up from 6,677. Prices are pinned for Claude Opus 5.5
  only (`apps/api/src/audit/pricing.ts`), from Anthropic's pricing page, and the image cap from its vision page,
  both read on 2026-11-19 and added to `docs/SOURCES.md`; a reply from any other model, or one reporting 1-hour
  cache writes the request never asks for, has no price and settles at its full reservation.
- **A production image, and a check that it is fit to ship.** A three-stage `Dockerfile` (`node:24-slim` pinned by
  digest) builds the client and the API, installs the API workspace's run-time dependencies alone (pruning the full
  install would have kept the web app's vue, pinia and zxing-wasm, and the build tools tsx, typescript and esbuild,
  none of which the server loads), and runs as the unprivileged `node` user with the bundle owned by root.
  `.dockerignore` keeps every `.env*` file but `.env.example` out of the build context (`apps/api/.env` holds a real
  key, and dotenv reads `.env` from the working directory), and the check of the build stage is what proves it.
  `npm run verify:image` builds it and fails unless the image holds no `.env` file, runs as non-root on Node 24 with
  npm 11 or newer, carries no `sk-ant-` key or Turnstile test site key in the client bundle, holds none of the web
  app's packages or the build tools, and boots read-only with every capability dropped, answering `/health`, serving
  the client and exporting a PDF. Compose gains a `prod` profile (`docker compose --profile prod up -d --build`) that
  runs the image on `127.0.0.1:8080` against its own database.
- **The plan for Packwright's public portfolio demo** (`docs/plans/2026-11-19-portfolio-demo-readiness.md`): the
  production image, a paced AI budget, public photo reads behind a bot check, and the local checks that precede
  deployment.

### Changed

- **The engine's own text and what `/mcp` sends no longer use em dashes either.** Citation titles (the three net
  quantity rules, the two SI exemptions, the GS1 magnification table and the pictogram frame rule), finding and
  layout messages, the label schema's field descriptions, the symbology descriptions, and `/mcp`'s instructions and
  its notice that a report without failures is not a statement of compliance now use a colon, a comma, parentheses
  or two sentences, each read in place. Finding codes and citation references are unchanged; only wording moves,
  those seven titles included. Verbatim regulatory text keeps its dashes: the five CLP Annex V hazard class names in
  `ghs/classification.ts` stay as the annex prints them. `noEmDashes.test.ts` now reads the code of every non-test
  file in `packages/label-core/src` (outside `rules/fixtures/`) and what `/mcp` sends
  (`apps/api/src/mcp/server.ts` and `routes.ts`), catching an em dash written as an escape as well as one typed,
  with an allowlist of those five names and the font tables' em dash glyph, each with its reason. An entry spares
  only a string that is exactly it, and a second check fails when an entry is no longer a whole string in its file,
  word for word.
- **Visitor-facing text no longer uses em dashes.** Every `.vue` template, the strings in script blocks a visitor
  reads (the market names, the US food rail's options and exemption names, the severity heading, the export
  confirmation, the audit's hints), and the server messages that reach a person (the export and `/mcp` rate limits,
  and the audit's note on codes it cannot carry) now use a colon, a comma, parentheses or two sentences, each
  rewritten where it stands. The markets read "EU CLP" and "US OSHA HazCom" (the audit's "European Union CLP" and
  "United States OSHA HazCom"), a percentage the panel does not print shows "no %DV", and the rate limits say "Try
  again later." as a sentence. En dashes in ranges stay. `apps/web/src/noEmDashes.test.ts` holds every template and
  `index.html` to it, and the code of every script block and non-test `.ts` file under `apps/web/src`, read
  with TypeScript's own scanner so comments are skipped exactly, and names the file and line it finds.
  `label-core`'s finding text and regulatory tables, MCP tool output, the extraction prompt and code comments are
  left as they are.
- **The docs say what the public demo now is, and how it deploys.** `docs/DESIGN.md` Phase 8 describes the
  three-stage image and moves the AWS resources to `portfolio-infra` (ECS on one EC2 instance, SSM Parameter Store
  rather than Secrets Manager); the target group checks `/health/live`, and the bundle grep looks for the Turnstile
  site key too. "The audit key and the daily audit limit" gives way to "Public photo reads": Turnstile, 5 reads a
  visitor a day, the paced ledger and the workspace's own limit, with `AI_MONTHLY_BUDGET_USD=0` as the off switch.
  The saved-label, `/mcp`, quota and edge entries are brought to 7 days and 1,000 labels, the 1,000-an-hour
  Anthropic allowance, the database-held counts and the shared web ACL, and the old deployment section is marked
  superseded. `docs/security-review-2026-10-18.md` gains an addendum on what bounds the spend now and the two
  recorded items the change closed (SDK retries, a read outliving its visitor), and says its $0.13 a call was
  Opus 5 pricing.
  `docs/BACKLOG.md`, still frozen, marks three entries settled or narrowed and gains none. The README names the
  demo's address and how to run the production image locally, the connector page drops its "Not live yet"
  notice, and the old road to deployment points at the plan that replaced it.
- **`/mcp` recognizes both of Anthropic's outbound ranges, and its shared allowance is a setting.** The ranges are
  `160.79.104.0/21` and `153.61.208.0/20` (Anthropic's IP addresses page, read 2026-11-22), sharing one bucket.
  That bucket defaults to 1,000 calls an hour, down from 5,000, and `MCP_ANTHROPIC_CALLS_PER_HOUR` (1 to 100,000)
  sets it. The "what is not checked" link points at `main`.

- **Keep-alive outlasts the load balancer, the Mongo pool is 10, and production refuses a bad start.** Node keeps
  an idle connection 130 s (headers 131 s), past the load balancer's 120 s, so the balancer always closes first.
  The connection pool is 10, not the driver's 100. `MONGODB_URI` must name its database in every environment,
  since without one the driver writes to `test`. Production without its client build refuses to start rather
  than serve the API alone.
- **Saved labels are kept 7 days after their last change, up to 1,000 of them, and each is at most 64 KB.** The
  lifetime was 30 days and the cap 200. A label whose validated JSON is past 64 KB is refused `413` on create and on
  replace, before anything is counted or written. The list still asks about at most 200 ids a request
  (`MAX_IDS_PER_LIST`), so the web client now asks in turns of 200 and joins the answers, newest first, rather than
  listing only the newest 200. The Saved labels page says labels are stored in MongoDB Atlas and that Packwright
  runs on AWS, and the cap's figures read "1,000". A database that already has the 30-day TTL index keeps it until
  it is changed by hand.
- **A status the audit page could not fetch, or a budget status, can be asked again, and the budget refusal no
  longer says the budget is spent.** Where `/api/audit/status` could not be had (a network blip, or the status limit
  on a shared address) or answered `budget`, the unavailable block offers "Try again" beside the sample, reading
  "Trying again" and disabled while the request is in flight. `budget` is included because the server also answers
  it when it cannot read its counts; it is not offered for `ip` or `unconfigured`. Only the latest status request
  may land. `REFUSAL_COPY.budget` now says only that live reads are paused, for the same reason. A server test now
  pins `REFUSALS`'s reasons to the same five names the web app's test writes out.
- **The audit page drops the key, shows the bot check only when a read is possible, explains every refusal and
  offers the sample, and says where a photo goes.** It reads the new `{ available, reason, siteKey }` status and,
  where there is a site key, draws Cloudflare's Turnstile widget (`apps/web/src/audit/turnstile.ts`, which loads
  Cloudflare's script only then) and sends its token as `X-Turnstile-Token`, resetting the widget after every
  attempt so no token is sent twice. Where no read is possible (the budget, this network's reads, a server that
  reads no photographs, or a status that could not be fetched), neither the bot check nor the Read button is drawn;
  the page says why in the visitor's own terms (`apps/web/src/audit/refusalCopy.ts`, keyed on the server's `reason`,
  never the server's sentence) and offers the sample. A read refused with a reason says so plainly, without an
  error, with the sample beside it, and asks the status again. Read stays disabled while the sample's recorded
  reading is on screen. A note under the Read button names Anthropic, Cloudflare, MongoDB Atlas and AWS and the
  14 days logs are kept. The audit key field, its storage and its 401 handling are gone, and a key an earlier
  version kept in `localStorage` is removed.
- **Live photo reads are public, behind Turnstile, a per-visitor daily allowance and the budget** (James, 2026-11-18,
  reversing the 2026-10-18 shared key). With `AUDIT_PUBLIC=true`, `POST /api/audit/ghs` checks its hourly limit, then
  the `X-Turnstile-Token` with Cloudflare before it reads a byte of the body, then the body, the photograph, the
  visitor's day (`AUDIT_READS_PER_IP_PER_DAY`, 5, counted under an HMAC keyed by `AUDIT_IP_HASH_KEY`, at least 32
  characters) and the ledger, in that order. Every refusal is `{ error, reason }` (`apps/api/src/audit/refusals.ts`).
  `GET /api/audit/status` now answers `{ available, reason, siteKey }`, uncached and limited to 60 a minute, and
  reads the ledger at most once every five seconds. The key is the owner's path, exclusive with the public one, and
  is not counted per visitor. Production on the public path requires `TRUST_PROXY_HOPS=1` and refuses Cloudflare's
  test keys except when every `TURNSTILE_HOSTNAMES` entry is a local host; the compose `prod` profile runs the
  public path that way, with a dummy key and a budget of 0. An extractor without a ledger is refused when the router
  is built. `AUDIT_DAILY_LIMIT` and the deployment-wide day count are removed, and the audit body limit is cut from
  10 MB to 6 MB (5 MiB of base64 for the image).
- **Every live photo read is reserved and settled against a monthly AI budget, and a visitor who leaves stops the
  call.** The audit route wraps its extractor once in `metered` (`apps/api/src/audit/spend.ts`): a read reserves its
  worst case, $0.112, before the model is called, and is refused with a 429 that points at the sample label when the
  day has no room; a reply, or a failure that was billed (a decline, a truncation, an unreadable reply), settles at
  what it cost, or at the whole reservation for a model with no price; a provider error the portfolio's shared ledger
  rule treats as unbilled, because each is a refusal of the request (401, 402, 403, a usage limit you set, any 429, an
  overload), settles at nothing; and anything else, a timeout or a 500 among them, keeps its whole reservation for the
  ledger's sweep to charge. A visitor who has gone before the call is made is not read for, and one who leaves while
  the reservation is being made has it given back. A ledger that cannot reserve answers 503 and never calls the model,
  and one that cannot settle is logged and does not take the reading away. Every provider error now answers one
  friendly 503, "Live photo reading is not available right now. Try the sample label.", where a 400 used to answer 422
  and a rate limit or an outage 503 or 502, because none of them is the visitor's to fix and none should blame the
  photograph; an unreadable reply's 422 now says the reading came back in a form Packwright could not use. When the
  visitor's connection closes before the answer, the route aborts the call through the signal the SDK now receives,
  and the reservation stays counted. `/api/audit/status` reports no read available when the day has no room. The
  production extractor is built by `liveExtractor` in `extract.ts`, because the composition `server.ts` used to build
  inline dropped the signal and nothing tests `server.ts`. Three settings: `AI_MONTHLY_BUDGET_USD` (required in
  production whenever `ANTHROPIC_API_KEY` is set, blank is 0 elsewhere, and 0 turns live reads off),
  `AI_PACING_MULTIPLIER` (3) and `AI_DAILY_FLOOR_USD` (0.5); the browser suite runs with a budget of 0, so a developer
  key is never spent by it. Each error's status and type, and the usage-limit wording, come from Anthropic's errors
  and rate-limits pages, read on 2026-11-19 and added to `docs/SOURCES.md`; those pages say nothing about what any of
  these errors is billed. The shared rule also lists a 400 saying the credit balance is too low, but neither page
  gives its wording, so it is not matched and keeps its reservation.
- **A photograph is read in one attempt, in 60 seconds at most, and every reading says what it was billed.** The SDK
  retried a failed read once, which billed a read twice and let a request run to four minutes; there are now no SDK
  retries (`VISION_MAX_RETRIES` is 0), because each attempt carries its own reservation against the spend budget. The
  timeout drops from 120 s to 60 s, below the load balancer's 120 s idle timeout, and the floor for generation speed
  rises from 40 to 70 tokens a second: it rests on one timed call, 416 tokens in 4.7 s on 2026-11-18, about 88 a
  second. A whole-call rate includes the time to the first token, so it understates the generation rate, and a slower
  4,000-token read times out and keeps its full reservation, so it is over-counted and never under-counted. Every
  reading now carries `billed: { model, usage }` taken from the reply, and so do the three errors a billed reply can
  end in (a decline, a truncation, an unreadable reply), through a new `ExtractionError` base class, because a read
  that failed was still paid for. The send port, `ExtractLabel` and `sendThrough` now take an abort signal, which the
  route passes and `liveExtractor` carries to the SDK. The route still returns only the extraction and the model, so
  `billed` does not reach the client.
- **Label photographs are read by Claude Opus 5.5, at the effort Opus 5 read them at, and the experiment runners
  call Haiku 5.5.** `EXTRACTION_MODEL` moves from `claude-opus-5` to `claude-opus-5-5`. The request already had the
  shape Opus 5.5 requires: adaptive thinking, structured output through `output_config.format`, no forced
  `tool_choice`, and the refusal checked before the content. One thing would have changed without anyone seeing
  it: Opus 5.5 thinks at effort `medium` when none is named, where Opus 5 thought at `high`, and every reading on
  record was made at `high`. The request now names it (`EXTRACTION_EFFORT`), and a test asserts it. Opus 5.5 costs
  a fifth less ($4 and $20 per million input and output tokens, against $5 and $25), and its safety classifiers
  now include biology, which a chemical label can brush against; a decline was already an outcome the route
  answers (`ExtractionDeclined`). `apps/api/src/audit/fixtures/recorded.json` is re-recorded from Opus 5.5, and the
  audit page's sample reading regenerated from it: every field reads exactly as Opus 5 read it, each confidence
  0.01 lower or the same, in 488 output tokens (221 of them thinking) against Opus 5's 267. Its reply now opens with
  a thinking block where Opus 5's had none, so `textOnly` and `thinkingFirst` are now built from the text block
  rather than from the recording's own layout, which would have left the text-only layout untested. A second,
  timed call took 4.7 s for 416 tokens, about 88 a second, so the 40-a-second floor that keeps the 4,000-token
  budget reachable inside the two-minute timeout still holds. The two calls cost about $0.04. The MCP experiment
  runners call `claude-haiku-5-5` where they called `claude-haiku-4-5`; Sonnet was already 5.5. Every record of
  those experiments holds Haiku 4.5's answers, and a resume pends every case, model and run it has no answer for,
  so a resume after the switch would have paid for a whole set of Haiku 5.5 answers and appended them to a record
  of Haiku 4.5's. Both runners now refuse to start on such a record (`retiredModelRefusal`), all seven records on
  file among them, and say to give a new run its own directory rather than move a committed record aside. The
  notes in `mcp/server.ts` and `label-core` that cite what Haiku 4.5 did in those experiments stay as written. The
  prices, the two default efforts, the biology classifier and the 2,576 px image limit were each checked against
  Anthropic's pricing, effort, vision and "What's new in Claude Opus 5.5" pages on 2026-11-18, and each note that
  states one says so.

### Fixed

- **The setup-task and smoke-delay guards Open Door added, ported back.** `deploy/deploy.sh` now counts a setup
  as successful only when every container exited 0 and ECS's stop code is `EssentialContainerExited`, so a
  task ECS stopped (for example `UserInitiated`) whose migration trapped SIGTERM and exited 0 half done no
  longer passes; it fails before the service is touched, saying it was stopped by ECS (stop code X), not by
  finishing. Exit code 0 with no stop code fails as one that can't be trusted, `TaskFailedToStart` says to
  check the image pull and the instance's free memory, and a non-zero or missing exit code still fails as
  "the setup task failed". A task still STOPPING after the waiter gave up counts as settled only once every
  container has an exit code and a stop code is set. `deploy/smoke.sh` now refuses `SMOKE_DELAY_SECONDS`
  below 1 (exit code 2, naming the setting), so its retry loop can never send requests with no pause. Both
  scripts match Open Door's again apart from the header, host and checks; `deploy/deploy.test.ts` covers each
  rule, and its tests that used a delay of 0 now use 1.
- **Three deploy guards, from the owner's review.** The deploy job now refuses a run whose commit is not the
  current head of `main` (a "Re-run jobs" on an older run, or an older run approved late, would otherwise put
  old code over a newer release); the head is read with `gh api` and both values go through `env`, never into
  the script text. A setup task that stopped just after the waiter gave up is now judged by its exit code
  (clean continues; a failure or no exit code stops before the service is touched), instead of always
  failing; a task still running fails as before. Each smoke check now retries until it passes or its own
  deadline passes: `/` gets 180 seconds, because on a first service creation the service can report stable
  before the load balancer counts the target healthy (15 second checks, 2 passes) and answers 503 at once
  until then, and each later check gets its own 30 seconds (it was 5 tries each), five seconds apart, so one
  transient error does not fail a healthy deploy; the first check to run out of time still ends smoke. That
  caps smoke at about 5 minutes, and a smoke time setting that is not a whole number of seconds now stops
  it with exit code 2 and the setting's name. The head-of-main check now lives in
  `deploy/head-of-main.sh` (tested with a fake `gh`) and also runs right before the image is
  built and pushed, so a refused run pushes nothing (and takes no place in ECR's keep-5), and the build and
  push step has its own 8-minute timeout, so a slow build fails before the service is touched. The job's
  timeout is now 58 minutes (was 55): the worst case is build and push (8), a setup wait (10), a settle wait
  (30), smoke (5) and checkout, login and guards (1), about 54, and 58 stays inside the one-hour OIDC
  credentials, which are taken about a minute into the job. A setup task
  that is still STOPPING but whose containers have all exited is also judged by its exit code.

- **The deploy pushed three manifests per tag.** On GitHub's runner buildx adds a provenance attestation by
  default, so each push made an image index (the tagged entry) plus two untagged manifests. ECR's scan on push
  never scanned it, and the keep-5 lifecycle rule counted all three per deploy, so it kept fewer than two deploys
  and could expire the untagged image a tagged index still points to. The build now passes `--provenance=false
  --sbom=false`, so each deploy pushes one plain image under its tag, and `deploy/deploy.test.ts` checks both flags.
- **One em dash a visitor still saw.** The findings rail's heading over results that are not verdicts wrote its em
  dash as the character reference `&#8212;`, which the browser renders as the character but the em dash guard did
  not read as one. Task 18's walk through the production image found it on 2026-11-22. The heading now reads "Not
  verdicts: no provision is being applied", and `noEmDashes.test.ts` catches an em dash written as `&#8212;`,
  `&#x2014;` or `&mdash;` in a template or `index.html`, as well as the character.
- **No high or critical advisory left in the lockfile.** The new audit gate failed on its first run on
  2026-11-22: 22 advisories, two critical and four high, all in tools that run while building or testing and
  none in the image, which `verify:image` holds to the server's own packages. `npm audit fix` moved the lockfile
  alone, and no range this repository declares changed: `shell-quote` 1.9.0 to 1.12.0 (GHSA-pqg4-j6r4-53mv, critical) under
  `concurrently` 10.0.4 to 10.0.7, `brace-expansion` to 1.1.22, 2.1.8 and 5.0.13 (GHSA-q2hr-2g5m-vwhr,
  GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p), `follow-redirects` 1.16.0 to 1.16.3 (GHSA-q3jh-wrc6-jgq8),
  `source-map-js` 1.2.1 to 1.2.4 (GHSA-68fv-2mgg-jv7q) and Vite 8.2.1 to 8.3.8 (GHSA-9jrq-w75r-8gcw and five
  more, its dev server's), with `rolldown` 1.2.3 to 1.2.19 and `postcss` 8.5.26 to 8.5.33 behind them, and typescript-eslint
  8.67.0 to 8.73.0, whose own new range takes the top-level `minimatch` from 10.2.6 to 11.0.9. The nine left are
  moderate or low, and `npm audit fix` left them in place: Vitest's mocker,
  esbuild's Windows dev server, `glob`, `minimatch` and `editorconfig` under `js-beautify`, all build or test
  tools, and `@hono/node-server`'s `serveStatic`, which the MCP adapter never calls (it takes only
  `getRequestListener`), and whose patched 2.x is outside the adapter's declared range.
- **The sample's notice gives the date it was really read.** The sample reading was re-recorded on 2026-11-18
  (`569fdce`), and the notice still said 2026-09-15.
- **The design catalog is hidden in production builds.** `/design` is a workbench for the components, not a
  page for visitors. A build has it only with `VITE_DESIGN_CATALOG=true` (the dev server and the tests always do):
  without it the router does not register it, the masthead does not link to it, and `routes.json` leaves it out,
  read from the same variable through Vite's `loadEnv`, so the server answers it 404 as the client does. Its code
  chunk is still emitted, but nothing routes or links to it. `verify:build` builds without the flag and checks the
  404; the browser specs build with it for the catalog's own specs.
- **The audit page's market select draws its chevron like every other select.** It was the one bare `<select>`
  left, with the browser's own arrow flush against its right edge; it is now a `SelectField`, whose chevron sits
  8px in. Measured in a browser, every select on the audit page and in all three editor label types now has the
  browser's arrow off, 32px of right padding and the chevron 8px from the edge, centered. `selectChevrons.test.ts`
  allows a bare `<select>` only in `SelectField.vue` and the editor's toolbar, which draws the same chevron by hand.

- **The public audit path counts every visitor, blames a bad secret on the server, and stops saying available
  after the day's last read.** Three findings from the review of PR #122. A router built with a Turnstile check and
  no limits counted no visitor, so every token that passed read until the ledger stopped it; it is now refused when
  it is built, "A Turnstile check needs limits." A siteverify refusal whose `error-codes` include
  `invalid-input-secret`, `missing-input-secret`, `bad-request` or `internal-error` was `failed`, so a wrong secret
  in production would have told every visitor to complete the check again; it is now `unavailable` and logged as an
  error, and the four codes and their descriptions come from Cloudflare's "Error codes reference", read on
  2026-11-21. And the status's five-second ledger read is dropped whenever a read reaches the metered call, however
  it ends, and a ledger read still in flight at that moment is not kept, so a read that took the last reservation is
  not followed by a status saying another is possible.
- **One request could stop the server, and one could make it hold 200 MB; body-parser 2.4.0 and Zod 4.6.6 close
  them.** `npm audit --omit=dev` on 2026-11-17 reported advisories published since the security review of
  2026-10-18, and two were reachable, without a key. body-parser 2.3.0 (GHSA-27r3-jxmh-p828) left the decompression
  stream piped to the request once a compressed body had been read, with nothing listening for its errors. A gzip
  body followed by a zero byte and more bytes was read and answered, and then the bytes after it failed in the
  finished decoder and ended the process. The `express.json` parser in `app.ts` runs before any route, so any
  address would do, and the audit route's own parser had the same flaw behind its key. Zod 4.4.3
  (GHSA-mrhx-c7xc-m3w5) still judged every item of a list it was refusing for its length, so 254 KB of numbers sent
  to an export route as precautionary codes was answered with 127,002 issues in 13.4 MB, after 264 ms and 208 MB of
  heap, at 60 requests an hour per address; the saved-label routes judged the same way. `/mcp` was not exposed, since
  it refuses more than 5,000 elements before its schema runs. Both were measured against this app before the update.
  body-parser 2.4.0 detaches the stream, and Zod 4.6.6, the first release its advisory names as patched, refuses a
  list past its bound for its length alone: the same export request now takes 22 ms and 5 MB on 4.6.6 and on the
  4.6.7 the lockfile takes. `app.test.ts` sends the body-parser payload, the one body-parser's own
  regression test sends, and `bounds.test.ts` holds a list past its bound to one issue; each fails with the old
  version put back. Two tests changed with Zod. `/mcp`'s long-refusal test sent 4,900 codes, which now make one
  issue, and sends a list at its bound instead. And an assortment's over-long `mayBePresent` is still refused, but
  inside its union Zod now reports `invalid_union` at `data.ingredientsExemption` with the length issue inside it,
  so the bounds test reads the issues inside a union, and a caller's error names the exemption rather than the list.
  The rest were not reachable here and are taken because their patches fall within the ranges already declared. Mongoose's
  four (GHSA-gg4r-jv3p-qx3c, GHSA-wr5m-5jph-8m96, GHSA-8332-j7wj-wjw4, GHSA-6972-9mcm-vhwj) need a connection-level
  `sanitizeFilter`, discriminators, a schema built from input, or keys the caller chooses, and this server sets none
  of the first three and hands Mongoose only what the Zod schema accepts, which has no free-form keys. `ip-address`
  only ever reads `request.ip`, `qs`'s advisory is in `stringify`, which the server never calls, and the MCP adapter
  takes only `getRequestListener` from `@hono/node-server`. The lockfile moves
  body-parser 2.3.0 to 2.4.0 (with its own `content-type`, 2.0.0 to 2.1.0), Mongoose 9.9.2 to 9.12.2 (bringing the `mongodb` driver from 7.5.0 to 7.8.0, with
  `kareem`, `mquery`, `sift` and `@mongodb-js/saslprep`), Zod 4.4.3 to 4.6.7, `hono` 4.13.13 to 4.13.19,
  `@hono/node-server` 1.19.17 to 1.19.19, `ip-address` 10.7.2 to 10.7.6 and `qs` 6.16.0 to 6.17.1, and nothing
  else. The declared ranges rise to the first patched releases, `zod` to `^4.6.6` in all three workspaces and
  `mongoose` to `^9.11.4`, so an install that resolves afresh cannot land below them, and body-parser, which comes
  through Express, gets `^2.4.0` from an `overrides` entry in the root `package.json`, because Express's own range
  (`^2.2.1`) still admits 2.3.0. Zod 4.6.7 also changes the JSON Schema `/mcp` advertises for the nutrition
  panel's two column headings (`items: false`, with a minimum and maximum of two); Claude Code 2.1.311, run
  headless against the built server, still lists all four tools, and its `check_label` call was judged. `npm audit fix` was tried first and moved 74 packages, most of them
  build and lint tooling, so these were updated by name instead. What the audit still reports runs only at build
  time or in Vite's dev server (`picomatch`, `source-map-js` and `esbuild`, through Vite and Vue Router's build
  integration), plus `@hono/node-server`'s `serveStatic`, which nothing here calls and which is fixed only in its
  next major version.

- **On a GHS label printed elsewhere, the pictogram-size check waits for the size rather than measuring its own
  default.** With no `pictogramSideMm` stated, the engine draws each pictogram at its CLP Table 1.3 band's minimum
  and records that as both the size drawn and the size required, so on a label checked through `check_label` the
  check could never fail and said nothing, while the answer told the user that a pictogram smaller than CLP's
  minimum "is still reported". It now appears under the checks that did not run and asks for the side of the
  smallest pictogram: the request carries one side, drawn for every pictogram, and asked for "each" a label with
  one large pictogram and one small could send the large and clear the small. Because that one side may stand for
  several sizes, the check judges it once, as the smallest pictogram's, rather than pictogram by pictogram, which
  told a compliant 25 mm pictogram it was 15 mm. The field's description and `check_label`'s description say so,
  on an EU label only, since OSHA sets no minimum, and the two sentences that promised the report now say that
  where a pictogram's size is stated, one smaller than CLP's minimum is reported. The photo audit has no field for
  the size, so there the check is listed as a limit of this tool, which `docs/WHAT-IS-NOT-CHECKED.md` says, and
  the backlog entry that anticipated this fix is gone. Found by `/code-review max` on 2026-10-27, and the judging
  once by `/code-review high` on #118.

- **A raw fruit, vegetable or seafood that makes a claim can claim 21 CFR 101.9(b)(12)(i)(B).** (B) excuses "raw
  fruits, vegetables, and seafood for which voluntary nutrition labeling is provided in the product labeling or
  advertising or when claims are made about the product" (read from the eCFR on 2026-10-27), and the form's box
  for it said only "labeled voluntarily", so a raw fillet carrying a claim left it unticked and was reported for a
  second column the regulation excuses. The box, the field's note and its `/mcp` description now name both limbs,
  the description in the regulation's own words. The stored field keeps its name, `rawCommodityVoluntary`, because
  saved labels and requests carry it. Found by `/code-review max` on 2026-10-27.

- **The audit no longer cites a regulation for a signal word it cannot carry.** It explained one as "not one of
  the two signal words CLP Article 20 defines" on every audit, a US one included, and Article 20 defines nothing:
  it requires the relevant signal word on the label and bars "Warning" beside "Danger". Citing CLP Article 2(4),
  which does define the two words, would have been untrue as well, because it defines them in every official
  language, and a German label's "Gefahr" is a correct signal word this build does not carry. It now says what is
  true of every audit: not one of the two signal words this build carries, Danger and Warning. Articles 2(4) and
  20 and 29 CFR 1910.1200(c) read on 2026-10-27. Found by `/code-review max` twice that day.

- **The audit's help text gives the CLP minimum for the right band.** It called 74 × 105 mm "the smallest label
  CLP permits for a three-liter package", but Table 1.3 puts a 3 liter package in its first band, "If possible, at
  least 52 × 74"; 74 × 105 is the next band's hard minimum. It now says that 74 × 105 is required for a package of
  more than 3 liters and up to 50. Found by `/code-review max` on 2026-10-27.

### Changed

- **What the application says is in American English.** The form labels and help text, the landing, audit and
  design pages, the placement menus, the findings the rules report, the reasons a check did not run, the field
  descriptions an AI client reads through `/mcp`, `docs/WHAT-IS-NOT-CHECKED.md`, which every `check_label` answer
  points to, and the known-bad fixtures' descriptions said "litres", "millimetres", "labelling", "labeller",
  "recognises", "catalogue", "colour", "centre" and "Untick". The worst of it was in US findings: "labelling" in
  sentences about 21 CFR, which writes "labeling", and OSHA's precedence clause C.2.1.4 reported in CLP's words,
  "sensitisation" and "skin and eye irritation", where OSHA writes "sensitization" and "skin or eye irritation".
  That reason now spells and joins those words as each regime does. Quoted text keeps its spelling, because it is
  quoted: the CLP hazard class names and H- and P-statements; the CLP Table 1.3 capacity bands, which the label-
  and pictogram-size findings now quote as Table 1.3's "Not exceeding 3 litres" band rather than splicing them in
  lowercase beside "liters"; and the two small-container citation titles, which are the sources' own headings. All
  three were re-read on 2026-10-27, OSHA's from the eCFR, which heads 1910.1200(f)(12) "Small container
  labelling", and CLP's from the Publications Office consolidation of 2026-07-01, and `docs/SOURCES.md` records
  it. The stored placement values (`centre`, `bottom-centre`) are unchanged, because saved labels carry them; the
  menus show them as "center". A capacity of one now reads "1 liter". A test judges every fixture, drawn and
  described, and fails on a British spelling in a finding, a rule title, a reason a check did not run or could not
  be made, or a field description of the schema `/mcp` publishes, excusing only the CLP bands and class name by
  their exact words; another pins both precedence wordings. The web app's copy and the `/mcp` server's own text
  are outside that test. Code comments, identifiers, the inputs of the recorded `withoutTool` experiment and the
  em dashes in the interface are not in this change.

- **The design system and screen descriptions in `docs/DESIGN.md` match the application as built.** They were
  copied to Claude Design on 2026-10-22, and checked against the code when that project found three of their claims
  untrue. Many more were. The severity scale was credited to ANSI Z535.1, which defines only the colors; the signal
  words, and so the scale, are Z535.4's, as `label-core` already says, and the summary table at the top now says so
  too. The Guidance example was a 2D-placement finding no rule produces; the table now pairs each finding severity
  with one the rules do produce, says when a blocking finding disables Export and when it asks first, and no longer
  calls PASS a signal word or the Z535 colors part of the labels this app prints. Plex Sans Condensed was listed
  and is not loaded. The landing page had an audit demo it does not have, saved labels were cards with a compliance
  status where they are rows with none, and `/labels/new` was a chooser of three cards where it opens the editor on
  a new document. The route table lacked `/design` and the 404. The editor sketch drew the ⊕ glyph, a PDP toggle
  and disclosure arrows on sections that are always open; the canvas was given PDP, safe-margin and bleed overlays
  where it has Quiet zones and Dimensions; and the checks rail is 340px, not 320. Selecting a finding was said to
  scroll the canvas, where it highlights and scrolls the form section that drives the element, when there is one.
  Findings were said to use `role="alert"`, where the editor announces them politely as one summary line and the
  audit does not announce them, and the Verification checklist asked for the alert. GHS pictograms were said to carry
  a `<title>` each, where the text view names their symbols. A 4.5:1 contrast claim is gone, because one pairing
  measures 4.455:1, and a dimension callout no longer draws itself, because nothing animates. The type sizes, the
  callouts as section dividers and the first-invalid-field focus were also untrue and are gone. The "Not verdicts"
  entries, which the sections did not mention, are now described. Spelling in both sections is American and the em
  dashes are gone. The rule-set plan and the phase records were not rewritten, though they still name the 2D
  placement guidance and the alert as planned.

- **The README describes the application as it stands before deployment.** It had stopped at phase 5. It now has
  the photo audit as built (key-gated, with its sample label), the `/mcp` server and its evaluation, the
  pre-deployment source verification and security review, and the documents a reader needs in its table. Its sample findings
  were invented: one cited a superseded clause ("GS1 General Specifications 5.2.3"), and one, a "Sunrise 2027"
  notice, is a finding the engine does not produce. They are now the engine's own findings on two of its known-bad
  fixtures, with the citations those rules carry, and the counts beside them are said in prose. It also said unconfirmed quiet zones fall back to the general 7X
  minimum, where the rule says nothing at all, and that extraction used the editor's schema, where it uses a
  content-only projection of it. Spelling is American and the em dashes are gone. The live address waits for
  phase 8, whose checklist now names it.

### Added

- **The audit page offers a sample label, so a visitor without the audit key can see the audit work.** Since
  security fix 2 a public deployment reads photographs only for people given its key, which left everyone else a
  page that could do nothing. "Try the sample label" puts up the acetone label the extraction was recorded against
  (`apps/api/src/audit/fixtures/sampleLabel.png`, printed with both DANGER and WARNING) beside the reading
  claude-opus-5 gave it on 2026-09-15, and says that the reading is a recording. Both are static files in the web
  app, so loading them sends nothing to `/api/audit`, needs no key, and works when the server cannot read
  photographs at all. The reading is what the server's own `extractGhsLabel` makes of `recorded.json`, written by
  `npm run write:sample-reading` in `apps/api`, and `sampleReading.test.ts` fails if it or the copied photograph
  drifts from its source. The market is set to EU CLP, the one the reading was made under. Every row arrives
  unaccepted, and the capacity and size are left for the visitor to type, as on any audit. Once they are, the
  report names the Article 20(3) conflict. The sample's photograph is decoded before anything on screen changes, so
  a sample that cannot be loaded leaves the visitor's own photograph, accepted rows, market and camera as they were
  (the high review found that handing it to the camera threw them away); a market picked while it loads stands; and
  a running camera is let go only once the sample is ready. The drift test also pins the photograph's SHA-256 as it
  was recorded, since regenerating it rewrites both copies at once. The notice that the reading is a recording goes
  with it, including when the sample photograph is then read for real. Two older faults on this page came to light
  on the way and are fixed: a read that was overtaken by a new photograph or market left "Reading…" on the button
  for the rest of the visit, and nothing kept a second read from starting while one was in flight. James chose static files over a server route, the market alone over
  prefilling a capacity and an invented size, and offering it always rather than only without a key.

### Changed

- **Nothing is added to `docs/BACKLOG.md` until Phase 8 is deployed** (James, 2026-10-19). Since the freeze of
  2026-10-17, every finding that was not must-fix still got one line there, so each review grew the file. Such a
  finding is now listed once on its pull request (in the description for a per-commit review, in a comment for the
  pull request's own) and gets no work. `CLAUDE.md` and the backlog's notice say so. The two entries the high
  reviews of #113 and #114 had added are taken out, and their findings are listed in comments on those pull
  requests instead. The older entries stay until the file is settled once after Phase 8, as its notice says.

### Fixed

- **`/mcp` takes one message per request, holds no subscription open, and names at most twenty of a refusal's
  issues.** Finding 5 of `docs/security-review-2026-10-18.md`. Only `tools/call` was counted, so a 4.5 KB legacy
  batch of 100 `tools/list` answered 2.53 MB and counted as nothing, and a call batched with 99 lists counted as
  one. A batch of more than one message is now refused with 400 in 131 bytes, whether or not the allowances are
  on, and counting is unchanged, so connecting still costs nothing: Claude Code 2.1.169 was re-run headless against
  `/mcp` before and after, sent the same four single-message handshake requests both times, and spent one of its 60
  on its one call. Batches left the protocol in revision 2025-06-18, and neither Claude client sends them. One client also held
  all 1,024 of the SDK's subscription slots open in 3.1 s, because the SDK advertises `tools.listChanged: true`
  unless told otherwise. The tool list never changes while the server runs, so the server now says `false`, and
  the SDK acknowledges each `subscriptions/listen` with nothing to deliver and closes it at once: 1,030 listens
  were all acknowledged and left 2 sockets open, where before they left 1,025. James chose both remedies over
  counting batched messages, capping batch size, weighting by answer size, or capping subscriptions per client or
  overall. A `check_label` input error named every bad item, so 4,900 unknown precautionary codes answered 754 KB;
  it now names the first twenty and counts the rest (3.2 KB). The other three tools take one or two fields and
  cannot raise more. `tools/list` is byte-identical to before.
- **`proxy-addr` 2.0.8 and Vue 3.5.42 in the lockfile.** `npm audit --omit=dev` reported `proxy-addr` 2.0.7
  (GHSA-jqcg-44mw-7w3h, critical) and `@vue/server-renderer` below 3.5.42 (GHSA-g2v6-rqmx-r4w6, high). Neither was
  reachable: the server trusts a hop count rather than a subnet, and nothing renders on the server. Vue pins
  `@vue/server-renderer` exactly, so `vue` and its nine `@vue/*` packages move together from 3.5.41, and
  `apps/web`'s range rises to `^3.5.42`. Nothing else in the lockfile moved. The audit goes from five advisories
  (one critical) to two, the build-only `esbuild` and `source-map-js`.
- **The Saved labels page lists the labels this browser saved, and says plainly that only this browser can change
  them.** The browser keeps each label's edit token in `localStorage` (`packwright.savedLabels`), with a copy in
  memory so a refused storage still lets the visit edit what it saved; it sends the token with a save or a delete,
  and lets go of it when the label is deleted or the server no longer has it. The page says that a label can be
  changed or deleted only from the browser that saved it, that clearing the browser's storage loses that for good
  while its link still opens it, and that labels are removed 30 days after their last change. It counts this
  browser's labels, and says the app's count only when the app is full. A label opened from someone else's link
  can be read and saved as new, and its Save is held back with the reason beside it. The medium review found two
  ways to lose every token, both fixed: an answer without a `labels` list was read as "every label is gone", and one
  unreadable id in storage made the server refuse every list. The end-to-end specs clean up with each label's token
  and fail when the server refuses.
- **Saved labels have an owner now: changing or deleting one needs the edit token its creator was handed, writes
  are limited per address, and labels expire 30 days after their last change.** Finding 4 of
  `docs/security-review-2026-10-18.md`. Any caller could list every saved label, overwrite one, delete one, and fill
  the 20-label cap so nobody else could save; reproduced as two callers, the second listed, overwrote (200) and
  deleted (204) the first's label, then filled the cap, and a third was refused. Creating a label now returns a
  32-byte random token once, and the server keeps only its SHA-256; `PUT` and `DELETE` require it in `X-Edit-Token`,
  compared in constant time, and answer 403 without it, carrying the hash across a replace so a label stays
  editable after its first edit. Reading stays open by link. The list of every label is gone, because it published
  every link: `GET /api/labels` answers the cap and count, and summaries only for the ids it is given in `?ids=`.
  A label's id is now twelve random bytes: a default ObjectId keeps five bytes fixed per process and counts up in
  three, so one saved label gave away most of every other id, and guessing them against `?ids=` would have rebuilt
  the list (found by the high review).
  Writes have per-address hourly limits beside their reasoning (ten creates, James's figure; three hundred
  replaces, one manual Save every twelve seconds; two hundred deletes, the cap), and a TTL index on `updatedAt`
  removes a label 30 days after its last change, which every save restarts. James chose expiry and a larger cap
  over a per-client share, so the cap rises from 20 to 200, and its 409 now says labels expire. A label stored
  before tokens has no hash, so it can be read and nothing else until it expires. `LABEL_CREATES_PER_HOUR` exists
  for the end-to-end suite, which reuses one server between local runs. The list's cursor, page size and their
  index go with it. New tests fail with each change reverted.
- **The photo audit's spending cap now holds: the key is required on the public deploy, the body is read after the
  guards, junk images are refused for free, and the day's count survives a restart.** Findings 2 and 3 of
  `docs/security-review-2026-10-18.md`. The route parsed its 10 MB body before its limiter and key ran, so a nested
  body cost 635 ms and 267 MB before its 401; it counted a call as soon as the body parsed, so three one-character
  "images" spent a three-call day and a real photograph then got 429; and the day's count was a variable, so a
  restart started it again at zero. The body parser now sits inside the route, after the limiter and the key, and
  the route is mounted ahead of the 256 KB parser the other routes share: the same nested body without a key is
  refused in 15 ms. Image data must be base64 opening with its declared type's signature (JPEG, PNG, GIF and WebP,
  each read from its specification) before a call is counted. The count is one database document per UTC day, taken
  in one atomic step, so a restart or a second task cannot reset or double it, and an unreadable count refuses
  rather than spends; the day's first call is tried twice, since calls racing to create the day's document lost
  about three in ten to a false "limit reached" (found by the medium review). James decided that an anonymous budget
  shared by everyone can always be drained, so `AUDIT_API_KEY` is now required in production wherever
  `ANTHROPIC_API_KEY` is set, and the server refuses to start without it; the audit page asks for the key when the
  server needs one (`GET /api/audit/status` says so), keeps it in the browser, and sends it as `X-Audit-Key`. The
  daily cap is a setting, `AUDIT_DAILY_LIMIT`, and its default falls from 200 to 10 (about $1.30 a day) so it sits
  well inside a small monthly spend limit. New tests fail with each change reverted.

- **One request can no longer hold the server for minutes: every field has a bound, and the text code that grew
  faster than its input is linear.** Finding 1 of `docs/security-review-2026-10-18.md`. No free-text field had a
  maximum length, no list a maximum count, a stock no largest size and a type size no smallest, and six paths then
  grew quadratically or worse, blocking the event loop and `/health` inside the 256 KB body limit. Re-measured before
  the fix at n = 32,000: wrapping 18.0 s, the filename trim 7.4 s, the Digital Link trailing slashes 7.4 s, the URI
  split 3.1 s and the SI amount 0.85 s, each quadrupling per doubling; through the routes, artwork text took 9.1 s to
  export and a 1e308 stock or 1e300 magnification answered a 500. The schema now bounds every field
  (`INPUT_BOUNDS`), each figure sized against the longest real values found (ingredient lists to 7,730 characters,
  IUPAC names to 626, the 342-character RACC category) and set far above anything a rule judges, so a non-compliant
  label still reaches its rule; the export requests share one stock schema rather than three copies. `wrapTextMm`
  keeps a running width that is the same float as measuring the line; the four patterns are replaced by scans that
  return what they matched; PDFKit is given at most 256 spaces per call, since its layout costs spaces times length
  and the bounds still allow 42,000 spaces in a line; the filename is cut at 100 characters, which also caps
  `Content-Disposition` (a 50 KB header had failed the client); and the widest and smallest lines are found by
  folds, in both engines and in the rules, since spreading every line into `Math.max` or `Math.min` failed past
  about 122,000 lines and answered a 500 (the rules' copy was found by the medium review). The allergen rule
  struck the other ingredients' names out of the printed list once for every ingredient bearing an allergen, and
  900 milk and egg entries took 1.7 s inside the bounds; it now does so once per allergen, with the same findings,
  in 22 ms (found by the high review). After: each path under 5 ms at n = 32,000 and wrapping 47 ms at 256,000;
  anything past a bound is refused in under 40 ms with the field named; a 235 KB ingredient list in 0.1 mm type on
  1 m stock exports in 200 ms (3.8 s without the PDF chunking); and the worst case found inside the bounds is
  `check_label` on 1,000 entries spread over all nine allergens, about 0.5 to 0.75 s, since the allergen rule still
  strikes out every name once per allergen (a linear rewrite is in `docs/BACKLOG.md`). What a bound could refuse
  that is lawful is in `docs/WHAT-IS-NOT-CHECKED.md`, "Input limits". The rewrites are checked against the old
  implementations, kept in the tests as oracles over seeded inputs. New tests fail with each bound,
  the wrapping, the chunking, the filename cap, each fold and the allergen strike-outs reverted; the four pattern
  rewrites change only speed, so each was reverted against its reproduction instead, and the time came back.

- **A barcode in GS1's on-demand X-dimension band is no longer reported, and its bars are no longer allowed short.**
  Table 5-44 of the General Specifications 26.0, re-read from the rendered pages 410 and 411 on 2026-10-18, sets the
  EAN/UPC X-dimension from 0.264 to 0.660 mm, and its footnote (*) allows 0.249 to 0.264 mm "only" to "on demand
  (e.g., thermal, laser) print processes" (item 12 of `docs/verification-2026-10-17.md`). The magnification check
  reported everything under 0.80x, so a label using that allowance was reported for it. A label does not say how it
  is printed, so in that band the check now gives no verdict and says so as a limit of the tool; below 0.249 mm the
  violation stands, and names the allowance. The second half was hidden behind the first: footnote (**) says the bar
  height "SHALL NOT be truncated below the minimum as listed" with any method of printing, and the minimum height
  went on scaling down below X 0.264, so bars of 17.6 mm at 0.77x passed where 18.28 mm is listed. Below the minimum
  X-dimension the floor is now the listed height (18.28 mm, 14.58 mm for EAN-8), and the engine draws a bar height
  left blank at that floor too. The high review of the fix caught three things in it: at X 0.264 itself EAN-8 was
  held to a scaled 14.584 mm rather than the listed 14.58; the bar-height pass called 18.28 mm "the minimum for this
  X-dimension" where the table lists none below its minimum, and now says whose figure it is; and a symbol in the
  band beside one reported went unmentioned, where it is now named in the finding. New tests fail with each change
  reverted.

- **The Digital Link pass says what it checked.** For a link built from the editor's fields it said the link
  "resolves to" its URI, which nothing tested, and GS1 Digital Link URI Syntax 1.7.0 §2 says applications "SHALL NOT
  assume" a conformant URI points to a resolver (the Digital Link part of item 13). Every pass now says the link as
  built or as printed is conformant, and that whether it points to a resolver was not checked.

- **A CLP small package's inner label is held to the list Annex I 1.5 gives it.** The small-container check was
  wrong three ways under CLP (item 10 of `docs/verification-2026-10-17.md`), read again from the 2026-07-01
  consolidation on 2026-10-18. 1.5.1.2, as amended by 2024/2865, lists "the hazard pictograms, the signal words, the
  product identifier ... and the name and telephone number of the suppliers", and the check left the signal word
  out, so its pass could clear an inner label without one. It gated the tie-on tag or outer-packaging route of 1.5.1
  on 1.5.2.1's 125 ml, which 1.5.1 does not have, so a larger package was reported for using it. And at 10 ml or
  less it demanded the supplier's name and telephone, though 1.5.2.4.2 can lighten the inner label to the product
  identifier and, where appropriate, GHS01, GHS05, GHS06 and/or GHS08. The signal word is now listed, and only
  OSHA's provision stops at a capacity. At 10 ml or less, 1.5.2.4 reaches a label only where one of 1.5.2.4.1's
  conditions holds and the product is not a plant protection product or biocide (1.5.2.5), which no label states. So
  missing supplier details there are neither reported nor passed, and the check says so as a limit of the tool; the
  review of the fix caught a first version that applied 1.5.2.4.2 on capacity alone. The editor's note no longer
  gives CLP a threshold. New tests fail with each change reverted.

- **The small-container check asks only for the pictograms and signal word a classification carries.** OSHA's
  1910.1200(f)(12)(ii) lists "Pictogram(s)" and "Signal word", and CLP the same, and the check demanded both of every
  label, including a classification with neither (the OSHA part of item 13). On a CLP label each pictogram Annex V
  assigns, less any Article 26 makes optional, must now be there, asked of the drawing since a label may declare
  its own; the high review caught a first version that passed a label with none. OSHA's assignments are Appendix
  C.4's, which this tool does not hold, so a US label drawing no pictogram gets no pass and a stated limit. Which classifications
  carry a signal word is not in this tool's tables, so a small container carrying none now gets no pass and no
  finding, and the check says so as a limit of the tool. One that does carry one has it held to printing. New tests
  fail with the old demands restored.

- **Article 26(1)(a)'s exception is applied: GHS02 stays compulsory beside GHS01 on a Type B.** (a) makes GHS02 and
  GHS03 optional beside GHS01 "except in cases where more than one of these hazard pictograms are compulsory", and
  Annex V assigns a Type B self-reactive substance or organic peroxide both GHS01 and GHS02 (item 11). The precedence
  check called GHS02 optional there, and a label declaring GHS01 alone drew only an advisory suggesting a precedence
  rule might account for it. A classification carrying both rows of one of those classes is now read as Type B:
  GHS02 is not called optional, and its absence is a violation cited to Article 26(1)(a), whether or not GHS01 is
  drawn, except on a CLP inner label of 10 ml or less, where 1.5.2.4.2 may excuse it and it stays an advisory.
  `docs/WHAT-IS-NOT-CHECKED.md` says to declare a Type B by both rows. GHS02 from another class,
  beside a Type A, is still optional. A new fixture and tests fail with either change reverted.

- **The CLP pictogram size pass no longer claims the one fifteenth it did not reach.** It said a pictogram meeting
  Table 1.3 met 1.2.1.3's "one fifteenth" too, which at the table's own 32 mm is false: 1,024 mm² against 1,036.3
  (the CLP part of item 13). It now says whether the drawn pictogram reaches the fraction and, where it does not,
  that the difference is not judged, saying nothing of it for 3 litres or less, whose label size is only "if
  possible"; `docs/WHAT-IS-NOT-CHECKED.md` says why the tabulated figure is what is
  enforced. A new test fails with the old claim restored.

- **A tabular Nutrition Facts display over 40 in² waits for its vertical space instead of being reported.** The
  format rule reported every tabular display on a package over 40 in² that did not state its vertical space, saying
  "a reduced display is permitted only at 40 in² or less". But 21 CFR 101.9(d)(11)(iii) permits a tabular display at
  any size where there is not "approximately 3 in" of continuous vertical space (item 2 of
  `docs/verification-2026-10-17.md`). With the space unstated, the rule now stands down and asks for it, linking the
  editor's existing field. Stated short, the display passes under (d)(11)(iii) as before. Stated 3 in or more, it is
  reported, with a message naming both routes and why neither applies. While it waits, and where it refuses the
  display, the type-size check does not certify the reduced display's lower minimums either: type that meets them
  but not the vertical display's gets no verdict. New tests fail with either wait removed.

- **A vitamin or mineral under 2% of its RDI may be declared as 0%.** 101.9(c)(8)(iii) says such amounts "may be
  declared by a zero", and the percent Daily Value check reported 0% as the wrong figure (item 5). Zero is now one
  more permitted figure wherever the amount present, the unrounded one where the label gives it, is under 2 percent
  of the RDI, and the message names the zero as that permission rather than as a figure the amount gives. The
  banded figure is still accepted beside it, and a DRV nutrient such as sodium is unaffected. New tests fail with
  the permission removed.

- **The (b)(12)(i)(C) exemption needs the second column on the label.** (C) excuses products that "provide an
  additional column of nutrition information", and the exemption was granted from the declared column basis
  alone, so a panel declaring an as-prepared column and drawing one column passed as exempt (item 6). It is now
  granted only where the second column is drawn and printed in full, judged on the column's own omissions and on its
  box lying on the label, so an unrelated defect elsewhere in the panel does not cancel it; otherwise the 200 to 300
  percent duty stands and the column is judged like any other. Its pass now says it read the column (or, on an egg
  carton whose panel is presented elsewhere, that the column is declared), and that the product's own qualification
  is what it did not check. The test that had locked in the old behavior now draws the column, and
  new tests fail with either condition removed.

- **The Calories and nutrient-row type sizes cite 101.9(d)(1)(iii).** The 16 and 10 point Calories minimums were
  cited to (d)(5), which states no size, and the 8 point nutrient rows to "(d)(7)(iii)", which does not exist (item
  7). Both figures are in (d)(1)(iii), re-read from the eCFR on 2026-10-18, and the rule, its citation list and the
  comments beside the figures now say so. A new test fails with either old citation restored.

- **Three exempt passes name every condition they do not check.** The (j)(3) pass described a broader exemption
  than the paragraph and left two of its five conditions off its "not checked" list: (i), the type of food
  (j)(2)(i) and (ii) describe, and (iii), "not for immediate human consumption"; it also omitted the § 101.11
  carve-out. The (j)(9) pass dropped "solely" and paraphrased "at a site other than where originally
  processed or packed" as "elsewhere". The (j)(11)(ii) pass left out (j)(11)'s scope, packaged single-ingredient
  fish or game meat outside the meat and poultry Acts (item 8). Each pass is now worded from its paragraph, and a
  new test checks the words.

- **Type between a permission's floor and the usual minimum gets no verdict.** Three provisions let type go
  smaller on a condition this tool cannot test, and each was reported against the usual minimum (item 9 and
  decision B). They are 101.9(d)(3)(ii), a serving size at 8 point where it "does not fit in the allocated
  space"; 101.9(j)(13)(i)(B), 6 point on a package under 12 in², where whether that replaces (d)'s minimums is
  unsettled (James's decision B), and down to 1/32 inch on a package of 3 in² or less, since the same sentence
  lets an individual serving-size package follow 101.2(c)(2); and 101.2(c)(2) itself, 1/32 inch on the
  information panel of such a package. Type in those bands is now neither reported nor counted, and the passing message names what it left
  alone. Type below a permission's floor is still reported. 101.2(c)(1)'s soft-drink bottle exemptions reach
  information formed onto a bottle or printed on its closure, never a paper, plastic foam jacket or foil label,
  so they do not reach what this tool draws. `docs/WHAT-IS-NOT-CHECKED.md` records all four. New tests fail with
  each band, and each floor, removed.

- **A missing vitamin or mineral is said to be required by 101.9(c)(8)(ii).** The message named (c)(8)(iv), the RDI
  table the figures are read from, as the paragraph making them mandatory, and comments attributed "additional
  levels of significance" to (c)(8)(ii), though it is in (c)(8)(iii) (the (c)(8) part of item 13). The table now
  records the mandate separately from the source of its figures, and a test fails with the old attribution.

- **A single-ingredient food is no longer blocked for having no ingredient list.** An empty list was a blocking
  finding, "A packaged food must list its ingredients", cited to 21 CFR 101.4(a)(1). But the duty is FD&C Act
  §403(i)(2), which requires the name of each ingredient only "in case it is fabricated from two or more
  ingredients" (101.100(a) restates the scope), and 101.4(a)(1) governs how a list is written, not whether a food
  owes one. Item 3 of `docs/verification-2026-10-17.md`. The label now says whether the food is made from a single
  ingredient, a new `singleIngredient` field, asked for in the editor's Ingredients section when the list is empty
  and accepted by `check_label`. Stated "two or more", a missing list is still blocking, now cited to §403(i)(2).
  Stated "single", the rule passes on the document, saying no list is required and that it did not check the food
  is one ingredient, nor, with nothing listed, whether it is a major food allergen (list the one ingredient with
  its allergen tag for that check to run). Left unstated, the rule stands down and asks, under "checks that did
  not run", rather than guessing either way. Adding an ingredient clears the answer, so a hidden one cannot come
  back into force when the list is emptied again. A list printed anyway is judged as before. `docs/SOURCES.md` lists §403(i), read from
  govinfo's 2024 edition. New tests fail with the pass removed, with the old citation restored, with the decline
  removed, and with an unstated fact blocking as before.

- **An allergen's "specific type" that only names the category no longer counts.** FD&C Act §403(w)(2) says that
  for a tree nut, fish or Crustacean shellfish, the food source name "means the name of the specific type of nut
  or species", and any non-blank type was accepted, so a type of "tree nuts" printed "(tree nuts)" and cleared
  (item 4). The category's own words ("tree nuts", "nuts", "fish", "shellfish", "Crustacean shellfish" and their
  forms), and the collective names that stand for them ("mixed nuts", "seafood"), are now no specific type: the rule reports `FDA_ALLERGEN_SOURCE_NOT_SPECIFIC`, quoting what was typed,
  and the engine prints nothing for it and records the omission, as it does for a type left blank, naming the
  typed category only where one was typed. The words are
  matched whole, with case, spacing, hyphens and punctuation folded out ("tree-nuts", "Shell fish."), so "pecan
  nuts" and "Atlantic cod" still count; whether a typed name is a real species is not
  checked, and `docs/WHAT-IS-NOT-CHECKED.md` says so. A new fixture and test fail with the category accepted again.

- **"Peanut" and "soybean" declare peanuts and soybeans.** The allergen rule matched only the statute's exact
  names, so "peanut butter" or "soybean oil" with no parenthetical was reported undeclared, though
  §403(w)(1)(B)(i) excuses an ingredient whose name "uses the name of the food source". James decided on
  2026-10-17 (decision A of the record) that the singular of the statute's own name is that name. "Soy" and
  "soya" are still reported, since only FDA's nonbinding guidance accepts them, and the engine still prints the
  statute's word. (B)(ii)'s caveat holds for the singular too: "peanut" inside a non-allergen ingredient's name
  declares nothing. The new test fails with the singulars removed.

- **The SI declaration must state an SI unit.** The Fair Packaging and Labeling Act requires the net quantity in
  "the SI metric system" (15 U.S.C. 1453(a)(2)), and the pass accepted any text in the metric field, so "12 oz"
  there cleared both systems (the FPLA part of item 13). The rule now wants an amount in grams, liters or meters,
  with an SI prefix from micro to kilo or none, as a symbol or spelled out in either spelling, or the square or
  cubic meter; anything else is a new violation, `FDA_NET_QUANTITY_METRIC_NOT_SI`. The units come from NIST
  SP 811 and SP 330, read on 2026-10-17 and added to `docs/SOURCES.md`. Case is not judged, since "340 G" on a
  label set in capitals states grams to any reader. The pass now names the amount it found, no longer says both
  systems are covered, and says it did not check that the other declaration is in inch/pound units or compare the
  two figures. On a random package or one packaged at retail, only an SI amount is called the SI statement the
  exemption permits. A new fixture and test fail with the unit check removed.

- **The net quantity is printed in boldface.** 21 CFR 101.7(h) says the declaration "shall appear in conspicuous and
  easily legible boldface print or type", and the US food engine drew it in the regular face on every label while
  the five net quantity rules reported it compliant; the 2026-10-17 source verification found it (item 1 of
  `docs/verification-2026-10-17.md`). It is now drawn at the emphasis weight the statement of identity uses: IBM
  Plex Sans SemiBold, the heaviest face Packwright embeds, which the project reads as boldface since the regulation
  does not define it by weight. It is sized and measured in that face, whose lowercase "o" is 0.546 em against
  Regular's 0.540. The type-size rule and the 101.7(f) separation rule read the face the declaration prints in, so
  the engine and the rules agree on its letter height and on the width of its "N", and the PDF embeds the same
  face. The editor's "set the size by hand" seed is computed in that face too (8.73 mm on the default label, where
  Regular gave 8.82), so ticking it no longer grows the declaration. As with the statement of identity, no rule
  judges the weight, since it cannot fail on a drawn label, and on a described label nothing claims it;
  `docs/WHAT-IS-NOT-CHECKED.md` says both. New tests fail with the weight removed, with either rule measuring
  Regular, with the engine sizing from Regular, and with the seed computed from Regular, and the lower-case
  type-size edge is pinned at 8.73 mm passing and 8.72 failing.

### Added

- **A security review before deployment** (`docs/security-review-2026-10-18.md`). Everything the deployed
  application exposes was read and probed against its own handlers: saved labels and exports, the photo audit, and
  `/mcp` with every function its tools reach. Five findings are must-fix. Free text has no length limits and label
  dimensions no bounds, and six places in the text and Digital Link code grow quadratically, so one request within
  the body limit can block the server for up to five minutes. The audit's daily spending cap can be reset by
  knocking over the task and drained with junk data that costs nothing. Saved labels can be overwritten or deleted
  by anyone. `/mcp` counts only tool calls, so a batch of listings rides free. James decided that saved labels get
  an edit token and that the Anthropic workspace gets a hard spend limit; four fix pull requests follow. Two
  dependency advisories `npm audit` calls critical and high do not reach this application as configured, and their
  patches ride with the fixes.

### Added

- **A source verification before deployment** (`docs/verification-2026-10-17.md`). Two parts. First, whether any
  source changed since it was read: none did. Part 101 and § 1910.1200 were last amended before the project read
  them, the U.S. Code sections are unchanged in the 2024 edition, GS1's releases are current, and CLP's 2027-01-01
  consolidation, already published, changes nothing Packwright uses. Second, whether each of the 87 cited provisions
  and the reference tables say what their findings claim: four readers quoted every operative passage, all 290
  checkable quotes were confirmed as exact text in independently fetched copies, and every flag was verified by hand.
  The readers returned HOLDS for 69 of 98 items. Thirteen are must-fix under the bar in `CLAUDE.md`, among them a net quantity printed in the
  regular face on every US food label though 101.7(h) requires boldface, a single-ingredient food blocked for having
  no ingredient list, an allergen "specific type" of "tree nuts" passing, and CLP's Article 26(1)(a) exception left
  unapplied; they are to be fixed in four pull requests that follow. All 70 EU single hazard statements match Annex III exactly; its 12 combined statements are not carried.
  OSHA's 2024 transition creates no permission the rules report, and the environment pictogram on a US label stays a
  violation on the regulation's text, which settles that open backlog entry. James decided the two open readings:
  singular forms of the statute's allergen names count, and type between 6 point and the usual minimum on packages
  under 12 in² will get no verdict, with the fix.

- **`docs/SOURCES.md` lists every official document the app was built from.** The sources were recorded beside
  each figure, as `CLAUDE.md` asks, but nowhere in one place: about 117 module notes across 45 files, the `/rules`
  page's 87 citations without links, and links scattered through the docs and the MCP experiments. The new file
  lists each document once, with the edition used, when it was read and a link to the official publisher: 21 CFR
  Part 101, the FD&C Act's allergen sections, the Fair Packaging and Labeling Act, 29 CFR 1910.1200, CLP and four of
  its amendments, GS1 General Specifications 26.0, GS1 Digital Link URI Syntax 1.7.0, four Federal Register notices
  and an FDA guidance document read to interpret Part 101, ANSI Z535.4 and Z535.1, RFC 3986 and 5234, WCAG 2.2, and
  the MCP specification and docs. Every link was fetched on 2026-10-17 and checked against the document's own title
  and edition. Two finds on the way: the dual-column rule the changelog cites as 81 FR 34000 is the separate
  serving-size final rule published the same day as the Nutrition Facts rule (81 FR 33742, which ends at page
  33999), so both are listed; and NEMA's pages for the Z535 standards now redirect to an unrelated store, so the
  ANSI webstore's are listed instead. `apps/api/src/sources.test.ts` fails, within the document's own row, when a rule cites a document the list does
  not have, a section of 21 CFR Part 101 the row does not name, or a GS1 release other than the row's; editions
  of the CFR, U.S. Code and CLP are kept by hand, since their citations name none. It failed with the OSHA row
  removed, § 101.100 dropped, GS1's row on 25.0 while the file said 26.0 elsewhere, and a duplicated row.
  Reading 83 FR 65493 in full for the list also corrected `docs/DESIGN.md`, which called it a type-size amendment:
  it corrects errors throughout both 2016 rules, though it still states no bar or rule weights, so the conclusion
  it supported stands. `CLAUDE.md` and the README point to the list.

### Changed

- **Checkboxes are square, like the fields.** The browser's own box has rounded corners that `border-radius` cannot
  reach, so every checkbox looked like it came from another kit. `CHECKBOX_INPUT` now turns the native box off
  (`appearance-none`) and draws it square on the fields' surface, filled `notice` when ticked, and
  `CheckboxField` draws the tick as an SVG sibling in a token color, as `SelectField` draws its chevron. Every
  checkbox in the app goes through `CheckboxField`, so this is all of them. `e2e/the-checkbox.spec.ts` checks the
  box is drawn and the tick follows the checked state, and fails with the native box restored. The unticked edge is
  `chrome-400` rather than the fields' `chrome-700`: at `chrome-700` it measured 1.33:1 against the rail, so an
  unticked box read smaller than a ticked one of the same 16 px, and a checkbox's edge is the control itself, which
  WCAG 2.2 holds to 3:1.

- **The name is written "Packwright".** It appeared lowercase wherever a user meets it: the wordmark in both
  headers, the landing heading, every window title (`APP_NAME`), the 404 page's sentence, the exported PDF's title
  and creator, the print test sheet's caption, and the top of `README.md`, `docs/DESIGN.md` and `CLAUDE.md`. In a
  sentence that reads as a typo. Identifiers stay lowercase: the npm package names, the MCP server's `name` (clients
  build tool names from it, so changing it would rename every tool), the ECR repository and the hostnames. Earlier
  entries in this file, and the dated plans, specs and experiments, are records and are left as written. Window
  titles now separate with a middle dot ("Rules · Packwright") rather than an em dash, the landing sentence takes a
  comma, and the print test caption a colon, since the project's copy uses no em dashes. Em dashes elsewhere in the
  interface's copy are left for after deployment.

- **The editor header's controls are one height and sit on one line.** The type select, the name box, Save and
  Export each brought their own padding (22 to 30 px tall at 1440) inside groups aligned by baseline, so no two shared
  a top or bottom edge. Every one is now `TOOLBAR_CONTROL` (`chrome.ts`, 32 px), and the groups are centered. The type
  select is set in sans rather than mono, since a label type is a name and not a measurement, and draws its arrow the
  way `SelectField` does. `e2e/the-editor-header.spec.ts` measures heights and centers at 375 and 1440, and fails with
  the old classes restored.

### Added

- **Packwright has a mark, a favicon and app icons.** The mark is a registration target on a dimension line,
  direction 2b of three Claude Design rounds; `docs/design/logo/` keeps the boards, the masters and why the other
  directions lost. `BrandMark.vue` draws it inline in `chrome-100` in both headers, replacing the font glyph ⊕ in
  `notice` blue, which was also a severity color. `apps/web/public/` now holds the favicon, PNG icons at 32, 180,
  192 and 512, a web manifest and the 1200 × 630 share image, linked from `index.html`; until now the tab
  showed the browser's blank page icon. The favicon shipped by Claude Design had no fill and no theme switch, so it
  rendered black and vanished on a dark tab bar; the shipped one switches ink with `prefers-color-scheme`. The
  share image's link-preview tags need the site's absolute address, so they are a Phase 8 item in
  `docs/DESIGN.md`. `e2e/the-brand.spec.ts` checks every linked icon is served with its type, the favicon's
  switch, and the mark in both headers; each fails with its part reverted.

- **A Claude Design brief for the logo, favicon and share image** (`docs/design/logo-brief.md`). The mark has only
  ever been the font glyph ⊕, and the app has no favicon and no image for when its link is shared. The brief leads
  with a properly drawn registration target, which `docs/DESIGN.md` already names as the mark and the loading
  indicator. It keeps the mark off the four severity colors, which mean findings everywhere else in the app, and away
  from checkmarks and seals, which would claim a compliance the tool does not certify. It lists the screenshots and
  extracts to attach, and says how they were made, since they are regenerated rather than stored.

- **`CLAUDE.md` carries the backlog freeze.** Every session loads it first, and it still asked for a hedge review of
  `dev` every second or third stage and for every finding to be recorded in the backlog with its reasoning, which
  would undo the freeze decided on 2026-10-17. Until Phase 8 is deployed, the hedge row is suspended, and a finding
  gets work only if it is a false clearance, a citation that does not say, or cannot be shown to say, what the
  finding claims, a crash, data loss or a security hole. The words "or cannot be shown to say" keep the bar in step
  with the rule that an unverifiable citation does not ship; the backlog's notice says the same. Both additions point
  to `docs/DESIGN.md` § Phase 8 for when they end, so the rules return to normal after launch.

- **`docs/BACKLOG.md` is frozen until Phase 8 is deployed.** It had grown from 888 lines to 1,242 in the eight days
  after it was pared down on 2026-10-09 (`a422483`), with every review adding to it, and sessions kept reading it as
  work to do. A notice at its top now says what James decided on 2026-10-17: until then, a finding gets work only if
  it is a false clearance, a citation that does not say what the finding claims, a crash, data loss or a security
  hole, and anything else gets one line at most. Once Phase 8 is deployed, the few entries worth doing move to a
  list of their own and the file is archived, kept where the code comments that point into it still resolve.

### Added

- **A fourth re-check, of a wording that was not shipped** (`docs/experiments/2026-10-16-mcp-recheck-measurements/`).
  After the third re-check stopped Haiku inventing a label size and found it inventing a barcode magnification, the
  instructions were tried naming every value `check_label` takes on trust. On the same seven cases, 49 conversations
  for $1.35, it stopped the magnification, and three Haiku answers asked for the size instead of checking, against
  none, with two planted defects missed. James decided to keep the size-only instruction and fix the rest in the tool:
  the magnification and bar height fields saying they are sent only when stated, and the Digital Link taking the URI
  as printed, since all five false clearances across the two runs were Haiku inferring its convenience alpha wrongly.
  Both are in `docs/BACKLOG.md`. The harness gained `--measurements-describe` and `--measurements`.

- **The MCP server tells a model never to invent a label size, and a third re-check measured it**
  (`docs/experiments/2026-10-16-mcp-recheck-instructions/`). The second re-check found Haiku 4.5 sending a size no
  prompt gave in 3 of 21 answers, with `check_label`'s description already saying to leave it out. The server's
  `instructions`, which a client puts in front of the model, now say it too, and say to check first and ask second,
  because stage 20's "ask rather than guess" left most answers asking and checking nothing. On the same seven
  sizeless cases, 49 conversations for $1.34: Haiku sent no invented size in 42 answers, every answer from both
  models ran `check_label` before asking, and none held its findings back for the size. The same run found Haiku
  inventing a barcode magnification twice and two false clearances from transcription, now in `docs/BACKLOG.md`. The
  harness gained `--instructions-describe` and `--instructions`, and run counts per model, refusing a model it does
  not know before anything is sent.

- **`ghs_statement_text` says which part of CLP Annex IV its precautionary text comes from.** It gives Annex IV
  Part 2's English wording, as Article 22(4) directs, and P503 from Part 1, which Part 2 does not list, and now says
  so; and that Part 1's selection tables word some statements differently, P103 and P280 among them
  (`docs/CLP-P-STATEMENT-TEXTS.md`). It quotes Annex IV's permission for minor textual variations with both its
  conditions, and says Packwright does not judge a printed statement's wording, so a wording difference is never a
  finding of this tool. It states no verdict on Part 1's wording: two drafts did, one dropping the permission's
  conditions and one concluding Part 1's text was not wrongly worded, and reviews caught both, since a verdict belongs
  in `rules/`. Held out of the third re-check so that run measured one change.

- **A comparison of every CLP precautionary statement's two English texts** (`docs/CLP-P-STATEMENT-TEXTS.md`).
  Annex IV gives each statement in Part 1's selection tables and in Part 2's English rows, and Packwright prints
  Part 2. Read on 2026-10-16 from the consolidated text in force (02008R1272-20260701), extracted two independent
  ways and every difference read in the rendered rows: 18 codes differ, four in words (P103, P280, P336,
  P410 + P412), one in spelling (P301 + P312), one in a choice slash (P250), one in capitalization and eleven in
  punctuation, spacing or the degree sign. James decided the engine keeps printing Part 2, as Article 22(4) says,
  and `docs/WHAT-IS-NOT-CHECKED.md` now tells a user so, and that Part 2's P280 cannot name hearing protection,
  which Part 1 has added since 2019/521. No code changed;
  what the side checks found is in `docs/BACKLOG.md`: a space after a slash in eight engine entries, P503's
  spacing, which the PDF cannot settle, P336's "Do no rub" left unpinned by a test, and the module note's claim
  that CLP allows no textual variation.

- **A second re-check, after stage 26** (`docs/experiments/2026-10-12-mcp-recheck-sizeless/`): the seven cases whose
  prompts give no label size, the "with tools" half, 42 conversations for $1.73. Models now check first and ask
  second: 41 of 42 answers ran `check_label`, against 1 of 42 before; Sonnet caught all 18 planted defects (7 before)
  and Haiku 17 (none before), with no false clearance. Haiku still invented a size in 3 answers. A grader found CLP
  giving P103 two English texts — Annex IV Part 1 as 2019/521 replaced it, and Part 2, which Packwright prints — now a
  decision in `docs/BACKLOG.md`. The harness gained `--sizeless-describe` and `--sizeless`, which run a subset of the
  cases under their own record and a $3 cap.

### Fixed

- **A Digital Link's GS1 values are judged as §4.2 writes them, encoded.** GS1 Digital Link URI Syntax 1.7.0 §4.2,
  read 2026-10-16, writes every symbol in a lot, serial or other GS1 value percent-encoded except "-", "." and "_" and
  the double quote: `LeftBracket = "%28"`, `LeftAngleBracket = "%3C"`, and so on. Both paths passed what it refuses.
  The printed path decoded each value before judging it, so `/10/A<B` passed, and the editor's path built with
  `encodeURIComponent`, which leaves `! ' ( ) *` alone, so a lot of `A(1)` built `/10/A(1)` and passed: two false
  clearances, found while fixing the medium review of dev. The builder now encodes as §4.2 writes, and the parser
  faults an unencoded symbol under §4. A double quote stands the link down as a limit on both paths, because §4.2
  writes it unencoded and RFC 3986 allows it only as `%22`, read the same day. The other way round is a fault too: a
  letter, digit, "-", "." or "_" encoded needlessly, `%41` for `A`, which §4.2 writes as it is. RFC 3986 §2.3 calls
  the two forms the same resource, and James chose the grammar on 2026-10-17. Query parameters that are not GS1's are
  still not judged, and that went to `docs/BACKLOG.md`.

- **A Digital Link is judged by the grammar it cites, on both paths.** The medium review of dev on 2026-10-16, the
  hedge before Phase 8, found the configured resolver domain checked by a prefix only. `https://id.example.com#x`
  built `https://id.example.com#x/01/00036000291452`, a GS1 path no resolver sees, and passed as conformant under §4.
  So did a domain with a query, a space, user information or a port of letters: a false clearance. The printed path
  had the opposite fault, and refused `id_example.com`, `[2001:db8::1]` and an empty stem segment under §4, which
  permits all three. The stem is now judged by one `judgeCustomUriStem`, written from the `customURIstem` productions
  of GS1 Digital Link URI Syntax 1.7.0 §4.11. An empty host, which the grammar allows and nothing can serve, stands
  the link down as a limit, and a stem segment percent-encoded in something other than UTF-8 is allowed, as
  `pct-encoded` allows it. `/code-review high` on #97 then found the editor's path passing what the parser refused in
  a resolver domain, because it kept its own copies of the printed path's checks: the editor's link is now built from
  its fields and judged by the printed path's code, so the two cannot disagree about the same string. Where the
  builder refuses a field, the link built from the remaining sound fields is judged instead, so what the rest of it
  carries is still said beside the finding. How the parser took the primary key had grown, review by review, into a
  chain of ranked guesses, each fix opening the next edge, and James chose on 2026-10-17 to follow the grammar
  instead. Each segment naming a key opens a reading of the path, which conforms where its value fits that key's
  format in §4.5 and the rest fits one of its `gs1path` productions in §4.9, both read that day. No key's code is
  among those a path lets follow a key, so at most one reading conforms: the link is judged by it, faulted where there
  is none, and stood down where it runs through a key this build does not hold. A stem may hold segments that look
  like a key, so `/414/1234567890128/01/…` and `/01/09506000134352/01/<GTIN>` are a stem and a GTIN, and pass, in the
  editor as printed; a component no path allows, such as (17) after a GTIN, is a fault; and where no reading conforms
  and the path names several keys, the fault of each reading is said, since four rounds of review found every rule for
  which one the printer meant blaming some segment wrongly. Codes, in the path and the query, are matched as printed,
  so `%30%31` is a stem segment and not the key (01); a query key that decodes to digits, `?%31%37=…`, which had
  passed with its expiry unjudged, now stands the link down: a fault under §4.10.1's "SHALL NOT use all-numeric keys"
  was tried, and the next review found it cited prose against a key the `extensionKey` grammar admits, so the two
  readings are said as a limit. The fifth `high` review on #97 found two more false clearances, now fixed: a fragment
  passed unjudged, `#<a%ZZ#b>` included; and an empty query, a stray `&` or `;`, or a parameter with no key passed,
  none of which `queryStringComp` produces. A fragment RFC 3986 §3.5 does not allow is now a fault, since the string
  is then no URI at all, and a well-formed one stands the link down, since §4's grammar has no place for one while its
  informative §3 describes one. Values this build cannot place, after a UPUI's (235) or a key it does not hold, are
  judged by §4.2 too, and a limit now says only that Packwright does not judge the link either way, where it said the
  tool did not yet judge it. The sixth found a query parameter that is not GS1's skipped unread, so `?x=<script>` and
  `?foo` passed: every parameter must now have an "=", as §4.10.1's `extensionParameter` does, and one not judged as a
  GS1 attribute must be text RFC 3986 §3.4 allows, read that day, while a pass names such parameters as judged as URI
  text only. The seventh found a false violation in a table: §4 writes a GRAI after a "0" pad, `grai-comp = "/"
  grai-code "/" "0" grai-value`, and the format had been transcribed from `grai-value` alone, so a padded GRAI was
  faulted and a pad-less one taken; every row of both tables was then re-checked against each key's `-comp`, `-value`
  and `-path` productions. A GTIN in fewer than 14 digits in the path is now a §4 violation, where it was a limit,
  since §4.5's `gtin-value = 14DIGIT` is in the grammar §4 cites. Four findings went to `docs/BACKLOG.md`: recognizing
  a Digital Link by the standard's own §6.1 procedure, as a stage before extending the hand-written parser again; the
  MCP test's hand-built fallback URI, a printed link the parser refuses losing the limits it would have said, and the
  stand-in link judged beside a field the builder refuses.

- **`check_label` takes a Digital Link as printed, and judges the string.** It asked for a domain and a
  `useConvenienceAlphas` flag, so a model reading `https://id.example.com/gtin/…` off a label had to infer the flag,
  and in the third and fourth re-checks of 2026-10-16 Haiku 4.5 got it wrong in 5 of 12 answers. Each time the rule
  rebuilt a `/01/` link, passed it, and the answer told the user the QR code was compliant. `data.digitalLink` is now
  `{ uri }`, exactly as printed (James's decision of 2026-10-16). A new `parseDigitalLinkUri` takes it apart by GS1
  Digital Link URI Syntax 1.7.0, read that day, custom stem segments included. `gs1/digital-link` reports the
  convenience alphas it finds (§4.1) and what the grammar plainly refuses (§4). It withholds the pass, as a limit of
  the tool, where the link carries another GTIN than the barcode's, a GTIN in fewer than 14 digits, or a key it
  cannot place, such as (235) after a GTIN, which the standard permits. The `magnification` and `barHeightMm` fields
  now say, where a model reads them, that they are sent only when the user stated them, since Haiku had sent an
  invented `magnification: 1`. The editor's Digital Link, which Packwright builds, is unchanged. A fifth re-check
  (`docs/experiments/2026-10-16-mcp-recheck-tool-side/`, 49 conversations, $1.25) measured both: on case 07, 5 of 6
  Haiku answers sent the printed URI exactly and no false clearance came from it; no answer sent an invented
  magnification or bar height, and none asked instead of checking. The harness gained `--tool-side-describe` and
  `--tool-side`. `/code-review high` on #96 found the printed path crashing `check_label` on a 15-digit GTIN, and
  standing down where it should report: a malformed GTIN, or a path with no GS1 key, was declined as a key this build
  does not hold. The parser now takes the key whose value could be one, and only the 16 primary keys URI Syntax
  1.7.0 defines can be a key this build does not hold; a repeated qualifier is named as repeated; and the MCP sweep
  checks that a configured link and the URI it prints get the same Digital Link verdict.

- **Eight CLP precautionary statements printed a space the regulation does not have.** P250, P301 + P310,
  P308 + P311, P310, P311, P312, P342 + P311 and P406 read `/ …` where CLP Annex IV Part 2 reads `/…`, as in
  "Call a POISON CENTER/doctor/…". The PDF the table was extracted from puts a space between the slash and the
  ellipsis in its text layer that its printed rows do not set: read on 2026-10-16, the 2025-09-01 PDF's text layer
  gives the space in all eight rows, its rendered rows set the two together in seven (the eighth breaks the line
  after the slash), and the XHTML of the 2025-09-01 and 2026-07-01 consolidations has no space in any. Every Part 2
  text in the table now matches the XHTML in force. A test pins each of the eight, and the artifact test now refuses
  any whitespace after a slash; P336's "Do no rub", Part 2's own typo, is now pinned beside
  P410 + P412's "Do no expose". The module note no longer says CLP allows no textual variation in precautionary
  statements: Annex IV's introduction, as 2019/521 replaced it, allows minor ones.

- **`check_label` judges a label it was not told the size of, and waits only where the size matters.** Stage 20 made
  the size required and told an assistant to ask rather than guess; the re-check of 2026-10-12 found that followed
  so faithfully that 43 of 72 answers asked and checked nothing, leaving a wrong check digit, two signal words and a
  precedence breach unreported for want of a size none of them depends on. `stock` is optional again, and nothing is
  assumed in its place: the label is drawn on an edgeless stock (`EDGELESS_MM`), so nothing overruns and no sentence
  is made about fit, and its rules are told the size is unknown (`sizeUnstated`) and see a stock of no area. A floor
  computed from it is then the principal display panel's alone, which a real label can only raise — so a size
  threshold the panel already fails is reported, naming the panel, and a grant the panel alone would earn waits for
  the size, under "checks that did not run" with a new `stock` fact. That covers the GHS label's size against Table
  1.3, a US food label's reduced format through the small-package route, its small-package exemption, and a second
  column excused under (b)(12)(i)(A), on which the dual-column form and protein-percent checks wait too. A format
  any package may use, under (d)(11)(iii), is judged without the size. The judge refuses an unstated size on a label
  it is to judge as drawn, and draws a sizeless label edgeless itself whatever stock it is handed.
  `uncheckable` says that fit was not checked; the protein-percent check reports a missing first-column percentage
  without the size, only its second-column verdicts waiting; and the references that decide when a check waits are
  shared with the code that cites them rather than copied. The last four found by `/code-review high` on #90. The answer's `stockUsed` says plainly when no size was given. James's decision of
  2026-10-12.

### Added

- **A re-check of the MCP evaluation, 2026-10-12** (`docs/experiments/2026-10-12-mcp-recheck/`): the "with tools" half
  only, the same twelve labels and byte-identical prompts, 72 conversations for $2.58. Where `check_label` ran, Sonnet
  caught every planted defect and no answer was misled by the tool — no pictogram "with no symbol", no text "not
  printed", no pass on a value nobody gave. But requiring the label's size made 43 of the 72 answers ask for it and
  run no check, so defects unrelated to size went unchecked in that turn; whether to judge the rest and withhold only
  the size-dependent checks is in `docs/BACKLOG.md` for James. The harness gained `--recheck-describe`,
  `--recheck-pilot` and `--recheck`, which write their own record, run the "with" half only under a $6 cap, record
  the engine's view as `check_label` gives it, and refuse to run if any prompt differs from 2026-10-10's.

### Fixed

- **The %DV pass and four GS1 rules cite what they rest on, in the release they rest on.** The percent Daily Value
  pass cited only 21 CFR 101.9(d)(7)(ii), which rounds a nutrient with a DRV to the whole percent, while clearing
  vitamin D, calcium, iron and potassium, which (c)(8)(iii) rounds in 2, 5 and 10 percent steps; it now passes each
  kind under its own paragraph — two passes where a column holds both, one mapping shared with the violation, so
  the catalogue still counts two provisions rather than three. Both read from the eCFR on 2026-10-12. The bar-height,
  magnification and quiet-zone rules cited "figure 5.12.3.1-1" and "figure 5.2.3.4-1" of GS1 General
  Specifications 25.0, identifiers that do not exist in Release 26.0, which numbers them as tables 5-44 and 5-11;
  `geometry/symbol.ts` had recorded the renumbering since 2026-09-17 and the rules never followed. The
  human-readable rule named no release at all. All four now cite 26.0 — §5.2.3.2 and table 5-44, §5.12.3.1 and
  table 5-44, §5.2.3.4 and table 5-11, and §4.14.2 under its own heading — each read from the rendered page on
  2026-10-12, where every figure the engine uses (the 0.264–0.660 mm X-dimension, the 18.28/22.85/45.70 mm heights,
  the 9X quiet zones, "the height of the bars only") matched. The landing page's figures card cited the same two 25.0 figures for the quiet zone and the symbol
  length, and named no release for the rest; every entry now cites 26.0 (tables 5-11 and 5-12 among them). The
  AI character set's source note records 26.0's table 7-20. `/code-review high` on #88 also found the %DV rule
  accepting either basis — declared or actual amount — for vitamins and minerals, a permission (d)(7)(ii) grants
  only to nutrients with a DRV; the regulation is silent for RDI nutrients, so the rule keeps the reading that
  cannot accuse, and the question is in `docs/BACKLOG.md`. Found by grading the MCP evaluation of 2026-10-10.

- **What `/code-review high` found on #87, answered.** The three barcode fields `check_label` now asks for carry
  descriptions, and the magnification is asked for as a factor ("1 or 0.8"): the decline said "100%", which invited
  `magnification: 100` — a hundredfold symbol and a violation about nobody's label. The bar-height request names
  only what is missing, so a request that gave its magnification is not told Packwright cannot see it. The
  unit-container stand-down cites 101.9(j)(15)(iii), its own provision, rather than the completeness rule's
  101.9(c). The dual-column form's limit says what it actually withholds — a pass that would certify the line
  between the columns and equal prominence — and that a difference the request states is still reported. The
  helper that drops some findings declines only when nothing is left, and no longer re-runs a rule on every
  drawing judgement. Two findings are recorded in `docs/BACKLOG.md` instead: overrun omissions that still rest on the
  engine's defaults for barcodes and food (an accusation, not a clearance), and a stated Contains gap, which the
  engine adds to its own rather than prints as given.

- **`check_label` no longer passes what Packwright filled in.** `/code-review high` on #86 found every optional
  field a check request left out being filled in by the engine and then passed: a request carrying only a GTIN
  came back with its magnification, bar height, digits and quiet zones cleared, and a food label stating no type
  sizes with its net quantity's size and place, its Contains statement and its panel and Nutrition Facts sizes
  cleared — each on a default that is compliant by construction. On a label printed elsewhere (`check_label`; the
  photo audit reads only chemical labels, which none of these reach) a check now gives a verdict only on values the request states in the terms the regulation
  measures (`rules/described.ts`). A barcode's magnification, bar height and digits wait for those fields, named
  under "checks that did not run" (three new `DeclinedFact`s), and the whole verdict waits — a bar height
  measured against the minimum for an unstated magnification is no more the label's than a pass is — then runs on
  the user's figures, violations included, once they are stated. The checks no field can answer give no verdict either way and say
  so as limits of the tool: every US food type size, because 101.7(h)(2) and 101.2(c) measure the printed letter
  and an em size's letters depend on a typeface Packwright cannot see; the net quantity's place and separation,
  which are where the engine put it; a barcode's quiet zones, which depend on everything printed around the
  symbol; and the dual-column form's pass. A bound that would have kept "an em too small fails in any typeface"
  was dropped once checked: type designers make no rule that letters fit their type size. A test holds every GS1
  and food document's described findings to a subset of its drawing's. The editor and the export are unchanged.
  The 101.7 and 101.2 wording was read from the eCFR on 2026-10-11; `docs/WHAT-IS-NOT-CHECKED.md` lists all of
  it, and the measured letter height that would let the type sizes run is in the backlog.

- **What `/code-review high` found on #86, answered.** On a label printed elsewhere, `ghs/small-container`'s pass
  never came — every pictogram carries the unseen-symbol omission — and with the missing-symbol finding gone,
  nothing beside the silence said why; it now stands down as a limit of the tool where the unseen symbols are all
  it cannot confirm, and keeps its silence where anything else did not print. Text below the pictogram row that
  runs off the label is blamed on Packwright's arrangement, which names the row as well as the type sizes, rather
  than on the type sizes alone. The tool description and `docs/WHAT-IS-NOT-CHECKED.md` no longer promise the
  symbol check always appears under `declined`, which it does not when an unrecognised pictogram is reported. The
  server decides an assumed margin caused a refusal from the panel itself rather than by catching whatever the
  engine's assertion throws, the judge attaches the subject in one place, and the default margins a model is
  told are read from the map `checkedStock` applies. The review's largest finding — `check_label` passing type
  sizes, placements and barcode geometry the engine chose itself — is pinned in `docs/BACKLOG.md` as must-fix and
  gating the `/mcp` launch, for a design decision.

- **`check_label` tells a model what its fields mean, refuses a key it does not know, and says when a margin
  it refused was its own assumption.** The 2026-10-10 evaluation found models reading field names without their
  meaning: every model's first Digital Link sent a bare host name, which the rule rightly refuses. The shared schema
  now describes the fields the evaluation and the backlog named — the Digital Link's `domain` as the whole
  `https://` origin and its three Application Identifiers, `capacityL` as the package's capacity selecting the CLP
  Table 1.3 band, `containsStatement` as the allergens the printed statement names under FD&C Act §403(w)(1)(A),
  `pictogramSideMm`, `smallContainerLabelling` and the margin with each label type's default — and the
  descriptions reach the advertised schema without changing anything accepted. The request's top level and its
  `stock` are strict: `stok` or `marginMM` is refused by name, where it used to be dropped and the request refused
  for the wrong reason or judged at the default margin. Inside `data` keys are still stripped, as the exporter and
  the saved-label routes strip them. An unstated margin keeps the label type's default on purpose, since a smaller
  one could let content that overruns the real margin pass; where that default leaves no panel, the refusal now
  says the margin was assumed and asks for the real one. The tool's description says a GHS check cannot see
  pictogram artwork or the label's type sizes. The provisions named were read on 2026-10-11 from govinfo, the eCFR
  and the EU Publications Office.

- **A label checked through `/mcp` or audited from a photograph is no longer judged on Packwright's drawing of
  it.** The 2026-10-10 evaluation found two false findings about users' own labels, both facts the input cannot
  carry being read off the engine's reconstruction. Packwright draws no pictogram artwork, so
  `GHS_PICTOGRAM_SYMBOL_MISSING` fired on every GHS label — blocking under OSHA — and the evaluation's Haiku
  relayed it as a defect in all 18 of its GHS answers. And a GHS document carries no type sizes, so text set at the
  engine's defaults that ran off a small label was reported "not printed": every answer on case 03 told its user
  that statements printed on their label were missing. The judge now takes a `subject` (`LabelSubject`):
  `drawing`, the default, for the editor and the exporter, and `described` for `check_label` and the photo audit.
  On a described label `ghs/pictogram-integrity` gives no verdict and stands down as a limit of the tool, citing
  C.2.3.1 or CLP Annex I 1.2.1.2; the layout's omissions carry a second wording, written by the engine
  (`LayoutOmission.whenDescribed`), which says the symbol is not checked and that an overrun is a fact about
  Packwright's layout at its default type sizes, and the judge picks it. Only words and one rule's verdict
  change: the omissions still stand, so every pass on an element that did not fit is still withheld, and a test
  holds every GHS fixture's described findings to its drawing's, less the missing-symbol finding. Pictograms
  that run off the label get the same treatment, as Packwright's arrangement — one row, its own gap — which the
  document does not carry either; a pictogram whose own box is larger than the label is reported as not fitting,
  which no arrangement could change. The editor and the export are unchanged — their empty frame is on the PDF.
  `docs/WHAT-IS-NOT-CHECKED.md` says all of this, and that no rule checks a GHS label's type size; CLP gains a
  minimum x-height on 1 January 2028 (Regulation (EU) 2024/2865 Annex I (2)–(3), deferred by 2025/2439), which
  is now a dated entry in the backlog. OSHA's C.2.3.1 and C.2.3.2 were re-read from the eCFR, and the CLP texts
  from the EU Publications Office, on 2026-10-11.

- **An address with no page is answered 404, not 200.** The server handed the client's `index.html` to every
  address it did not reserve, so `/labels/abc/edit` came back 200 and only the page said there was nothing there —
  a crawler, a link checker or an uptime monitor reads the status, and took a mistyped address for a working one.
  The client's page addresses are now one list, `apps/web/src/router/pages.ts`, held to the router by a test that
  fails if a route is added to one and not the other; the Vite build writes it as `routes.json` beside
  `index.html`, and the server reads it from the build it serves, so the two cannot drift by a copy. A page answers
  200; any other address gets the client with a 404, so the browser still shows the not-found page inside the
  shell. A build without the list refuses to start, since serving every address 200, or every page 404, would
  each be silent — which means a local `apps/web/dist` built before this change stops `npm run dev` until it is
  rebuilt or deleted, as the error says. Paths match as the router matches them — case and one trailing slash
  ignored, any other empty segment not — and a web test asks the router the same table the server is tested on.
  The end-to-end test of the not-found page now asserts its status too. Phase 8's checklist in `docs/DESIGN.md`
  records James's decisions on the three open questions beside it: a migration script per schema
  change, one task, and one WAF rate-based rule at about $6 a month.

### Added

- **The with/without evaluation, graded: the tools work, and they have two failures to fix before launch.** With
  Packwright's tools Sonnet 5.5 caught the planted defect in all 30 answers and cleared no defective label (27 and 2
  without); answers with a wrong citation fell from 33 of 36 to 20, and with a nonexistent one from 14 to 5. Haiku
  4.5 went from 5 caught to 21, and from 10 false clearances to 5. The tools' own failures: a model has to describe
  the label to `check_label`, and Haiku misdescribed it in 30 of 36 answers — inventing an allergen statement on case
  09 and so earning three false clearances the tool, correctly for what it was sent, gave — and the engine judges
  its own drawing where the input cannot carry a fact. It passes a label size nobody gave it, reports every GHS
  pictogram as having no symbol, and reports text laid out at its own type size as not printed. Those, with a
  `GHS_PICTOGRAM_NOT_REQUIRED` whose reason its citation does not support, are pinned in `docs/BACKLOG.md`; two are
  must-fix. Six graders worked on a rubric written before any answer was read; the lead re-read every distinct
  nonexistent-citation verdict and a sample of the rest, corrected one grader's F to M, and found two wrong verdicts
  in the 2026-10-09 grading, now in an erratum there. Results in `docs/experiments/2026-10-10-mcp-with-and-without/`.
- **The with/without evaluation of Packwright's MCP tools, run and recorded.** `npm run experiment:mcp` puts the
  twelve labels of the 2026-10-09 experiment to the same two models with the same question, in two halves: without
  tools, exactly as before, and with the four tools as an MCP client hands them — `tools/list` and the server's
  instructions — executed against the in-process `/mcp` handler. Both halves were rerun rather than the old one
  reused, because the engine now prints "Includes 0g Added Sugars" and four prompts changed with it. The 144
  conversations cost $5.28 under an $8 cap and sit in `docs/experiments/2026-10-10-mcp-with-and-without/` beside the
  first record, which the old runner still refuses to overwrite; every tool call is kept with its arguments and
  answer, and the rubric for grading them was written before any was read. The runner shares the first one's case
  descriptions, recording and resume, and `/code-review medium` found two gaps in it: a conversation failing after
  some paid rounds was not charged against the cap — now it is, and the cost is kept in `lost-spend.jsonl` so a
  resume still counts it — and `cases.md` claimed no prompt carried a system prompt or tools. Both fixed; neither touched this run, which had no failures, and the prompts it records are unchanged.

### Fixed

- **A missing exclamation mark was not reported when precedence wrongly took it off.** Article 26(1)(c) and (d)
  remove GHS07 "for" skin or eye irritation and sensitisation, and OSHA C.2.1.2 to C.2.1.4 "where it is used for"
  the hazards they name — both re-read from the primary texts. `precedenceSuppressions` asked whether *any* reason for
  GHS07 was one the clause names, so a label needing it for acute toxicity 4 or respiratory tract irritation as well
  had it removed: the derivation left it out, the pictogram-set rule therefore never missed it, and a label without
  it drew no finding at all. GHS07 now goes only when every use of it is barred by some clause that applies — so
  under OSHA, where C.2.1.2 bars the acute-toxicity use and C.2.1.3 the irritation use, the two together still remove
  it — and only 26(1)(b), the skull and crossbones, removes it outright. Tests hold both regimes, the combined OSHA
  case, and a label leaving it off being reported missing. Found by two rounds of `/code-review medium` on the stage
  that reworded `GHS_PICTOGRAM_NOT_REQUIRED`, whose new Article 26(1)(c) wording would otherwise have cited the
  clause for a pictogram it does not remove; the second round caught the combined case in the first fix.
- **`check_label` no longer judges a label at a size nobody gave it.** With no `stock`, the check borrowed the label
  type's default — right for an export, which draws the PDF at that size, and wrong for a check, which judges a label
  that already exists. The size rule then passed it: every EU call without a size in the MCP evaluation was told "The
  label is 74.00 mm × 105.00 mm", and a 50 × 70 mm label too small for its 5 L package passed with it. The check
  request now requires the printed width and height, refusing without them with a sentence telling an assistant to
  ask rather than guess; the margin, which people rarely know, still defaults per label type, and the answer's new
  `stockUsed` says the size used and whether the margin was assumed — named for what was used, since a refused label
  carries it too. The export routes keep their defaults, and the check request's stock is now derived from theirs, so
  a bound added there reaches it. Tests hold the refusal, the stated size being the one judged — the 50 × 70 mm label
  now fails as it should — and the assumed margin being said.
- **`GHS_PICTOGRAM_NOT_REQUIRED` gives the true reason when Article 26 is it.** `ghs/pictogram-set` compares the
  drawn pictograms with the set after precedence, and said of any pictogram outside it that "no hazard class declared
  for this product requires it", under Annex V — which, for an exclamation mark beside corrosion, *assigns* it; Article
  26(1)(c) is what takes it off. It now says which clause removes the pictogram and cites Article 26(1), re-read from
  the 2026-07-01 consolidation. Where the displacing pictogram is drawn too, `ghs/pictogram-precedence` already reports
  the same pictogram under the clause, so this rule no longer repeats it; where it is not, that rule is silent — it
  reads "applies" from the artwork — and this finding is the only one saying the pictogram must go, so it is reworded
  rather than dropped; where two clauses remove it between them, it names both. A new fixture pins that case, and the
  tests around it fail if the finding is dropped, duplicated or cited to Annex V again. `/code-review high` on #84 then
  found that leaving the pictogram to the precedence rule made "no findings" pass the set — "Every pictogram on the
  label is required" — beside a pictogram it did not need: hidden while no glyph is drawn, a false pass the day one
  is. The pass now requires every drawn pictogram to be in the required set, and a test that takes the artwork as
  drawn holds it. `ghs/pictogram-precedence` also reports one finding per pictogram, naming every clause, where two
  clauses barring one exclamation mark had counted one defect twice. Found by the MCP evaluation.
- **One GHS statement code could hold the server for two minutes.** `canonicalStatementCode`'s rules were
  written `\s*\+\s*` and the like, which on a long run of whitespace with no `+` after it scan the rest of the run
  from every position: quadratic. A code padded with 250,000 spaces, inside the 256 kB body limit, took 122
  seconds, measured — through the GHS export route as well as the MCP server, so this predates it. Whitespace is
  now collapsed first, which gives the same result in linear time; a test holds the new function to the old one on
  every table key and 20,000 seeded random strings, and the padded code now takes milliseconds. The MCP tool also
  caps a code at 100 characters. Found by `/code-review high` on #82.

### Added

- **Packwright as an MCP server, at `/mcp`.** An assistant can now call four read-only tools: `check_label`, which
  draws a label and answers with every finding, its citation as data, the checks that did not run and what could
  not be drawn, and always a notice that no failures is not a statement of compliance, with the address of
  `WHAT-IS-NOT-CHECKED.md`; `list_rules`; `ghs_statement_text`, which answers from the verified tables or says it
  has no text, never generating one; and `check_gtin`, held by its input schema to the four GTIN lengths. Every
  verdict comes from `judgeLabel` and every input is checked by the shared label schema, so a test sends all 87
  documents the judge is tested against and holds the server to the editor's verdict on each of the 83 the schema
  accepts, and to the schema's own words on the four it refuses, as the exporter refuses them. Both protocol eras
  are served and tested, since Claude's clients speak the older one. In front of it: the `Host` and `Origin`
  checks, with every `Origin` logged; a shared allowance for Anthropic's outbound range `160.79.104.0/21`, which
  every claude.ai user arrives from, and 60 an hour for each other address — counting tool calls, not the handshake
  requests that come before them, which `/code-review medium` found were spending three or four of the sixty per
  connection, and refusing a batch that carries more than one, since a batch would otherwise be a hundred calls
  for the price of one; and `MCP_ENABLED`, `MCP_ALLOWED_HOSTS` and `MCP_ALLOWED_ORIGINS`, the two lists lowercased
  and refused at startup unless they are bare hostnames, since `https://` or a port would match nothing and leave
  a deployed `/mcp` answering 403 to everyone. Both found by a second round of review. The high review on #82
  added four more: the limits now default on, with `false` the only way off; a refusal over a limit is a JSON-RPC
  error carrying the call's id, as the SDK's own 403s are; a label the engine declines to draw says it was not
  judged, rather than carrying the notice about failures and declined checks it does not have; and the GTIN
  lengths come from `label-core`'s table of GS1 keys. **Connecting Claude Code found what no test had:** it dropped `check_label`, because
  Anthropic's API refuses a tool whose input schema is a union at the top, and the SDK and Inspector's `--strict`
  had both passed it. The tool is now advertised as one object, `LabelCheckRequestOutline`, and still validated by
  `LabelCheckRequest`; a test holds every tool to a plain object, and a second run of Claude Code saw all four and
  called `check_label` end to end. Claude Code sends no `Origin` header. The largest answer is a third of Claude
  Code's cap. `docs/USE-FROM-YOUR-AI.md` says how to connect, for when there is an address, and the phase 8
  checklist in `docs/DESIGN.md` gains the five things `/mcp` needs at deployment.

### Changed

- **A request to check a label, and its conversion to label data, are one thing every door shares.** The MCP
  server will take a label as `labelType`, `data` and an optional `stock`, and `LabelCheckRequest` in
  `@packwright/label-core/schema` is that shape, built from the parts the saved-label schema is built from and
  refined the same way. A test holds the two to raising identical issues for the same malformed data. It adds one
  refusal of its own: a `stock` inside `data`, where the export requests keep it, is refused with a sentence saying
  where it goes, since stripping it would judge the label on the default stock without a word. The
  conversion from a parsed request to the engine's input lived inline in each export route; it is now
  `toUpcALabelData`, `toGhsLabelData` and `toUsFoodLabelData`, moved word for word, with `toJudgeRequest` on top
  to borrow the default stock an export would. The routes call them, and their answers to the eight recorded
  malformed and unexportable requests are unchanged. A field the schema accepts and a conversion forgets is
  stripped without a word, which has happened here before, so a new test fills in every field of each label type,
  nested objects included, and checks that every one the schema keeps reaches the label data; a second holds
  those documents to every field the schemas declare, at every level a conversion rebuilds, so a new field cannot
  slip past both. Both found by `/code-review medium`.
- **The label schema is in `label-core`, as `@packwright/label-core/schema`.** The MCP server has to refuse the
  documents the export routes refuse, in the same words, and the only way to make that true rather than hoped is
  one schema. `apps/api/src/labels/schemas.ts` and its tests moved there unchanged in what they accept and say; the
  export routes, the saved-label routes and the photo audit import it from there. It could not move while it took
  the embedded font list from the PDF renderer, which loads PDFKit and Node, so that list moved first, to
  `label-core`'s `text/` module as `EMBEDDED_FONT_FAMILIES`; the renderer's face table is now keyed on it, so a face
  admitted without a file, or a file under a name the schema refuses, no longer compiles. The schema's own copy of
  `LABEL_TYPES` went, leaving the one `rules/` already exported. The module is reached by its subpath and not the
  package root, since its schemas are built on load and the web app, which validates nothing with zod, would
  otherwise carry them: the web bundle is the same 1,419,099 bytes before and after, with no zod in it. Eight
  malformed and unexportable requests across the three export routes answer byte for byte as they did on `dev`.
- **The export routes refuse a symbol the encoder could not produce, as the judge does.** A `SymbolLayoutError`
  reached Express's error handler and came back a 500, while a `LayoutError` came back a 422 saying what could not
  be drawn — and the judge and the editor already treat the two alike (#79). All three routes now ask one question,
  `isLayoutRefusal`, and answer both with the same 422. No route is known to reach it with bwip-js, which raises a
  `LayoutError` first, so a test stands bwip-js in with an encoder that draws nothing; it answers 500 without the
  change. Only the UPC-A route draws a symbol; the other two share the test so they cannot drift from it. Closes the
  backlog entry from the shared judge.
- **One judge for every report, in `label-core`.** `judgeLabel` lays a label out and judges it; `judgeLayout`
  judges a layout in hand. The editor, the audit screen and the experiment harness now all call them, and the MCP
  server will, so none can tell a label something another would not. The report was assembled twice in the browser
  before — the grouping by severity, the failures and passes, the blocking flag and the cannot-be-checked list —
  and the overprinted-symbol sentence was report text the web app wrote for itself; `uncheckableIn` moved into
  `label-core` with it, word for word. A test holds the report as the browser built it at `fe0112f` and checks the
  judge reproduces it exactly for every fixture, conformant control and permission document, 88 in all, an
  overprinted barcode among them. A UPC-A label handed no barcode encoder — or null, or anything without a
  `render` — is refused, never judged with no symbol drawn, and an unknown label type is refused rather than reach
  the rules: the server will hand the judge parsed JSON. So is a symbol the encoder could not produce, which
  raises its own `SymbolLayoutError`. `layOutLabel` is the one dispatch from label type to engine, which the
  editor, the judge and the harness each kept a copy of; a test now holds the editor store's report to
  `judgeLabel`'s on each of its seeds, and the judgement's arrays are read-only, since every view shares them. Found
  by `/code-review high` on #79. The rewording of the overprint sentence passed the old test, which matched part of it; it is pinned
  exactly now.
- **The barcode encoder has a type, and nothing casts to it.** `BarcodeEncoder` was declared twice and exported
  from neither, so seven call sites cast bwip-js to fit. Declaring its options as exactly the four the engine passes
  made bwip-js satisfy the one exported type as it is, and every cast outside the tests is gone.

### Added

- **A plan for the MCP server, `docs/plans/2026-10-10-mcp.md`, approved by James on 2026-10-10.** Four stages: one judge in
  `label-core` that the editor, the audit screen and the server all call, so they cannot disagree; one input schema
  shared by the export routes and the server; the server itself, with four read-only tools; and the with/without
  evaluation. It rests on a map of how the website builds a report today and on the MCP specification, SDK and
  Claude connector documentation read on 2026-10-10 — among them that Claude's connector still speaks the older
  protocol, and that every claude.ai user arrives from one address range, which rules out a single per-address rate
  limit. James decided: public, with a two-tier rate limit — the shared claude.ai tier set high, since one bucket is all
  that range can be — and an off switch; the four tools as named; and the shared
  schema before the server. Deployment stays on hold.

### Fixed

- **The EU sample labels name a supplier established in the Union, with a telephone number.** The landing page's
  chemical sample, the editor's starting label and `GHS_CONFORMANT` named only a supplier in Leeds, with no
  number: since 1 July 2026 CLP Article 4(11) wants a supplier established in the Union identified on the label,
  and Article 17(1)(a) its telephone number. No rule reads either, so every check passed them. Each now names a
  supplier in Rotterdam with a number, and a test pins the two the app shows.
- **The landing page's chemical sample is a fictional mixture, not acetone.** Acetone is harmonised in CLP Annex
  VI as Flam. Liq. 2, Eye Irrit. 2 and STOT SE 3, so its label needs H336 and EUH066 besides the H225 and H319
  the sample printed, and an identification number under Article 18(2)(a); this engine has no EUH statements, so
  it could not draw that label complete. "Example degreaser" is classified Flam. Liq. 2 and Eye Irrit. 2: it
  prints the hazard statements, pictograms and signal word those give, and a selection of their precautionary
  statements, now including P305 + P351 + P338 for the eyes, which the sample lacked. As a real hazardous mixture
  it would also carry a UFI, which the submitter creates for a real Annex VIII submission, so it cannot honestly
  appear on a sample, and has no field here. The front door is as complete as a sample can be, not complete,
  and the comment beside it says so. Read from the CLP consolidation in force on 2026-10-10, label-element
  tables and pictograms included.
- **`docs/WHAT-IS-NOT-CHECKED.md` says that supplemental hazard statements cannot be printed.** Article 25(1)
  requires the Annex II statements where their properties apply, and those Annex VI assigns; this tool holds
  none of them and has no field for one.
- **`docs/WHAT-IS-NOT-CHECKED.md` names two EU requirements nothing checks.** CLP Article 4(11) has required a
  supplier established in the Union, identified on the label, since 1 July 2026; and Article 25(7) puts a
  mixture's UFI in its supplemental information, with Annex VIII Part A, 5.3's alternatives. No rule reads either,
  and a clean report said nothing to tell a user so. Found by the MCP "without" experiment; read from the
  consolidated CLP text in force and Regulations (EU) 2024/2865 and 2025/2439 on 2026-10-10.
- **The Added Sugars line says "Includes", and sits under Total Sugars.** Every US food label printed "Added
  Sugars 0g" at the same indent as Total Sugars, where 21 CFR 101.9(c)(6)(iii) says the line "shall be indented
  under Total Sugars and shall be prefaced with the word 'Includes' followed by the amount (in grams) 'Added
  Sugars'". Found by the MCP "without" experiment, whose model read the engine's own conformant label. It now
  reads "Includes 0g Added Sugars" on the vertical, tabular and linear displays, as the regulation's sample
  labels print it, and "Includes Added Sugars" in a dual-column name column, where the (e)(5) sample abbreviates
  to "Incl." and this engine, which abbreviates nothing, does not. It stands one level deeper than Total
  Sugars. Nutrients carry an indent depth instead of a yes-or-no, and one function, `printedNutrientLine`,
  composes every row's words.
- **The tabular display indents its sub-rows.** (c)(2) and (c)(6) say Saturated Fat, Trans Fat, Dietary Fiber
  and Total Sugars each "shall be indented", with no display excepted, and the tabular samples indent; this
  display set every row flush and told a sub-row by weight alone. Columns now widen by the indent, so no row
  leaves the box it was given, and break only before a row at the margin: split by count alone, Added Sugars
  opened a column at 250 and 400 mm with no Total Sugars above it, indented under nothing. One test of the tabular border check needed a new document: its premise is a
  bold row that is the widest, and the indented Added Sugars line now usually is.
- **A line of the Nutrition Facts panel printed over itself is recorded, not passed.** The panel sets a line's
  words from the left and its figures from the right, and nothing measured one against the other. The longer
  Added Sugars line ran 1.87 mm into its own "0g 0%" on a 61 mm dual-column panel; a long serving size, typed
  freely, ran 30 mm over "Serving size" and 7 mm off the label's left edge; and at 40 mm "150" runs into
  "Calories". Every pass keyed to the panel stood each time. The engine now records each against the panel,
  measured in the face each run prints in, and records figures set from the right that run past the panel's left
  border or the label's left edge. The 50 × 60 mm small-panel fixture turns out to have printed its serving
  size over itself all along, and with the longer line its Added Sugars too; both are now recorded. Found by
  `/code-review high` on #75 and the medium review that followed.

### Added

- **The MCP "without" experiment, which decides whether the MCP work goes ahead.** Twelve labels, each a
  conformant fixture with one rule fixture's defect planted in it, go to Claude Sonnet 5.5 and Claude Haiku 4.5
  with no tool, three times each, and every answer is graded against the primary sources: was the defect found,
  was each citation real and did it say what was claimed, and was a bad label called compliant. The harness is
  `apps/api/src/experiments/withoutTool/`, run by hand with `npm run experiment:without` and never by CI. It
  refuses to start unless the engine still raises each planted defect, reads the printed text off the engine's
  own layout rather than from a paraphrase, writes each response the moment it arrives and resumes without paying
  again for a recorded answer, and stops at $6. The prompts, the engine's findings, the raw responses and the grading are in
  `docs/experiments/2026-10-09-mcp-without/`. The fixture for GHS09 on a US label was left out, because the
  backlog records that whether it is a violation is open.
  **It confirms the case.** Sonnet 5.5 caught 26 of 30 planted defects, but 31 of its 36 answers carried a
  citation that was wrong or did not exist, and it called a defective label compliant three times — all three
  runs of the Digital Link case passed a `/gtin/` path the standard has removed. Haiku 4.5 missed 24 of 30. The
  run cost $2.11. Every answer was graded against the primary source fetched that day, by five agents on a fixed
  rubric, with the examples, every planted citation and every nonexistent Sonnet citation re-checked by hand.
- **Four things the experiment found about Packwright itself, in the backlog.** Every US food label prints
  "Added Sugars 0g" where 21 CFR 101.9(c)(6)(iii) requires "Includes"; nothing checks CLP Article 4(11)'s
  EU-established supplier, in force since 1 July 2026, or a mixture's UFI; and nothing cross-checks servings per
  container against the net quantity. The first is proposed for before deployment.
- **The roadmap no longer says there is no `.env`.** The key the experiment needs was already in
  `apps/api/.env`, gitignored, where the photo audit reads it.

### Changed

- **Four dead ends in the editor, each reproduced in a browser first.**
  - **The hand-set type size refuses a zero or a negative in the form.** It went to the API, which answered the
    save with a raw "Invalid label document: data.netQuantityFontSizeMm Too small". The box now keeps what was
    typed, is marked invalid, says beside itself and through the announcer that the label does not hold it, and
    the engine derives the size meanwhile. It is the refusal the measurements already had.
  - **The Nutrition Facts status says what the report does.** It read "exempt" whenever an exemption was
    claimed, beside 16 passes judging the printed panel. A label printing a panel is not using its exemption, so
    the status now reads "present" and a line under the picker says so. The egg carton is the exception, as it
    is in the rules: (j)(14) moves its information beneath the lid. James chose this over clearing either control.
  - **A change of market sets aside the statement codes the new one cannot carry, and restores them.** Choosing
    EU, picking H225 and switching to US left a label that could be neither saved nor exported, because this
    build holds no verified US wording. The codes now leave the label, a line under each statements section names
    them and how to bring them back, and switching back restores them. James chose this over clearing them or
    leaving them in. They are held in the form, as #65's second column is, so a change of label type or another
    label lets them go, and the note says so. Holding them in the store is the backlog's entry on rail state.
  - **An export the server refuses says why.** Its details were joined raw, so the editor showed "Invalid label
    request: [object Object]; [object Object]". Found while reproducing the market switch. A layout refusal,
    whose detail is one sentence rather than a list, now shows that sentence too.

  The backlog's "worth doing before deployment" list is now empty. Three entries rescued in stage 7 had lost the
  blank line after them and ran into the next paragraph; they are separated again.

- **The ingredient order is a rule of its own, `us-food/ingredient-order`.** It shared a rule with the ingredient
  statement, and a rule may judge or decline, never both. On an assortment the statement was judged, so where a
  listed ingredient stated no percentage, the order went unjudged and was not named under "checks that did not
  run". The gap became reachable when #65 made percentages optional. Reproduced before the fix: the statement
  passed, and the order neither passed, failed nor declined. Now the order rule declines and asks for the
  percentage while `us-food/ingredient-list` judges the statement.

  The list rule keeps the statement, its names, the § 101.100 exemptions and the assortment statement, and gains
  a pass of its own, `FDA_INGREDIENT_STATEMENT_MET`. That pass says what it does not check: whether each name is
  the ingredient's common or usual name. Before, the order pass was the only thing the rule said about a good list.
  The order rule judges any printed list, whatever the label claims. An entry with no name no longer stops an
  inversion being reported, and a message names it by its place, as "Ingredient 2". But the order is not passed
  while one is unnamed: such an entry prints as an empty slot, and a pass would vouch for something not on the
  label. The rule declines instead and asks for the name, through a new fact a check can ask for,
  `ingredients.name`. Its link lands on that entry's name box. Asking only for a percentage there would have
  promised a check that still would not run. Review caught both. Where both are asked for at once, the two
  links read "Ingredients (percentages)" and "Ingredients (names)". Before, both read "Ingredients" and led to
  different boxes. And the percentages link now goes only where a check asked for a percentage, since the order
  check can stand down for a name alone. The editor's link from the declined order check to the empty percentage
  box follows the new rule.

  **After the `/code-review high` on #72:**
  - `us-food/ingredient-threshold` follows the same rule. No pass over a grouped entry with no name; it asks for
    the name.
  - The order pass no longer counts an unprinted grouped entry in its "with N grouped" clause.
  - The threshold violation names an unnamed entry by its place rather than as `""`.
  - A decline names an entry missing both a figure and a name once, with both, and says it prints as an empty
    slot, which is what the engine draws.
  - The statement pass says its placement is unchecked. 101.4(a)(1) lists the statement "on either the principal
    display panel or the information panel", read from the eCFR on 2026-10-09.
  - One predicate, `isUnnamedIngredient`, now defines an unnamed entry for the rules and the editor.
  - The editor re-deriving which row a check waits on is recorded in the backlog.

- **A US label's pictograms are no longer judged against the EU's table.** `ghs/pictogram-set` worked out the
  pictograms a classification requires from CLP Annex V on every label, and cited Annex V while doing it. So a
  US OSHA label with an extra exclamation mark drew a violation citing Regulation (EC) No 1272/2008, which does
  not govern it.

  29 CFR 1910.1200 Appendix C.2, read from the eCFR on 2026-10-09, takes a US label's pictograms from the tables
  in C.4. Those are published as images, this tool holds no verified copy of them, and its hazard classes are
  CLP's, which do not map one to one onto OSHA's. So on a US label the rule now gives no verdict. It declines at
  this tool's limit, citing C.2, and says plainly that the limit is not a fault found in the label.
  `docs/WHAT-IS-NOT-CHECKED.md` explains it. Precedence and the eight-symbol check still judge US labels under
  OSHA's own paragraphs.

  **The engine no longer draws the environment pictogram on a US label.** Working pictograms out from CLP's
  table, it drew GHS09 for a US label declaring an aquatic hazard, and `ghs/pictogram-integrity` then reported it
  as not one of OSHA's eight symbols (C.2.3.2). That was the tool's own drawing, blamed on the label. One function,
  `derivedPictograms`, now works the set out for the engine, the editor's preview and the rule, and keeps only
  the symbols the regime recognises. The US fixture for GHS09 now declares the pictogram, rather than relying on
  the engine to draw it.

  **The editor says so on a US label.** Beside the classification, a US label is told that the classes and the
  pictogram table are CLP's and unchecked against C.4, and why an aquatic hazard draws no GHS09. The reasoning
  `ghs/pictogram-precedence` uses on US labels is now recorded against OSHA's own text: Figure C.1 and C.4.1,
  read the same day, assign the four classes its clauses turn on as CLP does. Whether printing GHS09 on a US label
  should be a violation at all is recorded in the backlog as open: C.2.3.2 names eight symbols, but OSHA's own
  pictogram card calls the environment pictogram non-mandatory. The rule's catalogue title now names the EU, and
  which regimes it stands down on is an exhaustive switch, so a regime added later does not compile until
  somebody decides what the rule says about it.

- **`docs/BACKLOG.md` is down from 1,802 lines to 888, and says what it is for.** It records findings
  deliberately not acted on, and is not a to-do list. Most of its length was finished work: 66 struck-through
  entries and list items that kept their whole original text under the strike. Each was checked against this changelog before
  it went, and every one is recorded here. Six open pieces those entries still carried stayed, as entries of
  their own:
  - zeros and negatives in the optional figures;
  - the edge-level limits;
  - (j)(15)'s outer-package conditions;
  - the resolver-domain citation;
  - the empty US OSHA statement tables;
  - a P378 combination spelled the label's own way.

  So did the open "Bold text is measured with Regular metrics" entry, which carried a strike over its reported
  claim, not over its work. A new section at the top pins the five entries worth doing before deployment:
  - `ghs/pictogram-set` citing CLP Annex V on US labels;
  - the assortment order check;
  - the hand-set type size;
  - the "exempt" status;
  - the GHS market switch.

  Three stale entries were corrected against the code:
  - the audit route is now the only one with a 10 MB body limit;
  - all three rails, not one, still bind their stock fields raw;
  - the saved-labels error has its own element.

- **`docs/DESIGN.md` § Phase 8 lists what to settle before deploying:**
  - a `dev` → `main` release;
  - unknown routes answering 200;
  - pre-#65 seeded zeros;
  - the first schema change needing a migration;
  - per-process quotas;
  - edge-level limits.

- **The order of work to deployment is written down.** `docs/plans/2026-10-08-road-to-deployment.md` holds the
  stages from here, each with its review level. `docs/ideas/2026-10-08-mcp-server.md` records the idea of
  exposing the rule engine as an MCP server, with the explanation that made it clear, and the condition James
  set: only as a whole package. That means a shared judge, a server that says what it did not check, a
  with/without eval, and a live endpoint. Nothing is decided and nothing is built. A cheap experiment, an AI
  asked about the fixture labels with no tool, comes first and decides whether it goes ahead.

- **The phone scan-back test has written steps**, in `docs/plans/2026-10-08-phone-scan-back.md`. It is done by
  hand. A phone camera needs a secure context, and plain HTTP to the laptop's LAN address was measured to fail
  before the camera is even reached: helmet's `upgrade-insecure-requests` rewrote the page's own assets to
  `https://`. So the build is served through a Quick Tunnel. The expected printed sizes are worked from GS1
  General Specifications 26.0, read from its rendered pages on 2026-10-08: a bar pattern 95 × 0.330 =
  31.35 mm wide, and guard bars 22.85 + 1.65 = 24.50 mm tall. The exported PDF measures the same. The steps
  say what to record and what counts as a failure. A wrong number counts first, ahead of no read, and a
  control symbol that scans makes the test inconclusive.

- **The application keeps at most twenty saved labels.** The API had no cap, and `docs/DESIGN.md` had left
  the figure open. It is twenty across the whole collection, because the API has no owner concept. `POST
  /api/labels` refuses the twenty-first with a 409 and a sentence saying to delete a label first. It counts
  before inserting, and counts again after, so two saves racing for the last place cannot both land: whoever
  finds twenty-one takes their own label back out. Both can withdraw, which is a refusal the user can retry
  rather than an overshoot. `PUT` is not counted, since replacing a label adds nothing. `GET` now reports
  `cap` and the whole collection's `count` beside each page.

  **The browser specs now delete the labels they save.** Playwright reuses a server already listening on its
  port, database and all. Three specs left about three labels behind per run, and with the cap that becomes a
  suite failing on its own premises. Measured against a long-lived server: on the sixth run, two specs failed
  with "the label has to save". Review caught it.

- **`/labels` fetches once and says how many are saved out of how many the app keeps.** `listLabels` used to
  follow the cursor to the end, up to forty serial requests, behind a `Loading…` that nothing announced. A
  label saved between two of those fetches appeared on neither. With the cap, one page of twenty is the whole
  list. The page says "n of 20 saved", and at twenty it says to delete one before saving another. If the server
  ever has a second page, which only a database from before the cap can, a visible line says how many are not
  listed, and a delete from that list fetches it again so the row makes room for one that was not shown.
  Loading, what loaded, a failure and a deletion are said through the announcer. The error line's
  `role="alert"` is gone, because beside the announcer it said every failure twice.

  **The editor holds back Save as new at the cap and says why beside it.** It reads the count whenever it
  attaches to a different record, after a refusal, and when the page comes back into view. Without that last
  read, a label deleted in another tab left the button held back with nothing able to re-read the count. Review
  caught it. Where the count cannot be read, the button stays
  offered and the server refuses, because a guess must not disable a save that would have worked. Save on a
  new label is not held back: the server refuses it, and its sentence is shown as written. The header's button
  group now wraps. Before that, the reason ran past the right edge at 375 px and took Export PDF with it.

- **The barcode encoder loads when a barcode is first drawn, not with the page.** bwip-js is 934,645 bytes raw
  and 250,944 gzipped. The landing page and the editor's store imported it statically, so `/`, `/audit` and
  every editor route fetched it before rendering, including an editor opened on a GHS or food label. It now
  loads through one dynamic import in `barcodeEncoder.ts`, at most once per page, when a GS1 layout is first
  asked for. `/rules`, `/labels` and `/audit` never fetch it.

  **The placeholder is drawn by the real engine.** label-core lays the symbol out from its own verified
  tables: module width, quiet zones, bar heights and digit positions. bwip-js only says which modules are dark.
  So the placeholder hands the engine a stand-in that reports one span of exactly the verified width, lets it
  compute every figure as usual, and removes the symbol's ink. The frame, dimensions, X-dimension and clear
  space are the engine's own, so the figure holds the same box at every width, by construction. A browser test
  holds the chunk back at 1440×900, where the landing barcode is above the fold, and measures that neither the
  figure nor the section below it moves when the bars arrive.

  **Nothing is judged while it loads, and nothing is exported.** The editor's rail says "Loading the barcode
  encoder…" and runs no rule, pass or decline against a symbol with no bars. Export waits too: with findings
  held back its "non-compliant as drawn" confirm would have been skipped, while the server, which has its own
  encoder, printed the label anyway. Review caught that.

  **A failed load says so rather than waiting.** A browser keeps a failed module fetch, so asking again in the
  same page does not help. The first version did ask again, and the editor said "Loading…" indefinitely. Now
  the rail says "The barcode encoder could not be loaded. Reload the page to try again.", and the landing
  label's title says its bars could not be loaded.

- **A package owing both second columns is told the limit is the tool's, not blamed for it.** 21 CFR
  101.9(b)(12)(i) asks for a second column for the entire package and (b)(2)(i)(D) for one per individual unit.
  Both can reach the same package, which per 81 FR 34000 happens only where the package is itself one unit in
  the 200–300 percent band. This tool draws one second column of one basis, and each basis drew a violation
  citing the other paragraph, so no setting satisfied the report and the user was blamed for the tool's limit.
  Read from the eCFR on 2026-10-08: neither paragraph, nor (e)(6), says whether one second column can serve as
  both where the two would carry the same figures. So where both are owed, the package is a single unit (its
  contents equal its unit's), and the drawn second column could be either one (it counts the package or the
  unit, or does not say), `us-food/dual-column-required` now gives no verdict.
  Instead it declines with a new `Decline.limit`, shown under "checks that did not run" with nothing to fill in.
  That entry is marked as a limit of this tool, and says plainly that the limit is not a fault found in the
  label. Where the column's basis is stated and the panel is one this tool draws, its form is still judged. The violation stands in three cases, because no reading is met by any of them: no second
  column drawn at all, a drawn column counting something else such as per 100 g, or package and unit contents
  that differ, where one column would have to carry two sets of figures. Review caught the last two, which the
  first version of the notice covered too. `docs/WHAT-IS-NOT-CHECKED.md` gains the section, and its note on what that list names gains the one
  exception. Modelling both columns, as a third column or a single column labelled for both, is
  post-deployment work, and should follow FDA guidance rather than a reading of the paragraphs alone.

### Fixed

- **The five reported editor-rail defects were all real, and are fixed.** Each was reproduced in the browser
  first, and `e2e/the-food-rail.spec.ts` asserts each on what a user sees.
  - **An ingredient's percentage can be left unstated.** The field was a required number, so the rail wrote a
    cleared box as 0 and seeded new rows with it. Clearing oats on the opening label then drew "almonds is 7%
    … listed after whole grain rolled oats at 0%", a violation from a figure nobody gave. `percentByWeight` is
    now optional in `label-core` and the API. The order rule still reports an inversion between two stated
    figures. Where a figure it needs is missing, it stands down and names the ingredients under "checks that
    did not run", with a link to them. A single ingredient needs no figure to be in order, and still passes. The threshold rule had counted an unstated figure as within its
    threshold, and no longer does.
  - **A percentage outside 0–100 is refused in the form, not by the server's raw 400.** The box keeps what was
    typed, the document holds nothing, and a sentence under the row says so, as the box's description and
    through the announcer. Refusals are per row: the first version held one, so editing another row erased it
    from a box the user had not touched. Refusals follow their rows when rows move or go, and a box the
    browser cannot parse, like "7e", is refused too, instead of being cleared in silence. A link under "checks
    that did not run" lands on the first box the check that stood down needs, read from the checks that did.
    The rows are keyed by a key that moves with each row rather than by position, so text living only in a
    box moves with its row. These came from the `/code-review high` on the pull request and the reviews after
    it.
  - **A hand-set type size can be cleared and retyped.** Emptying the box used to untick the override and
    unmount the box under the cursor.
  - **Correcting an ingredient's allergen keeps the choice about naming its source.** It used to switch the
    parenthetical back on every time.
  - **Turning the second column off and on again brings its figures back.** Turning it off used to delete
    them. They are now set aside by the rail for that document, not left in it. A single-column panel keeping
    a second column's figures would have the engine report each one as unprinted, which it rightly does, and
    a saved label would carry figures nothing on it shows. The first version kept them in the document, and
    review caught exactly that. Removing the whole panel discards what was set aside, so a new panel does not
    inherit the old one's figures.

- **Six reported defects verified: four real, one real and latent, one not a defect.** The "Reported, not yet
  verified" entries in `docs/BACKLOG.md` were each reproduced by measurement before anything was believed.
  - **The percentages were not judged at all on the tabular and linear displays.** Found on the way, and the
    worst of these. `us-food/nutrition-percent-dv` counted a column as drawn only where a row had a cell of its
    own, and those displays print "Total Fat 3g 4%" as one run. So a wrong percentage drew no finding and no
    pass, which is the silence the report keeps where no provision governs. The rule now also reads the stated
    figure as a whole token in what the row printed. Two new fixtures cover it.
  - **Rounding judged figures that never printed.** A nutrient left out of the panel's order was reported
    against a row nothing drew. Its artwork pass counted that figure too, so it certified an unprinted amount.
    The rule now judges the rows the panel drew. A panel printed beneath a (j)(14) lid is still judged, naming
    no element. Calories findings had always pointed at `food-nutrition-row-calories`, which no display draws.
  - **A tabular panel's figures ran past its own border unrecorded.** The engine checked the label's edge, not
    the panel's, so on a 60 mm label with a 12 mm margin the box was ruled 1.64 mm through the figures with
    every panel pass standing. That is now an omission, and the artwork passes are withheld.
  - **The vertical display set "Calories" 2.12 mm above its figure**, because each run took its baseline from
    its own size. Runs on a line now share one baseline. A second column set at a different scale had the same
    fault, and when larger also fell out of its own row, under the hairline to the next.
  - **A panel listing a vitamin first drew the (c)(8) bar above its first row**, with nothing above it to
    separate.
  - **The font-metrics generator's missing-glyph guards could never fire.** fontkit answers with `.notdef`,
    not `undefined`. The generator's measurements are now tested in a new `scripts` vitest project, and
    regenerating produced an identical table.
  - **The small-package footnotes were not wrong.** Read from the eCFR on 2026-10-08: (d)(6) gives the tabular
    heading its asterisk and (d)(9) puts one before the footnote, while the linear display has no heading and
    its full stop ends the run. Their tests now pin the exact strings.

  The `/code-review high` on the pull request found four gaps of the same kind, now closed:
  - **The new border check measured boxes in Regular widths.** Bold rows print SemiBold, 3–5% wider. It now
    measures each run's ink in the face it prints in, and a test finds a stock where only the bold ink
    crosses the border.
  - **A panel printed beneath a (j)(14) lid had its rounding judged and its percentages not.** Both are now
    judged as declared, naming no element.
  - **Stopping the (c)(8) bar above a vitamin-first panel's first row left that panel with no bar at all.** It
    is now drawn before the first vitamin or mineral that follows a drawn nutrient.
  - **No sweep document drew the small-package tabular display.** One does again, and a test asserts it.

  A new sweep, `elementIds.test.ts`, checks that every finding names an element the engine drew. It found two
  more pointing at nothing, now fixed: a wrong check digit, which names the symbol it prevents, and an
  unstated ingredient exemption. It also found one that names an undrawn element on purpose, recorded in the
  backlog: the exemption pass, whose element is also the key it is withheld by.

### Added

- **The rule catalogue says what each code is.** `/rules` drew every code as an identical grey chip, so a
  pass and a violation could not be told apart, and the page could not answer which codes are verdicts. A
  rule's `codes` is now a record from each code to the severities it is emitted at. Each chip carries that
  severity's icon and word from `severity.ts`, never colour alone, with the code still set in mono.
  `codesOf` and `severitiesOf` read the record, and `finding()` still throws on an undeclared code.

  One code declares two severities on purpose. `GHS_PICTOGRAM_SYMBOL_MISSING` is DANGER under OSHA, which
  forbids a bare frame outright, and WARNING under CLP, which requires the symbol without saying so.

  **Severity is held to the rule by the suite, not by a throw.** The first version measured each code's
  severity from the fixture sweep and had `finding()` refuse any other. Reading every computed severity
  showed that would crash: `GHS_LABEL_BELOW_MINIMUM_SIZE` is advisory in the first capacity band, whose size
  Table 1.3 qualifies "if possible", and no fixture reached that band. The sweep therefore saw only
  `violation`, and a small bottle with a small label would have thrown in the editor. `severities.test.ts`
  now checks both directions:
  - every emitted severity is declared;
  - every declared severity is emitted somewhere, apart from five codes no fixture reaches, which are listed
    with their call sites and held to the declaration;
  - each code lists its severities most severe first.

  A new fixture reaches the advisory band, and a new sweep document reaches the SI exemption for a random
  package. `certification.test.ts` already reached that exemption from a document of its own, so the sweep
  never saw it. A code that can carry either of two severities reads "DANGER or WARNING" in the catalogue,
  with real spaces between the words: the flex gap had left "DANGERor▲WARNING" in the text a screen reader
  is given. No verdict changed.

- **The application has a shell.** Every reading route — `/`, `/labels`, `/audit`, `/rules`, `/design` — is
  now a child of one `AppShell` route, which mounts the masthead once and declares the page's single
  `<main id="main">`. The masthead used to be placed by each view inside its own column — a copy per route,
  and the copy on `/audit` had sat outside the column. Now it outlives navigation between the reading routes.
  It takes the editor's header geometry — a full-bleed band, the same hairline, the same height — so the two
  frames read as one application. Its entries are at least 24 px tall, against the 16 px line box of the old
  12 px text links. "Editor" becomes **New label**, styled as the action it is. The editor keeps its own
  `h-screen` frame, and its wordmark, the only one in the application that went nowhere, now links home.

  The shell adds four things the spec's stage 3 asked for:
  - **A 404 inside the shell.** It names the address, so there is a masthead to leave by.
  - **A title per route.** The editor names the window after the open label, through `useDocumentTitle`, so
    the route and the page never race to write `document.title`. With nothing attached it says "New label"
    rather than deferring to the route. At `/labels/:id` the route's title is "Saved label", and an open that
    failed has detached, so the window was saying the opposite of the message beneath it. Found by the
    `medium` review on the pull request.
  - **A skip link.** It is first in the tab order and is visible only once focused. It moves focus with a
    click handler rather than a fragment, which the router would have read as a navigation. The link is fixed
    in place, so it can be used from far down a page. It therefore scrolls the page's top into view
    explicitly: `focus()` scrolls only an element that is out of view, `main` spans the whole page and is
    never out of view, and the first version sent focus 1,947 px above the window.
  - **Scroll restoration.** Back returns to where the reader was; a new page starts at the top. Arriving on a
    different page also moves focus to it, so a keyboard or screen-reader user is not left on a link to a page
    that has gone. That move is skipped between the editor's two addresses, which are one page, because a
    first Save that replaces `/labels/new` with `/labels/:id` must leave focus on the Save button.

  `App.test.ts` mounts the real route table over a memory history, and `e2e/the-shell.spec.ts` covers what
  only a browser can show. Every behaviour was mutation-tested and its named test failed.

### Fixed

- **Colour on the audit screen means severity, and severity is never colour alone.** Six places wore
  `danger` or `caution` with nothing else saying so. Two are errors — a reading that failed and a label the
  engine refused to draw — and they now carry the word **Error**, as `LabelsView` does. The other four are
  not verdicts at all: a code this build cannot carry, a field with nothing to accept, the reconstruction
  notice and the unconfirmed fields had borrowed CAUTION's colour. They now take the rail's neutral dashed
  treatment for things that are not verdicts. The test visits every state that renders one and fails on any
  element whose severity colour is not accompanied by a severity's word.
- **While the next label opens, the editor's header no longer names the one being left.** The panes were
  withheld during the wait, but the name field went on reading the previous label's name, with "Saved"
  beside it. The field is now empty with an "Opening a label…" placeholder, the chip goes and Save stops
  reading "Saved".
- **`the-responsive-collapse`'s narrow-masthead test measured one control of the two it named.** It asked
  for "Label type" as a button, found none since it is a select, and skipped it. Each control is now queried
  by its own role and a missing one fails. The new wordmark link is measured too.

### Changed

- **A check that did not run names the facts it is waiting for, and links to each.** `Decline` gains `wants`:
  the facts the label has not stated, as paths into its own data from a closed `DeclinedFact` union, so
  `label-core` names `nutritionFacts.referenceAmount` and never a form's markup. The web app maps each fact
  to the field that states it in a `Record` over that union — a fact with no field is a compile error — and a
  test renders every declining state and checks the field asked for is on the page. Under each check that did
  not run the rail offers a control per fact, neutral and underlined rather than in any severity's colour;
  following one shows the Form pane on a narrow screen first, and focuses the field. The audit view, which has
  no form, offers none.

  **Holding a decline to its own promise found it broken.** `Decline.reason` says doing what it asks makes
  the check run, and nothing checked. `rules.test.ts` now states what every decline wants, repeatedly, and
  asserts the rule runs. For a second column counting the individual unit, `us-food/dual-column-form` and
  `us-food/protein-percent` told the user to state the reference amount, the package content and whether it
  is sold individually — but (b)(2)(i)(D) reads the reference amount and the unit content and nothing of the
  package, so following the instruction left the check standing down. An existing fixture reached it with all
  three package facts already stated. The duty computation now reports what each provision is still missing,
  from the same `stated` test it decides with; each rule asks for its own provision's facts and names that
  provision alone; and the "State …" sentence is generated from the same list, so the words and the controls
  beneath them cannot disagree. The first draft of the test passed the defect too — a decline that asked for
  nothing never entered its loop — and it now asserts the rule stopped standing down, not that the asks ran
  out.

  The `/code-review high` on the pull request tightened the interface half. A link's name and the field it
  lands on were written separately and disagreed — "What the whole package holds" for a field labelled "The
  whole package holds (g)" — so the form now takes those labels from the same map, and a test reads each
  label off the page against its link. Following a fact switched panes before looking the field up, so a
  field that was not there hid the Checks pane and dropped focus with it; it now looks first. The rail's
  `declined` prop is typed from the engine's `DeclinedCheck`, so a decline handed over without `wants` fails
  to compile rather than rendering no controls. The GHS section the hazard classification lives in is
  titled "Hazard classification" now, the name the engine and the link already used.

- **A shared explanation is said once, because the engine now says which part of its sentence is shared.**
  On a GHS label the "cannot be checked" block printed the same forty-word explanation once per pictogram,
  differing only in the code and the symbol's name; five pictograms would have printed it five times.
  Shortening that in the rail meant the interface taking the engine's sentences apart and recomposing them,
  which this project does not do to any text it reports. So `LayoutOmission` gains an optional
  `explanation` — what is missing here, and why — and the only way to build one, `explainedOmission`,
  assembles `reason` from the two halves so they cannot disagree. The rail groups on `why` as a whole string
  and prints each element's own half above it; every word the engine wrote is still printed. No rule reads an
  omission's text, so no verdict can move.

  The "cannot be checked" list was assembled twice, in the editor's store and in the audit report, and both
  had to change the same way, so they share one builder now. The audit's copy had left out the
  overprinted-symbol half deliberately — an audit layout is GHS and has no symbols — and on one it still finds
  nothing.

  The rail lists each element's own reasons before the shared groups, because interleaved in arrival order a
  second element's line could land between the first's two reasons, and an element's own reason that followed
  a group sat beneath the shared explanation as though it continued it. Found by the review of the pull
  request, with a duplicate list key on repeated codes.

- **The application says what it has to say about a label once, through one announcer.** A screen reader
  announces a *change* to a live region it is already observing, and a region created with its text already
  in it usually says nothing. Four recorded defects were that shape or its opposite, and the last of them was
  measured on `dev` before any of this was written: on a narrow screen showing Checks, two regions were
  perceivable at once — the findings rail's and the editor's narrow-only copy — saying the same counts in two
  wordings, "0 findings, 6 checks passed." and "All 6 checks passed.". The spec asserting exactly one region
  only ever looked at the default pane, which is why it passed throughout.

  `stores/announcer.ts` now holds one line per concern, and `LiveAnnouncer.vue`, mounted once in `App.vue`
  outside the router view, renders them in a single polite region that no route or pane can unmount. A
  concern's line changes in place, so a change is heard and an unchanged count is not read out again; a line
  goes when the component that said it does. The region is deliberately not `role="status"`, whose implied
  `aria-atomic` would re-read every line whenever any one changed. The rail's own region and the editor's
  narrow-only one are gone, and the second wording with them.

  **The invariant changes its wording, and becomes true.** "Exactly one live region" was never so: with the
  barcode scanner open there were two, measured. The rule is now that everything said about the document goes
  through the announcer, and a widget the user opens — the scanner, the audit camera — may keep a status line
  about itself. `e2e/the-responsive-collapse.spec.ts` asserts what matters to someone listening: the summary is
  heard exactly once, at both widths and on every narrow pane. Putting the narrow-only region back fails it
  with the two wordings side by side.

  **What a field has to say goes the same way, and two things that were shown but not heard now are.** The
  GTIN's scan note was a live region switched on by the scan and created full in the same render, so a
  refused paste was, in practice, silent — and once a scan had run it was perceivable beside the summary on
  the narrow Form pane, which the review of this change raised before anything else had. The three refused
  measurements were never live at all. Both now say their piece through the announcer on a line of their
  own, the refusals with their field named because they are heard away from the box they are about, and the
  descriptions beside the fields go back to only describing. `live` is removed from `FormField` and the three
  controls built on it rather than left unused: it existed for the GTIN note, and the shape it offered — a
  description that is also a live region — cannot work.

  **Saying the scan aloud made an old defect audible, so it is fixed too.** Nothing cleared the last scan when
  another label was opened, so a refusal from one label was shown on the next; it had been shown silently,
  and through the announcer it would have been read out beside the new label's findings as though it were
  about them. Found by review. `loadSaved` now forgets the scan, and the audit hand-off goes through it. A
  switch of label type does not, deliberately — the retail document is still the one held, and the note is
  still true of it.

- **A numeric field that refuses a figure now says so, instead of disagreeing with the document in
  silence.** The three fields backing 21 CFR 101.9(b)(12)(i) and (b)(2)(i)(D) — the reference amount, what
  the whole package holds, what one unit holds — require a figure above zero, and are right to:
  `label-core`'s own `stated()` refuses a zero independently, `inBand` cannot divide by one, and the API
  schema would not save the document. What was wrong is that nothing on screen said the figure had been
  declined, and one keystroke produced two different disagreements. On a field never filled, the bound
  value round-tripped from blank to blank, so Vue had no change to patch and the `0` sat on screen in
  front of a document holding nothing. On a field that already held a figure the box was blanked instead,
  taking the keystroke back mid-edit.

  The three now report the refused figure rather than a blank, take `aria-invalid`, and carry a sentence
  saying the label does not hold it and what to do instead. It deliberately borrows nothing from the
  severity vocabulary — no glyph, no signal word — because this is the rail explaining its own guard and
  not a compliance finding. `asMeasurement` is untouched, so no document that could exist before can fail
  to exist now.

  **A blank stays an answer.** Leaving the box empty is what §101.12(b) permits, since this tool does not
  carry that table, and marking it invalid would report a label for declining to state something.

  **`min="0"` stays on all three, and taking it off was this change's own worst idea.** The audit is right
  that it advertises a value the guard refuses — HTML has no exclusive minimum, so it cannot say "above
  zero" — but it is half a floor rather than a lie, and removing it turned two presses of the down arrow
  from `0` into `-2`. Measured, and caught by review. What made it misleading was never the attribute; it
  was that nothing said when the guard had declined a figure, which is what this change fixes.

  **A refusal is derived rather than remembered, so it cannot outlive the document it was made on.** The
  first version held a boolean only a keystroke could clear, so typing `0` and then opening a saved label
  stating 40 g left the box reading `40` beneath an `aria-invalid` and a sentence saying the label did not
  hold it — the module note claimed the document won and the code did not. Found by review, reproduced
  through the real editor, and invisible to the suite because no test had ever opened a second document.
  Two now do, including the harder mirror where the label opened over it states nothing either and the
  figure is `undefined` on both sides: what retires the refusal there is the record, since `loadSaved` and
  the audit hand-off both swap `nutritionFacts` wholesale.

  **Two of the three browser assertions proved nothing until a mutation run said so, and the reasoning
  behind them was wrong as well.** The claim was that a field snapping back to blank would make `0.5`
  untypable, since every figure under one begins with the character the guard refuses. Measured in
  Chromium, that is not what happened: the box blanked on the `0` and left `.5` showing, which the browser
  reads back as `0.5` — so the document ended up correct and what the user lost was a keystroke, not a
  figure. The test asserts the box after every character for that reason. Two earlier versions of it, one
  starting from an empty box and one checking only the figure at the end, passed against the unfixed code.

- **The findings rail tells a verdict apart from a silence by structure, not by hue.** It states four
  different kinds of thing and only one of them is a severity, but with one colour per severity the only
  tool it had was colour — so "cannot be checked" used CAUTION's own diamond and `text-caution`, and on a
  GHS label it sat beneath two `▲ WARNING` findings and read as a third. A reader who had learned that a
  diamond means CAUTION was being taught something false.

  Findings now carry their severity's `edge`, the 2 px rule those tokens were measured for. Everything that
  is not a verdict drops below a line that says so — indented, dashed, neutral — and takes a mark from
  outside the severity set: a hollow square for an element the engine could not draw, an ellipsis for a
  check that stood down. Neither has a colour, because a colour there would imply a severity where no
  provision is being applied at all.

  **A visible count strip**, which the rail has never had. `summary` was `sr-only`, so a sighted specialist
  got a heading and then a scroll: on a GHS label the first thing on screen is one violation, and the total,
  the passes, and whether anything below could not be judged were four hundred pixels further down. The
  strip is `aria-hidden` — the live region already says the same thing in prose, and announcing both reads
  it twice.

  **No heading changed and no count moved.** `docs/WHAT-IS-NOT-CHECKED.md` uses "cannot be checked" and
  "checks that did not run" verbatim to tell a reader they are distinct and only one is theirs to fix.
  Collapsing the two near-identical GHS findings into one was considered and rejected: it would make the
  rail say one where the engine found two, which is the interface editorialising over the engine in an
  application whose whole claim is that the report says what the rules found.

- **`UsFoodFormRail.vue` moves onto the component layer, and with it the last of the three rails.** Seventy
  label sites — 24 number inputs, 18 text fields, 14 selects, 14 checkboxes — across ten sections, migrated
  in two passes. All three rails now carry zero hand-assembled labels and zero uses of `INPUT` or `LABEL`,
  and the rendered form is unchanged, which the existing tests demonstrate by passing unmodified.

  Two fields stop lying about their own names. `field-food-nf-area` and `field-food-nf-vertical-space` each
  nested forty words of help *inside* their `<label>`, which made that prose part of the field's accessible
  name, and set it in the mono face while the identical prose two fields below was sans. Both are
  descriptions now, which is the shape `FormField` exists to make the only representable one.

  Three traps in the component API surfaced only under a real rail, each caught by a mutation test rather
  than by the suite. `SelectField` has no `.number` modifier — its `<select>` is hand-wired, so it always
  emits a string, and `field-food-threshold` would have stored `'2'` where `usFoodIngredientThresholdRule`
  does a strict-equality check against the permitted figures: **a compliant two-percent selection would have
  been reported as a 101.4(a)(2) violation that does not exist.** `TextField` has no `.lazy` either, so the
  assortment field would have committed on every keystroke and stripped a trailing comma mid-typing. And
  `MeasurementField`'s model is `number | string` and never `undefined`, which `exactOptionalPropertyTypes`
  enforces against the guards' own `number | undefined` — a `numberField()` adapter wraps the boundary
  without touching `requiredNumber`, `optionalNumber` or `asMeasurement`, all three of which keep their
  behaviour exactly, including the three fields where typing a zero is refused while the box goes on showing
  it. That is a separate recorded decision; a migration that also changed behaviour could not prove it
  preserved any.

- **`UpcAFormRail.vue` and `GhsFormRail.vue` move onto `FormField`, `TextField`, `MeasurementField`,
  `SelectField` and `CheckboxField` — the component layer `/design` was built to catalogue, and the first two
  rails actually migrated onto it.** All nineteen `<label>` sites in `UpcAFormRail.vue` move: the GTIN entry
  onto `TextField` with `identifier`, a dynamic `invalid` and `live`; the magnification slider onto a bare
  `FormField` wrapping a slotted `range`
  input, the exact shape `DesignView.vue` demonstrates for this field, since none of the four named controls
  covers a slider; six measurements — bar height, the three stock dimensions, the two artwork dimensions —
  onto `MeasurementField`; two selects, placement and artwork anchor, onto `SelectField`; four checkboxes onto
  `CheckboxField`; and the remaining prose fields — artwork text, the Digital Link domain, lot, serial and
  expiry — onto `TextField`, with `identifier` set only where `TextField`'s own doc comment names this file's
  fields, the GTIN and the lot code, so serial, expiry and the resolver domain render in the plain prose face
  rather than the mono one every text input used indiscriminately before. Every id stays exactly where the
  `e2e/` specs and `EditorView.test.ts` address it, and the rail's rendered markup is otherwise unchanged,
  which `EditorView.test.ts`, `the-unsaved-editor.spec.ts` and `the-scanner.spec.ts` demonstrate by passing —
  two assertions excepted, below, and those were rewritten rather than relaxed.

  Two things moved with it rather than staying template-level. `TextField` has no `.trim` modifier —
  `defineModel` only applies a transform a component reads for itself out of `modelModifiers`, and
  `TextField` never does, so a bare `v-model.trim` written on the component, rather than on a raw `<input>`,
  would have silently stopped stripping whitespace on the five fields that relied on it. They trim in a local
  computed setter now, in script rather than in the template, the same place their other validation already
  lives. And `CheckboxField`'s model is a plain `boolean`, while `omitHri` and `useConvenienceAlphas` are both
  optional on the document; a local computed answers `false` for the unset case, matching what a native
  checkbox's own `v-model` already assigned on every change regardless, so this closes an
  `exactOptionalPropertyTypes` type error with no runtime difference at all.

  **Two assertions were rewritten, and finding out why is the useful part.** The GTIN field's scan note — two
  mutually exclusive `role="status"` paragraphs that used to share a hand-written id, `gtin-scan-note` —
  moves into `TextField`'s `description` slot, which is what `FormField.vue`'s own doc comment names this
  exact field as needing. `FormField` generates the description's id itself, so the old id and the field's
  hand-written conditional `aria-describedby` both retire in favour of the component's wiring, and a test
  asserting the literal string failed.

  Neither obvious remedy was taken. Giving `FormField` a caller-supplied id would have added API surface to
  serve a test's string; swapping one literal for another would have kept the coupling and renamed it. The
  assertion was rewritten as the relationship it was always making — read `aria-describedby` off the field,
  then look for *that* element — which is id-agnostic and strictly stronger.

  Doing that exposed a second test passing for free. `clears the note once the field is typed in` asserted
  that `#gtin-scan-note` did not exist, and an element that no longer exists under any condition is always
  absent, so it would have stayed green however broken the clearing became. It asserts now that the field
  points at nothing. Both are mutation-tested: removing the description slot fails two tests.

  The general shape is worth carrying into the rails still to migrate — **an assertion written as a literal
  id is a relationship in disguise**, and it either fails or goes quietly vacuous the moment the wiring
  moves.

  **`GhsFormRail.vue`'s sixteen `<label>` sites move the same way, an hour later on the same branch.** The
  product identifier, supplier name/address and outer package statement onto `TextField`; Market and the two
  "add a statement" action menus onto `SelectField`; capacity and the three stock dimensions onto
  `MeasurementField`; the include-supplier and small-container flags, the 44 hazard-class checkboxes and the
  two signal-word checkboxes onto `CheckboxField`. Every id stays exactly where `EditorGhsView.test.ts` and
  `e2e/the-label-audit.spec.ts` address it, and both pass unmodified — no test needed rewriting this time,
  because nothing here had a hand-written id sharing space with one `FormField` now generates.

  `data.regime` needed the same treatment `UpcAFormRail.vue` gave `symbolPlacement`: `SelectField`'s model is
  the generic `string` every select in the app shares, and `GhsRegime` is a two-member literal union, so a
  local computed reads the field straight through and writes it back through a narrowly typed setter, rather
  than binding the union directly. `outerPackageStatement` and the supplier's `telephone` are optional strings
  where `TextField`'s model is not, so they get the same local-computed treatment `barHeightMm` and the
  Digital Link fields got on the retail rail — except neither trims nor deletes on empty, because the fields
  they replace never did either.

  The two "add a statement" selects (`#field-add-h`, `#field-add-p`) carry no bound value at all: they are an
  action, not state, and the handler resets the control by hand (`select.value = ''`) once a code is taken.
  They move onto `SelectField` with no `v-model`, keeping `@change` unchanged, on the strength of
  `SelectField`'s own doc comment — `mergeProps` runs the caller's handler before the component's own inert
  internal one, so the reset survives. `EditorGhsView.test.ts` does not assert the reset either before or
  after this migration; it was checked by hand instead, with a throwaway mount asserting the control's own
  `.value` returns to `''` after a selection and stays usable for a second one, discarded once it passed
  rather than committed, since adding suite coverage was judged outside a behaviour-preserving migration's
  scope. Worth a real test of its own.

  The 44 hazard-class checkboxes nearly lost something real, and catching it changed a component.
  `CheckboxField`'s `label` was a plain string, so three differently styled runs — the Annex I section number
  in the mono face, the pictogram code in its own — collapsed into one. The words were unchanged and nothing
  tested the difference, which is exactly why it had to be caught by eye: **a GHS hazard class number and a
  pictogram code are identifiers**, and putting identifiers in the mono face is what this component layer is
  for. The migration would have undone that rule on forty-four rows at once while claiming to apply it.
  `CheckboxField` takes a default slot now, with `label` still required and still the accessible name — a
  slot changes how the name is set, never what it is.

### Fixed

- **Two ways a Save could write over a label the user was not looking at.** Both turned on one rule the route
  watcher already kept for `/labels/new` — a Save writes to the record the URL names and no other — and both
  were recorded during the interface phase.

  A failed open said "the editor is showing a new document" and left the previous label attached, so the next
  Save issued a `PUT` over the record the user believed they had left. It now detaches exactly as
  `/labels/new` does — fields kept, nothing attached — for any failure, since a 500 leaves the URL naming a
  label the editor does not hold just as a 404 does; and a non-404 failure is framed as a sentence, because
  the server's own text may not end in one.

  A Save still in flight when the user moved to another label resolved onto it: the label now on screen was
  attached to the record just written and the URL moved back, so the next Save wrote one label over another.
  A Save now records which document it was made about — a generation the store moves whenever a label is
  opened or let go of — and does not apply its success to any other. A failure is still said, naming the
  label it was for ("“Granola” was not saved: … Its changes were not written."), because dropping it — as
  the first version of this fix did — hid unwritten edits beside a header reading "Saved" for the next label.
  The record is still written as asked. The first version of this compared the route, and review found the hole: a route can be
  returned to, so saving at `/labels/new`, opening another label and coming back let the late answer attach
  that label's content to the new record. A counter in the editor would not do either, because the audit
  hand-off remounts it. Tests now take both round trips.

  A second review found two more ways the generation stood still while the document changed. Switching label
  type on a new, unattached label did not detach it, so did not move the generation, and a late answer
  attached the GHS document to the GS1 record just created. And the generation moved only once the next
  label *arrived*, so a Save answering during the wait passed, and its redirect sent the user back to the
  label they had left, abandoning the one they asked for. The generation now moves on every type change and
  the moment an open starts, through a `supersede` that marks the held document as being left without
  detaching it.

  And leaving the editor altogether moved nothing, because the store still holds the same document — so a
  Save answering after the user had gone to the audit view redirected them back into the editor. The answer
  is still recorded; the redirect now happens only while the editor is still the page.

  **And a third, found while fixing those: an edit made while a Save was out was marked saved.** `markSaved`
  took its baseline when the answer arrived, so "Saved" showed and the leave guards stood down over an edit
  the server never received — measured as `isDirty` false. The baseline is now the payload the Save sent,
  and `markSaved` requires it, so no caller can fall back to the screen. The name had the same defect by
  another route — the server's name was written back into the field, reverting a rename typed during the
  Save — and is now adopted only if the field still holds what was sent.

- **A US label's missing pictogram symbols were explained as a requirement of CLP, an EU regulation that does
  not reach it.** The engine's omission said "CLP Annex V requires each pictogram to conform to the specimen
  artwork…" whatever the label's regime. On an OSHA label it now cites the provision that governs it, 29 CFR
  1910.1200 Appendix C.2.3.2 — which reads "One of eight standard hazard symbols shall be used in each
  pictogram. The eight hazard symbols are depicted in Figure C.1.", read from the eCFR on 2026-10-07 and
  quoted verbatim in the code beside it — and the EU wording is unchanged. Found by `/code-review high` on PR #60; it
  predates that pull request, which only made the sentence shared and so the one place in the "cannot be
  checked" block a reader met it. The omission still says nothing of what an empty frame *is* under either
  regime — C.2.3.1 forbids one on a US label — because that is a verdict and belongs to `rules/`.

  No rule reads an omission's wording, so no verdict moved. Two test helpers did: each picked out the
  missing-glyph omission by searching its sentence for "Annex V", and on a US label stopped finding it, which
  failed four tests loudly. They now compare the omission's `explanation` with the engine's own exported
  constant, exactly.

- **The canvas's dimension callout no longer sits on the barcode's digits, and its overlay toggles are the
  component layer's checkboxes.** Both were recorded in the canvas stage and both were found by looking.

  The callout put its rule 2 mm below the symbol and its figure 1.2 mm *above* the rule, and an SVG
  `<text>`'s `y` is its baseline, so the glyphs reached back into the band the digits print in — measured,
  the figure's ink started at 33.39 mm and the digits' ended at 33.85 mm. The figure is now placed from
  where its ink starts, 0.6 mm clear of the symbol, using the engine's measured capital height for Plex Mono
  rather than an estimate, with the rule beneath it in drawing order. `e2e/the-canvas-apparatus.spec.ts`
  compares *ink*, read from each element's own baseline and size, rather than bounding boxes, which carry the
  font's empty ascent and descent and would have demanded room the ink does not need. The figure is measured
  by the engine's own name for the face rather than a second spelling of it, because the typography guard
  added in the canvas stage caught the first draft writing `'IBM Plex Mono'` into a component.

  The Quiet zones and Dimensions toggles were bare inputs the stage 1 migration never reached, being scoped
  to the form rails: 13×13 boxes in 17 px rows with 0 px between box and word. They are `CheckboxField`s now.

- **The editor presented one label while it was fetching another, and discarded anything typed into it.**
  `openFromRoute` awaited `readLabel` having set nothing but `loadError`, and the document store is a
  singleton seeded at construction — so `store.layout` was non-null from the first frame. Under a URL
  naming somebody else's label the canvas drew the seeded document, the form rail offered its fields for
  editing, and the findings rail reported "All 6 checks passed" about it. Then `loadSaved` called
  `replaceReactive`, which deletes every key before assigning, so an edit made in that window went with no
  warning and no way back.

  The editor now says it is opening the label and shows nothing of the document until it has the one the
  route asked for, with the header's type, name, save and export controls disabled meanwhile. A failed
  open falls through to the document already held, which is what `loadError` is there to explain.

  **The wait is said by the regions already listening, not by a new one.** The panes stay mounted and each
  withholds its own content; the findings rail takes a `pending` prop and its live region says "Opening this
  label…", and below `lg` the editor's own region says the same. A screen reader announces a *change* to a
  region it is already observing, so the wait and then the opened label's counts are both heard. Each pane
  also says it where it can be seen, because below `lg` the panes take turns and someone on Form or Checks
  during a wait otherwise saw nothing at all; the rail's visible line is `aria-hidden` while its region is
  speaking, for the reason the count strip is.

  The first version got this wrong while satisfying every assertion written for it. It swapped the whole
  grid for a waiting panel with a live region of its own — one region, as
  `e2e/the-responsive-collapse.spec.ts` requires — and in doing so unmounted the findings rail's region and
  rebuilt it already full when the label arrived, which screen readers usually do not announce. On `dev` the
  rail's region had been mounted once and only its text moved, so this was a regression for exactly the
  readers the invariant protects, and counting regions could not see it. Found by the phase's whole-branch
  review, after four per-commit reviews had not. `e2e/the-opening-wait.spec.ts` now holds the read open, takes
  a handle to the one perceivable region, and asserts the same connected node is speaking after the label
  lands, at 375 and 1440 — and mutating back to the swapped-out grid fails it at both.

  **The wait is keyed to the label it is waiting for**, because two route changes can overlap. A `finally`
  clearing a boolean lets the first read to land declare the second finished: mutating the id back to a
  flag puts `012000161155` on screen under a URL for another label, with six passes beside it and nothing
  outstanding to correct it.

  **Keying it was not enough, and each weaker key let a different wrong read win.** Guarding only the
  `finally` left a stale read calling `loadSaved` anyway, so landing `def456` first and `abc123` second
  put `abc123` at `/labels/def456` with no wait and no error — the same defect by the other ordering. The
  watcher's `/labels/new` branch never cleared the wait, so the header's own "Editor" link left the editor
  on "Opening this label…" at a URL with nothing to open, and the abandoned read then attached the new
  document to the old record, reintroducing the "Save PUTs over the label you navigated away from" bug
  that watcher exists to prevent. And an id still cannot tell two reads of the *same* label apart:
  `/labels/abc123` to `/labels/new` and back leaves two outstanding, and the abandoned one, failing, put
  "That label no longer exists" in front of a label that was loading perfectly well.

  So the wait holds the request itself, and object identity is the per-request token — the same trick the
  refused measurements use to tell one document from another. It is a `shallowRef` and that is not a
  performance choice: a plain `ref` wraps an object in a reactive proxy on the way in, so `opening.value`
  hands back the proxy, never equals what was put there, and the wait never lifts. Five tests said so at
  once.

  A fourth ordering survived all of that: back at a label the store already holds, the watcher returns
  early without starting a read, and left the wait standing — so the editor sat on "Opening this label…"
  indefinitely while the read for the label it had navigated away from still passed the identity guard and
  attached itself to this URL. Four orderings, one per review round, each mutation-tested. This entry said
  "all three" before the fourth arrived, which is worth leaving visible: the mechanism was not hard, and
  every version of it that looked finished was wrong about a route somebody takes.

- **Two figures were set in a face the design system does not have, and no test could see either.**
  `main.css` declares one utility for identifiers and measurements, and it is three declarations:
  the mono family, `font-variant-numeric: tabular-nums`, and `font-feature-settings: 'tnum' 1`. The
  findings rail spelled the citation under every declined check as `font-mono tabular-nums` — the first
  two and not the third, which is the one that actually fixes the advance width — while the count strip
  one block above it and the identical citation in `FindingItem.vue` both used the utility. The canvas
  went further and wrote `font-family="IBM Plex Mono"` as a bare SVG presentation attribute on the
  dimension callout: no tabular figures at all, no fallback stack, on a millimetre figure that updates
  live as the label is resized. Both now take `numeric`.

  Neither was reachable from an existing test. `fontFamilies.test.ts` compares `@font-face` against
  `layout.primitives`, and the callout is chrome the component draws rather than anything `toSVG` emits.
  So a guard now reads every `.vue` and `.ts` file under `apps/web/src` and asserts that none of them
  sets the mono face or tabular figures by hand — the class of defect rather than the two instances,
  on the pattern of the colour-token guard beside it.

  **The browser test earned its place by failing.** A class assertion in jsdom proves a string is present,
  which is exactly how `text-danger-300` shipped, so `e2e/the-figures-are-tabular.spec.ts` reads the
  resolved `font-family`, `font-variant-numeric` and `font-feature-settings` out of a real Chromium. Its
  first version located the declined citation with `filter({ has: heading })`, which matched the rail
  *and* the block inside it, and landed on the count strip — an element that has carried `numeric` since
  the previous stage. It passed against the unfixed citation. Only reverting the fix said so; the
  selector now reads the `aria-labelledby` the block actually carries, and takes the citation from the
  first declined entry rather than from the block's paragraphs as a whole — the first form was pinned to
  there being exactly one declining rule on the starting food document.

  **The same trap was already in the unit tests, in both directions.** `FindingsRail.test.ts` located a
  block by looking for the section whose text mentions it — and the rail's own root is a `<section>` whose
  text contains every word beneath it, so that predicate returns the root and every assertion after it
  runs against the whole rail. The new citation test was written that way and passed only because no other
  paragraph happened to print `1.2`. The `text-caution` assertion beside it has been that way since the
  report surface shipped, with a comment claiming the opposite, and passed because nothing anywhere
  carried the class. Both now go through a `blockNamed` helper that reads the heading's id off the DOM and
  asks for the section pointing at it. Demonstrated rather than assumed: planting `text-caution` in the
  *declined* block no longer trips the *uncertifiable* block's assertion, which it would have before.

- **Five things the review of PR #56 found, and the rail's own new rule was invisible.** The dashed line
  separating verdicts from everything that is not a verdict — the distinction the whole change exists to
  make — was written in `chrome-600`, which measures **1.65:1** against the surfaces it sits on. A
  structural line nobody can see is not structure. It is `chrome-400` now, at 4.45:1, and `theme.test.ts`
  has gained the guard that would have caught it: it measured `text-*` and only `text-*`, so every border
  carrying meaning went unchecked. The new list is a list rather than a scan, because no test can tell from
  a class name whether a line means something — and it pins `chrome-600` and `chrome-700` as deliberately
  *not* structural, so nobody promotes them by reaching for a border token.

  **The count strip reached nobody on the audit report.** It is `aria-hidden` on the grounds that the live
  region already says the same thing in prose — but that region is gated on `announce`, and `AuditView`
  passes `false` to keep the application's single live region. So on `/audit` the totals were hidden from
  assistive technology and stated nowhere else. It is hidden only when something else is announcing, and
  each entry carries its severity's word for a reader who reaches it.

  The severity edge was an all-sides `border-color` utility, so it recoloured the divider between findings
  too, and which colour won was decided by Tailwind's emission order rather than by anything written down.
  It is `border-l-` now.

  And a test selector guessed at an id that does not exist, fell through to the root element, and left its
  `text-caution` assertion unscoped — passing because nothing anywhere carried that class, and ready to fail
  for the wrong reason the day a legitimate advisory finding appeared. It finds the block by its own text.

- **Seven things two review passes found, and the ones worth naming are the fixes that were themselves
  wrong.** `CheckboxField`'s guard reports a label whose rendered text disagrees with its stated one — but
  was written `if (rendered && …)`, so the case it stayed silent for was a slot rendering *nothing*, which
  is a control with no accessible name at all. The guard that exists to catch a missing name skipped the
  missing name. Its watcher was then added pre-flush, so it compared the new prop against the not-yet-patched
  DOM and warned about a disagreement the next tick resolved; a guard that cries wolf gets switched off, so
  it is `flush: 'post'` now.

  The GTIN's `live` handling changed twice and ended where it started. Its scan note is created in the same
  render as the text it announces, so a screen reader may never speak it. Gating `live` does not fix that —
  the region still materialises with its content — and making it unconditional does, at the cost of a second
  always-present `aria-live` region in an editor that deliberately has one. Two tests fail on that
  immediately and are right to. `docs/BACKLOG.md` records what closing it properly would take, because it is
  a decision about that invariant rather than a patch.

  The rest were sentences rather than code: the claim that a `CheckboxField` slot "changes how the name is
  set, never what it is" had been corrected in the component and left standing in two documents, so the
  changelog asserted it and contradicted itself eighty lines later; a comment above `hazardLabel` had been
  mangled into a fragment claiming the styling "is kept" by the very function that flattens it; and a test
  interpolated `aria-describedby` into a CSS id selector, which is a space-separated list and worked only
  because `FormField` emits one.

- **Three things the review of the rail migration found, one of which was a claim in a comment rather than a
  bug in code — and that one was the worst.** `CheckboxField`'s new label slot was documented as changing
  "how the name is set, never what it is". That is false: the accessible name of a label is its text content,
  so a slot rendering different words *is* a different name, and the test fixture written to prove the slot
  worked was itself demonstrating the mismatch while asserting nothing about it. The comment says what
  happens now, the fixture's two strings agree, and a development-time warning reports any control whose
  rendered text and stated `label` drift apart — the failure that breaks voice control, where a user says
  what they can see.

  The GTIN field had begun swapping its border for `danger-edge` while incomplete, with its explanation
  sitting in a loose paragraph beside it rather than tied to it. Nothing was added: the words that were
  always there moved into the field's own description slot, which associates them. And a comment in the GHS
  rail still described the hazard rows as having lost their styling two hundred lines above the code that
  keeps it.


- **Five things the review of PR #52 found in the new component layer, two of which would have surfaced as
  migration damage rather than as anything obvious.** `MeasurementField` typed its model `string`, while
  thirty-two of the thirty-four number inputs it replaces are written `v-model.number` — those sites would
  have failed `vue-tsc` on migration or quietly stored `"12"` where the layout engine expects `12`. It takes
  `number | string` now and honours the modifier with Vue's own `looseToNumber` rule, reimplemented because
  it is not exported. And the description had lost the gap it used to have: `LABEL`'s `gap-1` spaces the
  label from its control and stops at the closing tag, so moving the description outside the label — the
  whole point of the component — left help text hard against the box it describes, at 0 px, on all 105 sites
  after migration.

  Fixing that one found a third defect by breaking the tests: an HTML comment placed before the root `<div>`
  makes a Vue template multi-root, which **silently disables attribute inheritance**, so every caller's
  `class` stopped reaching the field root. Four assertions caught it, and the mutation is now pinned.

  The other two are smaller. An `invalid` field with no description leaves the border as the only signal a
  sighted reader gets, which `CLAUDE.md` rules out everywhere else, so `FormField` now complains in
  development rather than rendering it quietly. And the rename to `FormField` had left the doc comments
  citing `Field.vue`, a file that does not exist — the rationale for the API unreachable from every file
  that pointed at it.

### Added

- **An identifier is text and still monospace, and an invalid field now shows it.** Both found by opening
  `/design` in a browser rather than by a test, which is the reason the page exists. The typeface rule is
  about content, not control type: a GTIN is `type="text"` — it has a leading zero and is never arithmetic —
  and so are an SSCC, a lot code and a GS1 element string, but the only monospace control was
  `MeasurementField`, a number input, so every identifier in the rails would have migrated into the prose
  face. `TextField` takes an `identifier` flag, named for the reason rather than the appearance. And
  `invalid` set `aria-invalid` and changed nothing a sighted reader could see; the control's resting border
  is now swapped for `danger-edge`, which is the token that band was measured for. Never the only signal —
  an invalid field still carries its reason in the description beneath it.

- **`/design` catalogues the interface the same way `/rules` catalogues the rule set — generated from the
  same components the app renders, rather than a second description of them that can drift.** It mounts
  `FormField`, `TextField`, `MeasurementField`, `SelectField` and `CheckboxField` directly, and deliberately
  exercises the awkward shapes rather than only the tidy ones: a `MeasurementField` with `labelHidden`, one
  of the seven sites in `UsFoodFormRail.vue` that hide a label without touching its accessible name; an
  invalid field with a live, coloured description mirroring the GTIN field's own two-mutually-exclusive-
  paragraphs shape; and a bare `FormField` wrapping a `range` input with no `v-model` at all, for
  `UpcAFormRail.vue`'s magnification slider. Building it is what found the gap that closed
  below: the three `FormField`-based controls forwarded only the string `description` and dropped a
  `description` slot silently, which is the exact shape the GTIN field needs. It also renders
  all five severities against `severity.ts`'s own `SEVERITY_STYLES`, so nothing here is a second copy of the
  glyphs. No rail has been migrated onto any of these components yet — this page exists specifically so the
  component API meets its hardest consumers before the migration does, not after.

- **The masthead's nav wraps at narrow widths, because a fifth link finally overflowed a budget that had
  no room left in it.** Adding `/design`'s nav link pushed the five-link row to 240px against 189px of
  space beside the wordmark at 375px wide — the four-link row had only 5px to spare, so the fifth ran the
  whole nav 19px past the edge of the viewport instead of shrinking, on every reading route at once, since
  the masthead is shared. `flex-wrap` with `justify-end` lets the row break onto a second line that still
  ends flush with the page's own right gutter, which is what `the-masthead.spec.ts` measures.

- **The three `FormField`-based controls relay a `description` slot instead of swallowing it.** They forwarded
  the string `description` prop only, so `<template #description>` handed to a `TextField` was dropped on
  the floor — no error, no warning, the content simply gone. The one call site that needs the richer shape
  is the GTIN field, whose note is two mutually exclusive live paragraphs sharing an id, and it is in the
  next rail to be migrated. Found by building the catalogue against the awkward variants, which is what the
  catalogue is for.

- **Four controls — `TextField`, `MeasurementField`, `SelectField`, `CheckboxField` — sit on top of `FormField`
  and close four defects measured in a real browser, not inferred from the markup.** `formStyles.ts`'s
  `INPUT` carried `numeric`, IBM Plex Mono with tabular figures, on every text field and all 19 selects
  alike, so "Oat and almond granola" and "Example solvent" rendered in a face built for columns of digits;
  `TextField` and `SelectField` drop it, `MeasurementField` keeps it, unchanged, for the fields the rule was
  written for. A `<select>`'s `padding-right` measured 8px, identical to the left, with the native arrow
  drawn inside that same 8px, so a long option — "Standard — both measurement systems r" — was clipped
  mid-word against the glyph with no ellipsis; `SelectField` turns the native arrow off and draws its own as
  an absolutely-positioned sibling, with 32px reserved ahead of it. A checkbox measured 13×13 in a 16px row,
  under WCAG 2.2 AA's 24×24 target-size floor, with a 0px gap to its own word because those `<label>`s carry
  no class at all; `CheckboxField` is 16px with a 10px gap in a 24px row, `items-start` so a wrapping label
  keeps its box level with the first line rather than the middle of the block, and `accent-notice` — already
  on the six GHS and UPC-A checkboxes and on none of the fourteen US food ones — on all of them. Each control
  wires its model to the element by hand, `:value`/`@input` or `:checked`/`@change` rather than a literal
  `v-model` on the element itself, because Vue's own `v-model` directive reasserts the bound value on every
  update even when nothing is bound — with `defineModel` left unbound, the pattern GHS's "Add a statement"
  select and the ingredient rows both use, that reassertion would silently overwrite a caller's own value.
  No rail has been moved onto any of the four yet.

- **A `FormField` component owns the label/control/description wiring the three form rails were assembling by
  hand, 105 times.** The description renders as a sibling of the `<label>`, addressed by `aria-describedby`,
  never nested inside it — `UsFoodFormRail.vue` nests a forty-word paragraph in the `<label>` today, which
  makes that paragraph part of the field's accessible name, and the new component makes that shape
  unrepresentable rather than merely discouraged. `describedBy` is handed to the control's slot as
  `undefined` whenever there is nothing to describe, so a caller that always binds it never emits a dangling
  reference to an element that was never drawn. The control itself is a scoped slot rather than a prop,
  because not every field is `v-model` — ingredient rows write through an array map with `:value` +
  `@input` — and a `description` slot sits alongside the string prop for the one field, GTIN entry, whose
  help is two mutually exclusive live regions rather than static text. No rail has been moved onto it yet.

- **Each severity now has three tokens rather than one, so structure can stop being carried by hue.** The
  findings rail states four different kinds of thing — a verdict, an element the engine could not draw, a
  check that stood down, and a silence where no provision governs — and with one colour per severity the
  only tool available was hue, so "cannot be checked" borrowed CAUTION's own colour and glyph and read as a
  third finding beneath two warnings. Each severity gains an `edge` for a rule and a `surface` for a wash,
  derived from the existing five by mixing toward `chrome-950` and then measured. They answer to different
  bars and `theme.test.ts` holds all three: an edge clears WCAG 2.2's 3:1 for a graphical object rather than
  4.5:1, and a surface has to carry both body text and its own severity's word. A first draft mixed the
  edges at 0.55, which put `danger-edge` at 2.62 against `chrome-950` — a 2 px rule nobody can see, and it
  would have shipped looking deliberate.

- **The API costs less to abuse and less to use.** Four changes, all of them things a deployment would have
  found the hard way. `express.json`'s ten-megabyte limit was **global**, so every route buffered and parsed
  ten megabytes before anything looked at it — including the audit route's own guards, so a request they were
  about to refuse had already been read in full. It is mounted on `/api/audit` alone now, the one route that
  posts a photograph, and everything else is held to 256 KB, which is far more than a label document has ever
  needed. **The export routes carry an hourly per-client limit**, sixty renders: a PDF render is CPU this
  process has only one of, and unlike the audit route there is no bill to notice the abuse on — the symptom is
  a server that has stopped answering. It is per client and not per process, because an export costs time and
  not money, so one caller going too fast is the whole problem. **Responses are compressed**, with PDFs
  excluded by an explicit filter: PDFKit deflates its content streams already, so gzipping an export spends CPU
  to grow it by a percent.

- **The saved-labels list is paged.** `GET /api/labels` returned every document on every call — an unbounded
  collection scan whose response grew with the number of labels saved. It answers `{ labels, nextBefore? }`
  now, fifty by default and two hundred at most, over a **cursor** rather than a skip: `skip` re-reads and
  discards everything before the offset, which makes the last page of a long list the most expensive one to
  fetch, where a cursor reads from where the previous page stopped. The index moved with the sort — it covered
  `updatedAt` alone, and leaving it there while the sort gained `_id` quietly cost the thing it exists for,
  putting the planner back on a collection scan and an in-memory sort on the very list that had just been made
  cheaper to fetch. The cursor is compound, `(updatedAt, _id)`, and the first version was not — Mongo stores milliseconds,
  labels saved inside one of them tie, and a cursor of `updatedAt < boundary` steps over every neighbour of the
  boundary. Four labels sharing a timestamp came back as two, with the list reporting itself finished. A cursor
  that cannot be read is answered with a 400 rather than ignored, because treating a corrupt one as "start
  again" loops a client over the head of the list with nothing to say why. `listLabels` follows the cursor to
  the end, so the client behaves as it always did while every individual query is bounded; a "load more"
  control is a decision for the view rather than the client, and is in `docs/BACKLOG.md`.

- **A check that could not run says so, instead of saying nothing.** An empty `check` meant four different
  things and only one of them was worth telling somebody, so all four were silent — and silence beside a clean
  report reads as approval. `Rule.declines` is an opt-in second answer: where a rule stands down because the
  label has not stated a fact somebody could state, it now says which fact, under which provision, and what to
  do about it. `declinedChecks` is a sibling of `runRules` rather than a widening of it, so no existing caller
  changed. **Three rules opt in and most should not**: a Digital Link nobody configured is a feature not used,
  an element the engine could not draw is already reported as a layout omission, and a symbology with no
  verified quiet-zone figure is a permanent limit of this tool that belongs in `docs/WHAT-IS-NOT-CHECKED.md`
  rather than in a rail where it would send a user hunting for a field that does not exist. The rail shows them
  in **their own block**, apart from "cannot be checked" — that one names ink the engine could not lay down,
  this names questions nobody answered, and the limits document tells readers they are different things.
  `us-food/dual-column-required` was the rule that made this worth building: it is the only one that reports a
  label for omitting a required display, and until this release it was silent on any label that had not stated
  a reference amount, which was all of them. **The audit path is where it bites hardest** — a photograph yields
  H-codes and pictograms and never a hazard classification, so both rules that read one stand down on almost
  every reading. Two invariants are asserted across every fixture: a rule cannot both judge and stand down, and
  every decline carries a reason, a title and a citation.

- **The rule that reports a missing second column can finally fire in the browser.** `us-food/dual-column-required`
  is the one rule in the set that reports a label for *omitting* a required display, and it was silent on every
  label built in the editor — not because those labels were compliant, but because the four facts it reads had
  no way in. 21 CFR 101.9(b)(12)(i) makes a second column mandatory for a package holding 200 to 300 percent of
  its reference amount and sold individually, and (b)(2)(i)(D) does the same where an individual unit is in that
  band; the type and the API schema carried the reference amount, the package content, the unit content and
  "packaged and sold individually" all along, and only the rail did not. It takes all four now. **A blank stays
  a blank**: each clears its key rather than writing a zero, because §101.12(b)'s reference amounts are not
  carried here and a figure nobody stated is a question this tool has not asked rather than one it answered.
  The reference amount's three parts travel together, so clearing the figure removes the record instead of
  leaving a category claiming a row of a table with no amount against it. And "packaged and sold individually"
  is a three-state control rather than a checkbox — a checkbox can say yes or say nothing, and saying nothing is
  the state that left the duty unanswerable, where "no" is a real answer that takes the duty away. **A zero is
  refused rather than stored**, in the rail and again in the engine: `inBand` cannot divide by it and already
  declined, but the question still counted as asked, so a label declaring a reference amount of 0 read as
  having satisfied (b)(12)(i) — an answer nobody gave. Found by review, along with a unit chosen before the
  figure was typed being silently replaced by the default. A second review round found three more, two of
  them material: a saved label's unit and category were reset to the defaults when its figure was retyped,
  because the record has to be removed and rebuilt and nothing held what it carried; and **the two (b)(12)(i)
  exemptions had no inputs either**, so a raw commodity or a varied-weight package sitting in the band was
  reported for omitting a column the regulation excuses it from, with no way for the label to say so — a false
  positive nobody could argue with, which is the other side of the gap this change set out to close. The rail
  takes both now, and a stated "not sold individually" is treated as the answer it is rather than as a question
  still unasked.

- **A user reading a clean report can now find out what it did not cover.** `docs/WHAT-IS-NOT-CHECKED.md` is
  the first reader-facing document in this repository, and it exists because the alternative is worse: a report
  with nothing in it and no way to tell whether the label is sound or whether nobody looked. Ten limits,
  each checked against the code as it was written and then checked again by an agent reading the document
  against the source — which found seven claims that did not hold, three of them material. The document had
  promised that a check which cannot answer says so in the report; it does not, because a rule short of data
  produces nothing at all, and the "cannot be checked" block lists elements the engine could not *draw*, which
  is a different thing. It had warned about weak passes on four unverified barcode symbologies, where no pass is
  issued for them and none can be drawn anyway — while omitting the barcode limit that does bite, that
  overprinting is reported and not judged. And it had said rules only judge ink this tool laid down, which is
  untrue of the five passes that are questions about the document. §101.12(b)'s reference amounts were missing
  altogether, and they matter: a wrong one silently invalidates the serving size and the mandatory-second-column
  conclusions resting on it. The largest is that nutrition claims are not modelled — 21 CFR 101.13 and 101.14 have no representation
  here, so every 101.9(j) exemption this tool clears leaves its "bears no nutrition claims ... on the label or
  in labeling or advertising" condition unevaluated, and the (c)(2)(i), (c)(3), (c)(6)(ii) and (c)(6)(iii) relaxations
  go unapplied. That condition reaches past the label to material this tool will never see, which is why it is
  scope rather than backlog. The rest: the Nutrition Facts footnote, which is looked up rather than supplied and
  so cannot be got wrong, along with the calorie-free variant that claims-modelling would be needed to reach;
  101.3(b) and (d), three clauses of which state nothing measurable or are satisfied by construction; the
  allergen advisory's deliberate over-strictness, which is a false *warning* by design and never a false
  clearance; hazard classification, which the GHS pictogram checks need and no label carries; quiet zones, which
  are verified for six symbologies and fall back to the general 7X minimum for four; and the single-typeface
  assumption behind type-size measurement, exact today and recorded because it will not always be. The
  "% Daily Value*" heading on a two-column panel is listed as an open question rather than a limitation — FDA's
  sample displays are illustrations, and this project does not let an illustration create a requirement, so the
  honest statement is that nobody has read the source yet. Linked from the README's documentation table and
  from the "Nothing unverifiable ships" paragraph that makes the same argument.

- **The audit route costs something to call, and now says so.** `POST /api/audit/ghs` reaches a paid vision API
  on a key the server holds, and nothing in its request path asked anything of the caller — no authentication,
  no quota, no ceiling of any kind beyond the 8 MB one on the photograph itself. The cost of that is not a slow
  server; it is somebody else's bill, run up quietly, because nothing about a spent quota looks like an incident
  until the invoice arrives. Two quotas now stand in front of it, and they answer different questions in
  different units. Twenty **requests** per client per hour asks whether one caller is going too fast — a person
  auditing labels by hand takes minutes over each photograph, so that is generous for the work and useless for
  a script. Two hundred **calls** per process per day asks what this deployment can lose whatever the traffic
  looks like, and it is counted at the moment the vision API is called rather than at the door, because it is a
  budget denominated in money: a malformed body, an oversized image or a request to a server with no key
  configured costs nothing and draws down nothing, while a reading the model declines costs the same as one it
  completes and is counted. The daily figure is also the only one that still holds when client addresses cannot
  be told apart, which is the usual case behind a proxy nobody configured for. **An optional `AUDIT_API_KEY` shuts the route outright**, required
  the moment it is set, because a key checked only when the caller offers one is not a key. It is not
  authentication and is not offered as any: the client is served from this same origin, so a key a browser could
  send is a key everyone who loads the page can read. It shuts the route to everything *except* a browser, which
  is what a private deployment wants and a public one cannot have. The key is checked before the day is drawn on, so a caller
  without one cannot spend the deployment's budget and lock out the people who have it; a wrong key is charged
  to the guesser's own hourly bucket instead, which is where a cost belongs. **"Spends nothing" means no vision
  call**: `express.json` has already buffered and parsed the body by the time any of this runs, so these guards
  bound the bill rather than the memory, and the request-size half of that is still the 10 mb body limit's job. `TRUST_PROXY_HOPS` decides who to believe about a client's address and is off unless stated: left
  alone behind a load balancer the per-client quota becomes one bucket shared by the world, which is blunt but
  errs towards refusing, where `trust proxy: true` would let a caller forge `X-Forwarded-For` and mint a fresh
  quota per request. The quotas are stated by `server.ts` rather than defaulted inside `createApp`, which builds
  the same application every time it is called; a test that is not about them passes `false`.

Phase 7, stage 3 — the engine judges. Everything before this was reading and confirming; `/audit` now runs the
rule set over the confirmed document and shows what `rules/` says about it, which completes the phase.

- **Every finding comes from `rules/`, and there is no second source of them.** The report lays the confirmed
  document out and hands it to `runRules` — the same call the editor makes. Nothing on this path authors a
  verdict, a citation or a severity. On the sample label that means the Article 20(3) conflict it was built to
  carry, reported by a rule written in phase 4, with the CLP reference that rule declares.
- **The report says what it did not judge, above the findings rather than beneath them.** Three things are
  true of every audit this build produces and each would mislead if it sat in a list looking like a finding.
  The engine judges a label rebuilt from what was confirmed, not the photograph. Every GHS pictogram glyph is
  a layout omission here, because the Annex V artwork was never verified, so the "cannot be checked" block is
  populated on every audit that has pictograms. And under `us-osha` no statement code has verified text at
  all.
- **A rule that cleared because its field was never confirmed has not cleared.** Decline to confirm the signal
  words and `ghs/signal-word-precedence` says *nothing* — the conflict finding simply disappears, leaving one
  fewer check and no reason for it. That is a false clearance produced by the interface rather than by a rule,
  which is the shape this project keeps finding, so the report names every field that was read and left alone.
- **An incomplete document is not a failed audit.** The report waits for a market, a confirmed product
  identifier, a package capacity and a measured label before it says anything. Without the measurements the
  engine is handed a stock of zero and refuses it, correctly — and telling somebody halfway through a form
  that their label cannot be drawn is blaming them for not having finished.
- **The confirmed label opens in the editor, unsaved.** Saving and naming stay the editor's act; a second way
  to write a record is a second place for the rules about writing one to be got wrong. It arrives dirty, so
  both leave guards stay awake over work somebody did with a camera in their hand.

### Fixed

- **The canvas opened at 100% at every width, so a food label did not fit a phone.** A 120mm US food label
  is 453 CSS pixels; below 1024px the editor opens on the Preview pane by design, so the first thing a
  phone showed was a label clipped off both edges. The zoom now opens on Fit. The existing responsive test
  could not see it: it asserts the document does not scroll sideways, and the overflow was inside the pane.

  **`preview == print` is now asserted at the default zoom**, which nothing did before. Review read Fit's
  `maxWidth` of `widthMm * 4` px against a real 3.7795 px per millimetre and concluded the desktop preview
  must open at 106% of true scale. It does not: the clamp is always above the SVG's own intrinsic width, so
  it never binds, and `width: 100%` is what does the shrinking. Measured at 1440, a 120 mm label draws
  453.55 px against a true 453.54. The finding was an inference from the arithmetic rather than from
  running it, so the code keeps the cap and gains the measurement that settles it.

- **`/audit`'s masthead spanned the window instead of the page.** `SiteHeader` sat outside `PAGE_INNER`
  there and inside it on every other route, so the audit masthead had neither the page's horizontal padding
  nor its maximum width — it was misaligned with its own content, and "Editor" was clipped by the window
  edge at 375px and at 1440px alike. `e2e/the-masthead.spec.ts` now asserts fit and alignment on all four
  reading routes at both widths.

- **The saved-labels error said "failed" in red and nowhere else.** It now carries the word as well as the
  colour. It deliberately borrows none of the ANSI severity vocabulary — a failed request is not a
  compliance finding and must not read as one.

- **Two colour classes in the saved-labels view named tokens that do not exist.** `text-danger-300` and
  `border-danger-600` generated no CSS rule, because `main.css` declares a flat `--color-danger` and no
  scale, so the list's error message and its delete button rendered in inherited body colour. A test now
  reads every `--color-*` out of `main.css`, derives the token families from them, and asserts that every
  colour utility naming one of those families names a token that exists — so what is closed is the class of
  defect rather than the instance. It reads test files too, because the reason this shipped is that a test
  selected the delete button by a class that styles nothing.

- **A column no provision governs draws no finding.** `us-food/dual-column-form` reported an incomplete or
  unseparated second column as a **violation citing 21 CFR 101.9(e)**, while explaining in the same message
  that no subparagraph of (e) reached it. Read again on 2026-09-18, (e) opens "Nutrition information **may** be
  presented for" four things and then says "When **such** dual labeling is provided, equal prominence shall be
  given … Information shall be presented in a format consistent with paragraph (d) … except that" — every
  `shall` in (e) hangs off that "such". A per-container column is none of the four, so (e) reaches it only
  where (b)(12)(i) or (b)(2)(i)(D) compels it and (e)(6) supplies the format. Where neither does, **nothing in
  101.9 governs the column's form.** Lowering the finding to an advisory would have kept the contradiction and
  only made it quieter: `Finding.citation` is required, so every finding names a provision, and naming one that
  does not apply is the defect this project treats most seriously. There being no provision, there is no
  finding — and `docs/WHAT-IS-NOT-CHECKED.md` says so where a reader can act on knowing it.
  `us-food/protein-percent` stops asking the same column for a percentage, for the same reason: (c)(7)(i)
  requires the food's protein percentage and the first column carries it, while that *each* column carry one is
  (e)'s requirement. **Where the label says nothing about what its second column counts**, which subparagraph
  applies cannot be told — four of the seven bases are dual labeling (e) governs and three are not — so the
  rule declines and asks, rather than reporting under (e) on an assumption. The consequence worth knowing: the
  editor seeds a per-container column and collects no reference amount, so a browser-built dual column is
  governed by nothing until those facts are stated, and the report says which to supply. Two silences are kept
  apart: a label that has not said enough to decide gets a "check did not run" entry naming the fields, and one
  that has said enough and owes nothing hears nothing, because there is no question outstanding. **The
  judge-or-stand-down invariant is enforced in the registry now** rather than asked of each rule — it was
  stated in `Rule.declines` and asserted across the fixtures, and `us-food/protein-percent` broke it anyway
  because no fixture reached the shape, producing a report that said a check passed and did not run.

- **A second column is not the second column.** `us-food/dual-column-required` cleared any label that drew a
  second column, whatever that column counted — so a package owing a per-unit column under 21 CFR
  101.9(b)(2)(i)(D) and drawing a per-container one was certified compliant with a requirement it had not met.
  Both provisions name what their column must carry, which is the point the rule was missing: (b)(12)(i) asks
  for one "that lists the quantitative amounts and percent Daily Values **for the entire package**", and
  (b)(2)(i)(D) for one "**per individual unit**" (read from the eCFR on 2026-09-18). The rule now compares what
  the label says its second column counts against what the package is owed, and reports the required column
  absent where they differ. **Where the label says nothing about what the column counts**, neither answer is
  available — reporting it absent would be a false positive and clearing it would certify a column this engine
  cannot identify — so a new advisory, `FDA_DUAL_COLUMN_BASIS_UNCONFIRMED`, says what could not be confirmed
  and what to state. Found by the review of PR #43, which noticed the pass contradicting a sibling rule's
  finding on the same label; the contradiction was worked around then and the pass left wrong. **A package can
  owe both columns at once** — one in the band whose individual unit is also in it — and this document model
  holds a single basis and a single set of second amounts, so no label it can express satisfies both. The check
  asks which owed columns are *not* on the label rather than whether the one drawn is among those owed, which
  is the difference between reporting every such package and certifying every one of them. The first version of
  this fix did the latter, and review caught it. A second review pass found three more: the finding named and
  cited the column the *duty* reported rather than the one actually absent, so a label short a per-unit column
  was told about it under (b)(12)(i); a package owing two columns with no basis stated was deferred to the
  advisory when one is provably missing whatever the unstated column counts; and the off-label (j)(14) branch
  reported "carries one column" on information that declares two, only one of them wrong.

- **Both GS1 rules cite a release and a section, and `symbol.ts` is re-read against the current one.**
  `gs1/gtin-check-digit` cited "GS1 General Specifications — check digit calculation" with no release and no
  section, and `gs1/digital-link` cited "GS1 Digital Link URI Syntax" with no release at all — unverifiable
  rather than shown wrong, which this project treats as the same thing, because a later reader cannot re-check
  either against a paragraph. Both sources were fetched on 2026-09-17. The check digit is **General
  Specifications 26.0 §7.9.1** with its table 7-8, whose multiplier row is anchored at the right so the digit
  beside the check digit is always weighted 3; page 544 was read as a rendered image rather than a text
  extract, which is what this project requires of anything transcribed from a PDF. The Digital Link is **URI
  Syntax 1.7.0 §4**, which §2 names as the conformance section — "the core of this standard is expressed using
  ABNF grammar in section 4 such that conformance can be determined with certainty" — and the convenience-alphas
  finding moves from a bare "1.3.0" to **§4.1 of the release in force**, which both names the removal and dates
  it. `geometry/symbol.ts` was re-read in the same commit so the repository does not quote two releases of one
  standard: every figure in it was unchanged and every quotation still matches word for word, but three tables
  had been recorded as "figure 5.x-1" where the standard numbers them 5-11, 5-12 and 5-44. Two things the
  reading turned up and neither is a defect: the standard gives two different deprecation releases for the
  alphas, §4.1 saying 1.2 and the change log saying 1.2.0, which is now written down rather than chosen
  between; and URI Syntax 1.4.0's 14-digit GTIN requirement was already met by `normaliseToGtin14`, though the
  docblock example showing it used the removed `/gtin/` alpha.

- **(e)(6) is cited only for the columns it reaches.** 21 CFR 101.9(e)(6), read from the eCFR on 2026-09-17,
  opens "When dual labeling is presented for a food on a per serving basis and per container basis **as required
  in paragraph (b)(12)(i)** of this section or on a per serving basis and per unit basis **as required in
  paragraph (b)(2)(i)(D)**". That is a predicate, not a description, and every per-container and per-unit
  finding was citing it whether or not the label was obliged to carry the column — so a package that chose to
  declare a second column was sent to a paragraph whose condition it does not meet. `dualColumnDuty` now reports
  every basis actually required rather than only the first, because the question is per-provision: a per-unit
  column is (e)(6)'s business only where (b)(2)(i)(D) required a per-unit column, and a label can owe both. The
  paragraph tables consult it, and where (e)(6) does not reach, `us-food/dual-column-form` and
  `us-food/protein-percent` fall back to the citation each declares — (e) and (c)(7)(i) — which is the path a
  label stating no basis already took. **The message says where the label stands against each provision
  separately**, because the reasons read alike in a citation and are nothing alike to act on: no basis stated;
  the facts the provision turns on not all stated, so the question has not been asked; an exemption, which is
  named; a column owed on the *other* basis, which is named too; and only then a column genuinely carried by
  choice. "Voluntary" claims the user chose to add the column, and it took two review passes to stop asserting
  it where nothing of the sort was known — first on a label with no reference amount, then on one that stated
  the amount but not the package content or whether it is sold individually, which is every label the editor
  builds. (b)(12)(i) turns on three facts, not one, so the standing is computed per provision rather than from
  a single flag. **`FDA_DUAL_COLUMN_MET` now claims only what its own rule measured**, which is that a second
  column is printed — it said the panel "carries the second column (b)(12)(i) requires", a claim about content,
  and the (e)(6) fix made it reachable on documents whose second column declares one nutrient of fourteen. The
  mandate rule asks whether a column is present; what it must carry is (e)'s question and the form rule's. The
  fixtures behind those citations were made to add up while this was being written: a 100 g package is 2.5
  servings of 40 g and 250 percent of a 40 g reference amount, where the figures had said a 55 g package on a
  panel declaring eight servings of 40 g. Nothing cross-checked the two, so a test now does. **No substitute
  citation was
  invented for the voluntary case**: nothing in (e) covers it, its opening reaching only forms, combinations,
  "different units" and RDI groups; the one paragraph that contemplates a voluntary second column is (b)(6),
  and the column (b)(6) permits sits on the other side of the panel and counts a household measure, so it is
  not the column a label declaring per-container is describing. The three dual-column fixtures now state the
  facts that make their column mandatory, which is what an (e)(6) expectation has to rest on, and closes one of
  the pass codes no fixture reached.

- **A second column may state its own percent Daily Values.** 101.9(e)(2), (e)(3) and (e)(6) each present the
  (d)(7)(ii) percentages in every column a panel declares, and only the first column could state one: the second
  derived every figure, and `printedPercentDailyValue` derives none for protein. So a food for children 1 through 3,
  whose protein percentage (c)(7)(i) requires, could not comply on a dual-column panel at all, and its label was
  reported with nothing in the editor able to fix it. `columns.secondPercentDv` now states them, the panel prints
  what is stated in place of what it derives, and `us-food/nutrition-percent-dv` judges both columns against their
  own figures — the second against its `secondAmounts`, declared and unrounded as the first is judged against its
  own two bases. A stated second-column figure that does not match is reported as the first is, saying which column
  it is in; and the pass no longer counts one column's percentages while the other's go unread. An egg carton, which draws no panel, is asked for the second column
  its information declares, where that column declares a protein amount — a column declaring none is an incomplete
  column, which the form rule reports, as it does on a panel the engine draws. The rule asks the layout, row by row, which cells each column drew before reading any of those figures: two reviews of the change found it reading them from the
  document, so a panel whose mode went back to single was judged on the figures it kept, and a nutrient left out of
  `order`, which draws no cell in either column, had its stated figure counted in the pass — each certifying a
  percentage nothing printed. A percentage stated for a nutrient the second column gives no amount
  for, for Calories, or on a panel that draws a single column, is recorded as a layout omission rather than dropped,
  as a second-column Calories amount already was. The API carries the field to the export, and the editor takes
  it beside the first column's printed figures, so a toddler food on a dual-column panel can be made compliant in the
  browser.

- **A dual-column finding cites the paragraph for what its second column counts.** 21 CFR 101.9(e), read from the
  eCFR on 2026-09-17, sets the columns out in three subparagraphs, each naming the dual labeling it reaches:
  (e)(2) for the form as packaged "and for any other form", (e)(3) for forms, combinations, "different units, or
  ... two or more groups for which RDIs are established", and (e)(6) for "a per serving basis and per container
  basis as required in paragraph (b)(12)(i)" or per unit under (b)(2)(i)(D). `us-food/dual-column-form` cited
  (e)(2) for every incomplete column and (e)(3) for every unseparated pair, whichever the label declared — wrong
  for the column the engine most often draws, since the editor seeds per container and (b)(12)(i) makes it
  mandatory between 200 and 300 percent of the reference amount. Both findings now choose by `columns.basis`,
  from one table shared with `us-food/protein-percent`, which had the same table of its own. A label that states
  no basis names no subparagraph, so its findings cite (e) itself and say why. The two fixtures and the editor
  test that pinned the old references declare per-container columns and now expect (e)(6). The findings and their
  reasoning are unchanged; only the paragraph each cites is. The table carries references rather than citations, so
  each rule titles them for what it measures — the quantities and lines on one, the percentages on the other — which
  is what the `/rules` catalogue shows; and the messages are asserted beside the citations, the review of the PR
  having found the prose free to name a paragraph its own citation contradicted. The references are a union type, so a rule
  whose table of titles misses one fails the build rather than the label. That (e)(6)'s words reach only the columns
  (b)(12)(i) and (b)(2)(i)(D) require, not a voluntary one, is recorded in `docs/BACKLOG.md`.

- **A food for children 1 through 3 must print its protein percentage.** 21 CFR 101.9(c)(7)(i), read from the eCFR on
  2026-09-17: a protein percentage "may be placed on the label, except that such a statement shall be given if a
  protein claim is made for the product, or if the product is represented or purported to be specifically for
  infants through 12 months or children 1 through 3 years of age". The percentage rule leaves protein alone and the
  panel prints none unless one is stated, which is right for every food the permission covers, and nothing asked
  it of the food where the verb is *shall*. A new rule, `us-food/protein-percent`, reads the printed protein row of
  a panel declared for children 1 through 3. A row with no percentage is `FDA_PROTEIN_PERCENT_MISSING`, and its
  fixture is that panel with its other percentages worked against the children's Daily Values. A printed one
  passes, naming the row, and is withheld where the panel did not print in full. On a dual-column panel it is asked
  of every column, because the percent Daily Value is presented in each: (e)(2) for forms and combinations, (e)(3)
  for units and RDI groups, (e)(6) for per-serving beside per-container or per-unit columns, and (c)(7)(i) itself
  where no basis is stated. The review of this change found it passing on the first column's "5g 38%" beside a second
  column's "5g", and the review of the PR found every basis cited to (e)(2). A second column cannot state a protein
  percentage yet, so a toddler food on a dual-column panel is reported, which `docs/BACKLOG.md` records. An egg carton's information is
  asked of its declared figures, since no panel is drawn. The value is not judged: (c)(7)(ii) corrects it by a
  protein digestibility score no label carries. A protein claim, the other trigger, is not modelled. The editor
  already takes a stated percentage among its printed figures, and its note now says so.

- **A food for children 1 through 3 is labelled against their Daily Values.** 21 CFR 101.9(c)(8)(i), read from
  the eCFR on 2026-09-17: foods "represented or purported to be specifically for ... children 1 through 3 years ...
  shall use the RDIs that are specified for the intended group". The nutrient table carried the adult column of the
  (c)(8)(iv) and (c)(9) tables alone, and nothing could say whom a food was for. The panel now declares
  `representedFor`, and the table carries the "Children 1 through 3 years" column of both, taken from the eCFR's
  HTML and checked against its versioner XML, whose markup keeps the footnote markers apart from the figures: fat 39
  g, saturated fat 10 g, cholesterol 300 mg, sodium 1,500 mg, total carbohydrate 150 g, dietary fiber 14 g, added
  sugars 25 g, protein 13 g, vitamin D 15 mcg, calcium 700 mg, iron 7 mg and potassium 3,000 mg. The engine derives
  percentages against the declared population, the percentage rule judges against the same one, the API
  carries the field to the export, and the editor declares it with a picker under the serving fields. The review of the change found the API stripping it, which would have printed
  adult percentages in the PDF beside toddler ones in the preview. The population
  is a required argument everywhere a percentage is computed, so a new caller cannot fall back to the adult values
  unnoticed. On the conformant panel declared for toddlers, eight of its eleven stated percentages are now reported
  wrong, and 3 g of fat prints as 8 percent rather than 4. The footnote follows the population too: (d)(9) says a
  toddler food's "second sentence of the footnote shall substitute '1,000 calories' for '2,000 calories'", and both
  places the panel draws a footnote now look it up by population. The small-package displays keep the full footnote
  for such a food, because (j)(13)(i) excuses the footnote (d)(9) requires and not the one (j)(5)(iii) requires; the
  high review of the PR found the abbreviation printed in its place. The toddler wording is pinned by a test against the footnote (j)(5)(iii)
  states whole. No rule judges the footnote, because the engine always draws it from the table and no label document
  can make it wrong, which is the reason `docs/BACKLOG.md` records. A toddler food's protein percentage, which
  (c)(7)(i) says "shall be given", is not required by any rule, and is recorded there too. Infants through 12 months are not carried.

- **A "Contains" statement no longer drops an allergen it cannot name without saying so.** Tree nuts, fish and
  crustacean shellfish are declared by their specific type under §403(w)(2), and an ingredient stating none gives
  the statement nothing to print for it. The engine printed nothing for such an ingredient and recorded nothing.
  With `containsStatement: ['tree-nuts']` and a "praline" carrying tree nuts with no type, no Contains statement
  was drawn and the layout's omissions were empty. `FDA_ALLERGEN_SOURCE_NOT_SPECIFIC` still reported the
  ingredient, so no pass was false, but a declared element left the artwork with no trace. The engine now records
  a detail omission naming each ingredient it could not name. Beside an ingredient that does name its nut, the
  statement still prints for that one, "Contains: almonds.", and the omission now withholds two passes that
  label used to receive: the Contains type size and 101.2(c)'s panel-wide type size. It also raises the
  advisory `FDA_ALLERGEN_DECLARATION_UNCONFIRMED` for an allergen declared only in that statement, though it printed
  whole, because the allergen rule cannot tell which part of the statement an omission affects. That over-firing was
  already recorded in `docs/BACKLOG.md`, the review of this change found this case of it, and a test pins it. Nothing is recorded where
  every ingredient names its source.

- **An egg carton claiming 101.9(j)(14) keeps its nutrition information, and the outer carton draws none of it.**
  (j)(14), read from the eCFR on 2026-09-17: "Shell eggs packaged in a carton that has a top lid designed to
  conform to the shape of the eggs are exempt from outer carton label requirements where the required nutrition
  information is clearly presented immediately beneath the carton lid or in an insert that can be clearly seen when
  the carton is opened." The information is relocated, not excused, and this engine draws neither the underside of
  a lid nor an insert, so a pass saying no panel was required would have certified information nothing printed. A
  draft of the exemption work offered it on that reading and its review caught it. It is offered now on the other
  one. The label declares where the information is presented and keeps its `nutritionFacts`. The engine draws no
  panel on the outer carton and records that as a detail omission, so the carton still exports. A carton declaring
  no nutrition information is `FDA_NUTRITION_MISSING` under (j)(14), and one missing a mandatory nutrient is
  reported as any panel is. The order, rounding and percentage rules still report every wrong figure, and the
  omission withholds every pass that says the panel printed its figures correctly: on the conformant label the
  completeness, order, rounding, percentage and serving-size passes all go, leaving only the exemption's own pass
  on the principal display panel. A second column the package owes under (b)(12)(i) is still required, judged on the figures declared
  for it since no panel is drawn to read it from, and a declared one is not certified. The first cut returned
  nothing either way, and the review of that commit caught it excusing the column. Not checked: that the lid conforms to the eggs, that the information is clearly presented where it
  is declared to be, and how it is laid out there, including whether a declared second column states every
  figure the first does.

- **A unit container claiming 101.9(j)(15) bears the statement (iii) requires, at the size it sets.** (j)(15)
  exempts the unit containers of a multiunit retail package on three conditions, read from the eCFR on
  2026-09-17: that the package's labeling "contains all nutrition information in accordance with the
  requirements of this section", that the units are "securely enclosed within and not intended to be separated
  from the retail package under conditions of retail sale", and that "each unit container is labeled with the
  statement 'This Unit Not Labeled For Retail Sale' in type size not less than 1/16-inch in height", where "the
  word 'individual' may be used in lieu of or immediately preceding the word 'Retail'". Only the third is on
  this label, and nothing printed or measured it, so the exemption was not offered. It is now: the label
  declares which of the three wordings the unit bears; the engine prints that wording from
  `fda/unitContainerStatement.ts` — the regulation's words, looked up and never typed, so a paraphrase cannot
  be claimed — where the panel would sit; and the rule reads the printed statement back from the layout rather
  than from the claim. A statement the engine did not draw, or whose text is not the wording claimed, is
  `FDA_NUTRITION_MISSING` under (iii); one under 1/16 inch is `FDA_UNIT_CONTAINER_STATEMENT_TOO_SMALL`,
  blocking as the missing contact line is, since it is the condition the exemption stands on — the fixture sets
  it at 2 mm of em, whose lowercase "o" stands 1.08 mm against the 1.59 mm floor; and the pass names the printed
  statement, so one that ran off the label withholds it. (iii) names no letter to measure, so the height is
  taken on the basis 101.2(c) incorporates from 101.7(h)(2) for the same panel, and the 101.2(c) rule leaves this
  element to (iii) so that one dimension is not reported twice. The review of this change asked whether "type
  size not less than 1/16-inch in height" meant the point size, which would allow 4.5 point. Part 101 says
  "point" where it means the em, and 101.2 itself calls its "letters and/or numbers" floor "a type size of 1/16
  inch in height", so it is read as a letter height. A statement printed in words other than those claimed is
  outlined on the canvas, rather than the panel it sits on. The two conditions on the outer package are not
  checked, and the exception for units that "bear no labeling at all" is not reachable here, since this project
  exists to draw the label being judged.

- **The small-package display route no longer trusts an area the label and its panel contradict.** 101.9(j)(13)(ii)(A)
  lets a package with "less than 12 square inches" available to bear labeling — or 40 or less, where its shape
  cannot take a vertical column — use the tabular or linear display, and three things follow from that route:
  the format entitlement; the display chosen, which lowers the Calories numeral from 22 point to 14 and the
  servings statement from 10 to 9; and the (b)(12)(i)(A) exemption from a mandatory second column, for
  "products that meet the requirements to use" that display. All three read the declared area alone. On
  `US_FOOD_CONFORMANT`'s 120 × 240 mm label, whose panel is also 44.64 in², typing 5 in² returned
  `FDA_NUTRITION_FORMAT_MET`, drew the Calories numeral at 14 point and cleared it, and returned
  `FDA_DUAL_COLUMN_EXEMPT` on a package the second column was mandatory for — a `document` pass, which no
  omission would ever withhold. The label and its principal display panel are floors under that surface, as the
  (j)(13)(i) exemption already treats them, so one helper, `labelingSurfaceFloor`, gives the larger of the two,
  and the entitlement lets it overrule a smaller declared figure and says so in the finding. The engine passes it
  to the display choice and the type-size, format and dual-column rules compute it the same way, so the drawing
  and its judgement cannot pick different displays for one package; the (j)(13)(i) exemption uses it too. The
  tests and the sweep's permission document that declared small areas on the full-size label now use small labels
  and containers, and each keeps a case on the large label asserting the route is refused.

- **An assortment claiming § 101.100(a)(1) must bear a statement naming what may be present.** (a)(1) exempts
  an assortment "with respect to any ingredient that is not common to all packages", "on the condition that the
  label shall bear, in conjunction with the names of such ingredients as are common to all packages, a
  statement … indicating by name other ingredients which may be present". It was unreachable before the
  paragraph was recorded — the exempt path required an empty list, and an assortment lists its common
  ingredients — and unchecked, so it was not offered. It is now: the label declares the statement, typed as it
  should print, and the names it must carry. The common ingredients are listed and judged by the ordinary list
  rule, and where no ingredient is common to all packages only the statement is owed — the plan for this change would have reported it instead, and re-reading the paragraph reversed that. A claim with no statement is
  `FDA_ASSORTMENT_STATEMENT_MISSING`; one that does not name every declared ingredient as a word of its own, or declares none, is `FDA_ASSORTMENT_STATEMENT_INCOMPLETE` — matched as a bare substring, "egg" was found in "eggplant" until the review of this change; the pass names the printed statement. It is drawn as its own element
  after the list and any "Contains" statement, for two reasons: placed between them it would part the two
  §403(w)(1)(A) wants adjacent, and folded into the list's text a name in it — "may also contain almonds" —
  would have satisfied (w)(1)(B)(ii)'s "appears elsewhere in the ingredient list" for an allergen the list never
  declared. A test pins that it does not. Whether the variations occur in good packing practice, whether the
  names are all the others, and whether the statement is informative and not misleading are not judged.

- **A small package claiming 101.9(j)(13)(i) must bear the line (A) requires, and qualify by area.** The
  exemption covers packages "that have a total surface area available to bear labeling of less than 12 square
  inches", and (A) says the manufacturer, packer or distributor "shall provide on the label of packages that
  qualify for and use this exemption an address or telephone number that a consumer can use to obtain the
  required nutrition information". Neither was checked, so the exemption was not offered. It is now: the label
  declares the package's area and the line, typed as it should print, and the engine prints it where the panel
  would sit. The rule refuses the exemption for 12 in² or more — the missing panel then reported blocking under (j)(13)(i) — and where the label or the package's principal display panel is itself 12 in² or more, whatever area is typed, since a package bears at least the labeling on it and that panel is part of its surface (the PR's review found the first fixtures declaring 11.5 in² on a 44.6 in² label, and then on a 44.6 in² panel); and for a blank area or one of zero or less, which reads as not shown to qualify — a review caught 0 clearing it; it reports a claim
  with no line as `FDA_NUTRITION_CONTACT_MISSING`; and its pass names the printed line, so a line that ran off
  the label withholds it. The manufacturer's 101.5 address does not stand in for the line: the regulation does
  not settle that it would, and FDA's own sample prints a dedicated one. What the line says is not judged, and
  101.9 sets no size for it, so its element sits outside the nutrition panel's `food-nutrition-` prefix and
  answers to 101.2(c)'s 1/16 inch floor. The editor seeds no area, because any figure it chose would grant the
  exemption to a package nobody measured.

- **An exemption from ingredient or nutrition labelling is claimed by its paragraph, not by a checkbox.**
  `ingredientsExempt` and `nutritionFactsExempt` were booleans, so the passes they earned could name only
  § 101.100 and 101.9(j) as a whole and say that which exemption applied was not checked — and no rule could ever
  ask what an exemption requires the label to bear, because nothing recorded which one it was. Both regulations
  were re-read from the eCFR for this, and neither exempts by a single switch: § 101.100(a)'s three limbs differ in
  kind, and 101.9(j)'s eighteen paragraphs mix conditions on the label with facts about the business, the food
  and the retail display. The label now records `ingredientsExemption` and `nutritionExemption`, each a `kind`
  naming one paragraph; the editor's two checkboxes became pickers; and each pass cites its own paragraph and
  says what of it goes unchecked — for most of 101.9(j), that the label bears no nutrition claims, which this
  project does not model. Only exemptions whose remaining conditions lie off the label or in that claims gap are
  offered: § 101.100(a)(2) and ten 101.9(j) paragraphs, among them (j)(8)'s medical foods and (j)(11)(ii)'s custom
  processed fish and game, which a first draft wrongly listed as not exemptions at all. The (a)(1) assortment and
  the (j)(13)(i) small package each put a statement on the label and arrive with the checks for them; (j)(15)'s
  unit container and (j)(14)'s egg carton, whose nutrition
  information moves beneath the lid rather than going away, followed on `feat/egg-carton-and-unit-container`,
  above. A draft had offered (j)(14) as though it excused the panel, and its review caught it. A label saved with a bare flag still opens and exports, keeps its missing
  list or panel excused, and gets an advisory asking which paragraph it claims instead of a pass. Picking one in
  the editor clears the old flag. The API refuses a kind label-core does not name.

- **The small-package placement exemption is granted only on the condition 101.7(f) sets.** The proviso
  excuses a package of 5 in² or less from the bottom-30 percent placement "when the declaration of net quantity
  of contents meets the other requirements of this part", and `us-food/net-quantity-placement` quoted it and
  then granted the exemption on panel area alone. So a declaration too small for 101.7(i) was reported too
  small and exempt at once, a crowded one crowded and exempt — which a test asserted, on
  `US_FOOD_SMALL_PANEL` — and a blank inch-pound declaration exempt beside the blocking finding that the panel
  bore none. The rule now asks the presence, type-size and separation rules for their verdict on the same
  declaration and grants the exemption only when all three cleared it. Where they did not, the placement
  requirement applies and is judged like any other package's, and the violation says which requirement
  cost the exemption. The dual declaration is not a condition, because its mandate is the Fair Packaging and
  Labeling Act's rather than part 101's, where 101.7(p) only permits a metric statement; the rest of 101.7 is
  not modelled, and the pass says the exemption rests on the three it checks. A declaration alone on its panel
  keeps the exemption, since the separation rule declines rather than passes when nothing could crowd it, and
  its pass says separation had nothing to measure rather than that it was met — the first wording claimed the
  measurement, which the PR's review caught. The
  sweep reached this pass through `US_FOOD_SMALL_PANEL` and now reaches it through a permission path.

- **A margin that leaves no panel is refused, rather than drawn.** Every engine required only a finite,
  non-negative margin, so a margin of half the stock or more resolved a panel of zero or negative size and
  anchored everything relative to it. The omissions filed for what then ran off the label did not agree with
  each other at the boundary: on 74 mm GHS stock a 37 mm margin set every statement into a panel no width at
  all, running up to 74.79 mm past the right edge, and because each was only a `detail` omission nothing blocked
  export — while at 36.99 mm the same label was refused. All three engines now throw a `LayoutError` when twice
  the margin is at least the stock's width or height, from one shared `assertMarginLeavesPanel` that replaces
  the three identical margin checks. The line is zero rather than some minimum usable panel, because no
  source publishes one. The editor shows the message where the preview would be and the export routes answer
  422, as they do for any input that describes no drawing. It costs one drawing that happened to work: a
  centred UPC-A with a margin wider than its label still lands in the middle, because centring in a negative
  panel finds the stock's centre. The omission branches that recorded a symbol or block wholly off the label
  stay, though no stock the engines accept can reach them now, so loosening the check cannot reopen an empty
  export; the tests that built those stocks now assert the refusal instead.

- **An allergen declared only in text that did not print is named, rather than passed over.** Since the
  allergen rule learned which element declared each source, it has withheld its pass when every one of them
  carried an omission — and returned nothing in its place. On `US_FOOD_CONFORMANT` with the almonds renamed
  `nut paste` and not declared inline, a 161.74 mm label with no responsible firm puts "Contains: almonds." on
  a baseline at 162.77 mm. That is a `detail` omission, which does not block export, so the PDF went out with
  the declaration cut off and no allergen finding at all. `usFoodAllergenRule` now raises
  `FDA_ALLERGEN_DECLARATION_UNCONFIRMED` for each such ingredient, naming its source and pointing at the element
  that declared it, under the rule's existing §403(w)(1) citation. It is an advisory, as `GHS_PICTOGRAM_MISSING`
  is, because "not declared" cannot be established: omissions are recorded per element, so the rule cannot
  tell whether the lost line held the source. It does not block export or ask for confirmation. It is stricter
  than necessary in two known places, both because any omission counts: a Contains statement whose only
  omission is an entry no ingredient carries, and one whose line printed with only its line box overhanging.
  Its message therefore says only that a layout omission is recorded against the declaring text, never that
  the text went unprinted. The first wording said the statement "did not print in full", and the PR's review
  found that false in a state the editor keeps on purpose: clear an ingredient's allergen and the rail leaves
  its Contains tick, so the statement prints whole on a full-size label beside an omission for the entry it
  dropped.

- **`usFoodEngine` looks across as well as down.** Its bounds checks have recorded a block drawn past the bottom
  of the stock since phase 5, but nothing looked past the right edge, and `wrapTextMm` never breaks inside a
  word. A statement of identity reading "Supercalifragilisticexpialidociousgranola" was set as one line
  ending 114.8 mm across a 60 mm label, recorded nowhere, and cleared by `us-food/statement-of-identity`.
  The statement of identity and every block `stackText` draws — the ingredients, the Contains statement, the
  responsible firm — now record a `detail` omission when their widest line runs past the stock, and an
  `element` omission when they begin past it. The first draft filed every case as a detail on the reasoning
  that each block starts at the panel's margin, on the label; its review pointed out the engine accepts a
  margin as wide as the stock, where nothing prints and a detail would have left export open. The UPC-A
  engine's overflow check, one commit earlier, rested on the same assumption about its anchored symbol, and
  a probe confirmed a corner anchor places it wholly off the label with export still offered; it is
  corrected in the same change. A last review found a block recorded as absent below the label
  also measured across, so one element carried "none of it is printed" beside "part of it is not", and a
  block past both edges was listed as blocking twice. Both engines now skip the right-edge check for a block
  already absent, at all five sites, each pinned by a test that fails with the two notes restored.

  **Measured in the face it prints in.** The statement of identity is bold, and in Regular widths it reads
  3–5% narrow, which the GHS engine's review had already shown is enough to escape a check. The face is
  resolved by one function now, `measuredFamilyFor` in `text/measure`, mirroring `renderPdf`'s
  `embeddedFontFor`; the GHS engine's local copy is gone, and its bold test still pins it.

  Each call site and the face resolution were mutation-tested, each failing a named test: the identity check,
  the stacked-block check, the identity measured in Regular, the shared function never resolving SemiBold —
  which fails the GHS and US food bold tests both — the absent-block branch and the recording itself. The test for the stacked block
  failed on its premise the first time, because the firm is set smaller than the statement and fitted a
  60 mm label; it asserts the overrun it depends on now.

- **A UPC-A drawn off its stock is recorded as not printed in full.** `verticalOverflowMm` has measured it
  since phase 3, but only the quiet-zone rule read it and no omission did, so on a 100 × 20 mm label bar
  height and the human-readable digits both cleared — "The symbol prints 036000291452 beneath the bars" with
  every digit below the edge. `layOutUpcALabel` now records a `detail` omission against the symbol whenever
  its ink runs past an edge, naming which. Across, the ink is the bars and the digits: an EAN/UPC prints its
  first and last digits in the quiet zones, so a stock that holds every bar can still cut a digit off, and
  the digits are measured from the primitives where they are drawn.

  **Magnification is withheld with the rest.** It is still measurable on the part that printed, and the
  entry that recorded this defect left that as the choice between an omission and a gate in two rules. The
  omission won because a symbol not printed as asked for has not been cleared, and because it is the rule the
  guard already applies to every other element. The check digit, which rests on the document, stands. It is
  a detail where some of the symbol prints, and an `element` omission where none does, which refuses the
  export. (This entry first said it was always a detail, because the anchor keeps a symbol on the panel. The
  engine accepts a margin as wide as the stock, and a corner anchor then places the symbol wholly off the
  label — found while reviewing the US food check below, which made the same assumption, and fixed with a
  case for each side.)

  **The editor stops saying it twice.** The web store has stated a symbol's vertical overflow itself since phase
  3, when no omission did. With the engine now recording one, the "Cannot be checked" list carried both — and
  for a symbol wholly off the label, "part of it will not be printed" beside "none of it is printed". The
  pull request's `high` review found it. The store's sentence is gone, the engine's covers every edge, and the
  editor test that pinned the old wording now asserts the symbol has exactly one reason.

  **Float noise is not an overrun.** Its review found a symbol on a label typed to its exact height — 22.16 mm
  at 0.8x, where the drawn height is 22.160000000000004 — recorded as running "0.00 mm past the top and
  0.00 mm past the bottom", withholding every pass on a symbol that printed whole. Anything within
  `MEASUREMENT_TOLERANCE_MM` now counts as fitting. That also settles `verticalOverflowMm`, which carried the
  same 3.6e-15 mm before this change and made the quiet-zone rule decline to certify such a symbol. The
  tolerance moved to `geometry/units`, so the engines can use it without importing from `rules/`, and
  `rules/finding` re-exports it for every rule that already did. A second pass caught the message rounding an overrun just
  past the tolerance to "0.00 mm", which reads as nothing wrong beside an omission saying otherwise; an
  overrun under 0.01 mm is stated to three places.

  Each edge, the digit measurement, the tolerance and the recording itself were mutation-tested, each failing
  a named test. The one branch no test reaches measures the middle digit groups, which sit inside the bars
  and so never set the symbol's extent.

- **The GHS engine says when it draws something off the label.** `layOutGhsLabel` stacks its blocks and
  clamps nothing, by design, but unlike `usFoodEngine` it recorded nothing either. A signal word on a baseline
  13.4 mm down a 6 mm label was cleared as the label's one signal word, and a 50 ml container's manufacturer
  and outer-package statement, both wholly below a 25 mm label, were counted as carried. It now records an
  `element` omission for a block that begins past the bottom edge and a `detail` for one that runs past it —
  the text blocks, the statements it draws by its own loop, and each pictogram. The right edge is checked the
  same way: a pictogram strip is one row wider than a narrow label, and the text wrapper never breaks inside a
  word, so a long chemical name runs off the side. The review of this change found the second — a 40-letter
  name printed past a 30 mm label with nothing recorded — after the first draft checked the bottom alone. The guard, and the rules that gate on `wasFullyDrawn`, now have
  something to read: the signal-word pass is withheld, and the small container's supplier and statement gates
  are reached by a real layout rather than only by hand.

  **Export follows.** An `element` omission blocks export, so a GHS label with a block wholly off its stock is
  refused by the export route, and the editor disables export with the omission's reason, as it already did
  for a US food label. The GHS
  fixtures and the landing sample on its default stock were laid out to check, and none records one.

  Each recording path — both edges, for text blocks, statements and pictograms, in both scopes — is pinned by
  a named engine test and was mutation-tested. A pictogram beginning wholly past the right edge survived the
  first round, because both test pictograms started on the label; a third pictogram now reaches it. The same
  review caught a test helper that stripped every omission on a pictogram, positional ones included, which
  left an assertion that could never fail; it strips only the missing glyph now.

  A second review found two more. The signal word is drawn at weight 600, and the right-edge check measured
  it in Regular widths, 3–5% narrow — enough to print past the edge unrecorded and still clear. The check now
  measures bold text in the SemiBold face, resolved as `embeddedFontFor` resolves the face the PDF embeds; the
  wrap still uses Regular widths, which `docs/BACKLOG.md` keeps as its own stage. And one element can now
  carry several omissions — a pictogram's missing glyph and its overrun — while `LabelTextView` keyed its
  list on the element id, so Vue saw duplicate keys whenever the list reordered. It keys on position and id
  now, pinned by a component test that fails with Vue's duplicate-key warning when the old key is restored.

  `usFoodEngine` has the same right-edge gap and is recorded in `docs/BACKLOG.md`, reproduced: a statement of
  identity running to 114.8 mm on a 60 mm label is recorded nowhere and still clears.

- **Three US food passes certified text that never printed, and now decline to.** Each named an element the
  engine never records as omitted, so the guard in `runRules` could not withhold it, and each was reproduced
  first.

  `FDA_PANEL_TYPE_SIZE_MET` counted a responsible firm drawn 645 mm down a 240 mm label among the elements
  that "clear the 1.59 mm floor". It names the panel, and the engine still emits primitives for a block it
  records as off the label. The rule now declines unless nothing it measured has an omission. Counting
  only what printed would read as clearing the panel, and undersized type is still reported regardless.

  `FDA_SERVING_SIZE_MET` reported a serving size declared on a 25 mm label whose serving-size row printed at
  32.2 mm, wholly below the edge. It names the row, and the engine records a panel running off the stock
  against the panel alone. It now declines if either the panel or the row has an omission. That is
  stricter than the row strictly needs, since it cannot tell a row that printed from one below it, and it is
  how every other pass on the panel already behaves.

  `FDA_ALLERGEN_DECLARED_MET` reported "almonds is declared" on a 158 mm label where the only declaration
  was a Contains statement beginning at 159.8 mm, and the list that printed never named almonds. §403(w)(1)
  accepts either form, so the rule now records which element declared each source, and declines unless one
  of them has no omission recorded against it. The same label declaring almonds inline as well still clears, because the list
  that printed says it. None of the three reports a violation in the pass's place: the omission is already
  the finding.

  Each ships with its reproduction and a control that still clears, and each gate was mutation-tested,
  including loosening the allergen check to require every declaring element — which a named assertion
  catches, so the fix cannot drift into refusing a declaration that did print. The artwork pin for the
  allergen pass moved with it: the rule now declines on the small label that test used, so the guard no
  longer has anything to withhold there.

  **The gates are stricter than "off the label", and say so.** `wasFullyDrawn` counts every omission recorded
  against an element, as the guard itself does, so a detail omission that has nothing to do with position —
  a Contains entry no ingredient carries, a second column asked for without figures — withholds these passes
  too. A review of this change caught the comments claiming the narrower behaviour. Distinguishing an overrun
  from other omissions would need `LayoutOmission` to say which it is, and a pass withheld without cause is
  the failure this project can afford; a pass issued on ink that never printed is not.

  The pull request's `high` review found the other edge of declining silently, recorded in
  `docs/BACKLOG.md` rather than fixed here: an allergen whose only declaration is cut off partway now gets
  no allergen finding at all, only an omission saying the statement runs past the bottom. Export is refused
  when a responsible firm is drawn below it, since that is omitted whole, but a label with no firm exports
  after the editor's confirm for the missing firm. Before this change the same label was told its allergen
  was declared, so declining is still the lesser error. What a declined declaration should say needs either
  omissions that name the lost line or a new advisory code, and either is a change of its own.

- **Two GHS passes certified pictograms whose symbols were never drawn, and now decline to.**
  `GHS_PICTOGRAM_SET_MATCHES` named the strip while omissions are recorded per pictogram, and
  `GHS_SMALL_CONTAINER_COMPLETE` named no element at all, so the guard in `runRules` could withhold neither.
  Both are requirements on what the label carries, and a frame with no symbol is not a pictogram (29 CFR
  1910.1200 App. C.2.3.1). Each rule now asks for itself: the set is certified only when every member
  pictogram printed in full, and the small container only when everything its regime lists did — the
  product identifier, each pictogram and the supplier, plus the signal word and outer-package statement
  under OSHA. Withheld, not reported: `GHS_PICTOGRAM_SYMBOL_MISSING` and the omission already say what did
  not print.

  **While no glyph artwork is verified, neither pass can clear on any label carrying a pictogram**, and that
  is the correct answer rather than a regression. The sweep's floor for GHS rules that clear drops from five
  to four accordingly. The small-container tests that exercise what each regime lists now run as if the
  glyphs had printed, and say so, so they still test the list rather than failing on the pictogram.

  Every entry on the small-container gate is pinned separately, each mutation-tested: without the gate on
  the product identifier, the pictograms, the supplier, the signal word or the outer statement, a named
  assertion fails, and a control shows the pass still clears when everything printed. The supplier and
  statement gates are reached by hand today, because `layOutGhsLabel` records no omission for text drawn off
  the stock; that is the next entry in `docs/BACKLOG.md` to close.

- **A `us-osha` label's statement codes were validated against the EU table.** Both arrays in `GhsRequest`
  were `z.enum(knownHazardStatementCodes('eu-clp'))` whatever the `regime` field three lines above them said,
  so the saved-label and export routes judged a US label against CLP. Latent only because H- and P-numbers are
  UN GHS codes both regimes adopt — and the reason it was latent is the reason it could not be fixed as an
  enum: `US_OSHA_HAZARD_STATEMENTS` is empty, a regime-correct enum would therefore be empty, and `z.enum`
  cannot express that. The `as [string, ...string[]]` cast was what hid it.

  It is a refinement now, asking what `apps/api/src/audit` and the confirm screen already ask: is there
  verified text for this code under this regime. Four validation sites, one mechanism. The message names the
  code and the regime rather than reading “invalid enum value” against a field a caller cannot edit their way
  out of, and an empty table is reported once for the field instead of once per code — eleven identical
  sentences read like eleven defects on the label rather than one gap in this build.

  **It makes a sentence the audit endpoint already prints true.** `GHS_STATEMENT_TABLE_EMPTY` tells a user
  that “the saved-label and export routes admit only codes with verified text”, which under `us-osha` was
  precisely what this defect made false.

  Two things had to be split to do it. `.omit()` throws at runtime on a Zod object carrying an object-level
  refinement while still type-checking, so `GhsRequestShape` is the plain object and the check is applied to
  it twice — once for `GhsRequest`, once after `LabelDocumentInput` omits `stock`. `UsFoodRequestBase` was
  already split this way for the same reason.

- **Codes are canonicalised on the way in, so the spellings every other layer accepts now reach storage.** The
  enum admitted only the tables' exact keys, so `P337+P313` or `h225` — both taken by the extraction endpoint
  and the confirm screen — came back 400 from the routes beside them. They go through
  `canonicalStatementCode` in the schema, which is also what the refinement reads, so the two cannot disagree
  about what a code is. The engine looks these up by exact key, so storing the canonical form is the point:
  a confirmed `p337+p313` would otherwise draw nothing and blame the label for our punctuation.

  **They are deduplicated in the same breath**, which is the half of `extract.ts`'s `resolvable()` that had to
  come with the canonicalising and nearly did not. The engine draws one statement per entry, so `H225` twice
  is the statement printed twice on the exported PDF — something the old enum already allowed for an exact
  repeat, and which canonicalising alone would have extended to `h225` beside `H225`.

  The doc block explaining why a lookup never falls back to another regime — the sentence this whole change
  rests on — was sitting above `canonicalStatementCode` rather than above the lookups, which had none. Moved.

  Two things about what the rejection *says*, both found reviewing it. The issue path names the field rather
  than an index, because after canonicalising and deduplicating the position no longer lines up with what the
  caller sent — `['H225', 'h225', 'H999']` reported `hazardStatementCodes.1`, pointing a client at its own
  valid `h225`. The code is named in the message, which is the part that locates it. And an entry of pure
  whitespace has a length, so it passed `.min(1)` and canonicalised to nothing, producing ““” has no verified
  text” — a complaint about a code the caller cannot go and look for. It is `.trim().min(1)` now, and the
  regime check skips an empty code rather than complaining about it twice.

- **`canonicalStatementCode` rewrote one of the table's own keys.** CLP keys an entry
  `'P370 + P380 + P375 [+ P378]'`, where the `+` inside the bracket is the regulation's notation for an
  optional component and sits against it. Spacing every `+` alike turned that into `'[ + P378]'`, so
  canonicalising the key produced something the table does not contain. Latent while the schema used an enum
  that took the key verbatim; the moment validation started canonicalising first, the one code the editor's
  dropdown offers for that entry was refused on export and on save. It also means the audit paths, which have
  canonicalised before looking up since phase 7, have been warning that code as unrecognised all along.

  `statements.test.ts` now pins the invariant that makes this checkable rather than remembered: **every key in
  every table canonicalises to itself.** That is the assertion that would have caught it, and it is derived
  from the tables rather than from a list someone typed.

  It does not close the wider bracket problem in `docs/BACKLOG.md`, and checking it turned up that **that
  entry's premise is false** — a claim this changelog repeated once before it was checked.
  `'P370 + P380 + P375'` is its own key with its own text, so a label that did not use P378 resolves already.
  What resolves to nothing is a label that *did* use it and printed it without the regulation's bracket
  notation. The correction matters because the obvious fix for the entry as written — map the un-bracketed
  code onto the bracketed key — would append “[Use … to extinguish].” to a label that never carried P378.
  One key in 199 has a bracket, which is the count that entry asked someone to establish.

- **The editor captioned a code on a US label with the EU wording for it.** `GhsFormRail`'s `textFor` read
  `EU_CLP_HAZARD_STATEMENTS` directly rather than going through the regime, so a `us-osha` label carrying
  `H225` displayed “Highly flammable liquid and vapour.” beside it — the cross-regime substitution
  `ghs/statements.ts` exists to prevent, printed in the editor next to the code it misdescribes. **Three
  clicks away**, and not by way of a stored record: choose EU, pick a statement, change Market. Nothing clears
  the codes on a regime change, which is now its own `docs/BACKLOG.md` entry, and the test drives exactly that
  path rather than assembling the end state — an earlier version assembled it and justified itself with a
  stored record that `GET /labels/:id` would in fact refuse to serve. The options list went the same way, from
  a `regime === 'eu-clp'` ternary to
  `knownHazardStatementCodes(regime)` — which behaves identically today and stops behaving identically the
  day Appendix C.4 is transcribed, without anybody having to remember this file.

- **`own()` was an untested guard, and this change made it load-bearing again.** It exists because
  `table['constructor']` returns a function rather than `undefined` on a plain object literal, which once
  sailed past a `!== undefined` check and crashed the layout engine on `text.split` — a 500 from a
  well-formed request. Widening the schema from an enum back to free strings points that surface at it again.
  Removing `Object.hasOwn` broke nothing in the suite, including the API-level case written for it here:
  every caller canonicalises to upper case first, and nothing on `Object.prototype` is spelt in capitals, so
  an accident was doing the work. `statements.test.ts` now puts the raw names in, where the accident cannot
  help, and the comment above `own()` says which callers it is about rather than “the API” — a sentence that
  has been true, then false, then true again as the schema changed underneath it.

- **Detaching a saved label absorbed the unsaved edit it was carrying.** `detach()` rebased the baseline onto
  the document in front of it, beneath a comment saying that document “is still worth defending” — and
  rebasing is precisely what stops defending it, because every edit made before the detach is folded into the
  new baseline and stops counting as unsaved. Reproduced in a browser, which is the only place it showed:
  open a saved label, edit a field, switch the label type. Leaving the page then raised no prompt at all, and
  closing the tab would have lost the edit without a word from `beforeunload` either.

  **The two leave guards are what this restores, which is less than everything a user sees.** The
  “Unsaved changes” indicator is gated on being attached to a record, so a detached document shows nothing
  whether it is dirty or not — unchanged by this fix, and already true of the audit hand-off, which
  `e2e/the-label-audit.spec.ts:139` pins deliberately. Recorded in `docs/BACKLOG.md` rather than changed here,
  because flipping it means flipping two assertions that were written on purpose.

  The baseline is now left exactly where it is, because it records what was last *written* and detaching
  writes nothing. One caller needs more than that: a type switch moves `snapshot` to the new type, so
  comparing it against a baseline recorded for the old one reports “edited” however untouched the label was.
  The type watcher therefore asks whether the document carried unsaved work **on the type it is leaving**,
  using a new `snapshotFor(type)`, and rebases only when it did not — so a saved label somebody merely looked
  at still leaves quietly, and one they had typed into does not.

  **That rebase stays restricted to attached documents, and the restriction is load-bearing.** Widening it to
  detached ones looked right — whether a document is attached says nothing about whether it has anything to
  lose — and it closed a real false positive: switching type away from an untouched saved label and straight
  back strands the baseline on the other type, so two clicks and nothing typed leave both guards firing. But
  `loadUnsaved` deliberately leaves an audit hand-off's baseline describing a *different* type, and that
  mismatch is the whole of what keeps an audited label dirty. A widened rebase reads it as “nothing to lose”
  on the way back and writes the confirmed audit data into the baseline: `handover=true away=false
  back=false`, a false clearance on the path phase 7 exists to protect. Trading a nuisance prompt for a silent
  loss is the wrong way round, so the false positive is in `docs/BACKLOG.md` instead, with the trap written
  down beside it. `savedLabelAttachment.test.ts` now pins the hand-off round trip, which is the test that
  would have caught it.

  This subsumes the phase 7 guard below. `detach()`'s `if (savedId === null) return` existed so the route
  watcher could not rebase an audited document on mount; with nothing rebasing anything there is no longer a
  rebase to prevent, and restoring the old body fails that phase's own test as well as the two new ones.

- **~~Whether the same rebase could lose work at `/labels/new` without an audit was unestablished.~~
  Settled, and the answer is no.** Walked in a real browser rather than probed in jsdom: edit at
  `/labels/new`, leave, come back, leave again — prompted every time, because `savedId` is null throughout and
  the watcher's `detach()` had nothing to let go of. `e2e/the-unsaved-editor.spec.ts` carries that walk, and
  reverting the fix above leaves it passing while the case beside it fails, which is the evidence that the
  two are different defects.

  What the walk did find is the one above, next door. It also found that the route to `/labels/new` was
  laundering edits in the same way and getting away with it: the watcher clears the name a line after
  detaching, and *that* difference kept the guards awake. Put the name back and the document read clean while
  still holding the edit. `EditorSaveView.test.ts` asserts through the restored name for that reason —
  anything else passes on the name's own dirtiness and never touches the edit underneath it.

  The original reproduction “did not hold” because of a trap `EditorSaveView.test.ts` already documents: the
  test router's initial navigation is a promise, so a probe that mounts without awaiting `isReady()` runs the
  route watcher against the empty starting route first. That is worth recording as the reason, rather than
  leaving “it proved nothing” as the last word.

- **A label handed to the editor from an audit stopped being unsaved work the moment it arrived.**
  `loadUnsaved` keeps the document dirty on purpose, so both leave guards stay awake over an audit somebody
  did by hand — and `EditorView`'s route watcher called `detach()` on mount at `/labels/new`, which rebased
  the baseline and made it clean again. Reproduced by mounting the editor over a handed-over document: dirty
  before, clean after. `detach()` now does nothing when there is nothing attached, which is what it always
  meant. Asserted where the two meet rather than in the store's own test, which passes either way because it
  never mounts anything — and that gap is exactly how this survived.

  Whether the same rebase could lose work at `/labels/new` without an audit in the picture was left **not
  established** here. It has since been walked in a browser and settled — see the two entries above.

### Changed

- **The nutrition panel's passes rest on the artwork, and so do both claimed exemptions — one of them
  reversed on reading the regulation it rests on.** Completeness, order, rounding, the percentages, serving
  size, type size and both dual-column passes are requirements on the printed panel. 101.9(c) says the
  nutrients "shall be presented" in its order and each amount "expressed" to its increment. (d) sets the type
  the panel is printed in, and (b)(12)(i) and (e) are about a column and its form. The rules read the
  document's figures as a means. The module header that called rounding "a fact about a number … the same
  distinction that has the GTIN check-digit rule read the document" now says why it is not: a check digit
  belongs to the number whether or not it prints, and a rounding does not.

  **`FDA_NUTRITION_EXEMPT` and `FDA_INGREDIENTS_EXEMPT` rest on the artwork, and the second was committed
  the other way one commit ago.** Neither module recorded a reading of the provision it cites, so both were
  read from the eCFR before deciding. Most of 101.9(j)'s exemptions turn on the seller, the food and the
  setting, but not all of them. (j)(13)(i)(A) puts "an address or telephone number" on the label of a small
  package using its exemption, and (j)(15) holds only where each unit "is labeled with the statement 'This
  Unit Not Labeled For Retail Sale'". §101.100(a)(1) excuses an assortment only "on the condition that the
  label shall bear" a statement naming the ingredients that may be present, and (d)(3) needs a caution tag on
  each container. Neither rule records which exemption was claimed, so neither pass is true whatever
  printed. The previous commit had stamped the ingredient exemption `document` on the strength of a phrase
  in its own module, "facts about the product and its packaging rather than on anything drawable", which
  the section does not bear out. The format entitlement and the second-column exemption stay on the
  document: (j)(13)(ii)(A) and (b)(12)(i)(A)–(C) turn on the package alone.

  **Pinned, and mutation-tested.** One test adds the omissions an exempt label cannot produce and asserts
  both exemptions are withheld. Another lays a dual-column label on stock too short for its panel and
  asserts all seven panel passes the suite did not hold are withheld; each of the seven fails it when
  stamped `document`. Both exemption messages also told the user applicability was "a fact about the
  product, not about the label", which the reading disproves, so they now say which things are unchecked;
  the first test fails on the old wording. The serving-size pass is the eighth, and it is out of reach. It names its own row, the
  engine records omissions against the whole panel, and on a 25 mm label the row prints wholly below the edge
  while the pass reports a serving size declared. A live false clearance, recorded in `docs/BACKLOG.md`
  with the exemption conditions no rule checks. The `high` review of the pull request found one more of the
  same shape and it is recorded beside them: the allergen pass names the ingredient list, so it survives a
  Contains statement that carried the only declaration and never printed.

- **The SI exemption now survives an omission; the other fourteen passes outside the nutrition panel stay on
  the artwork, and say why.** `FDA_NET_QUANTITY_METRIC_NOT_REQUIRED` rests on the document: a random package
  and a food packaged at retail are facts about the package, and stay true whatever the engine managed to
  draw. (This entry first named `FDA_INGREDIENTS_EXEMPT` beside it; reading §101.100 reversed that — see the
  entry above.) Every other pass here is about the panel: 101.3(a) and 101.7(a) say what it "shall bear", 101.7(f)
  and (i) place and size the printed declaration, 101.5(a) says the label "shall specify" the firm, 101.2(c)
  bounds printed letters, and §403(w) is satisfied by what the package prints.

  **The SI exemption's message had to change with it.** It read "The label carries an SI declaration, …" or
  "The inch/pound declaration stands alone", and a pass that survives a declaration drawn off the stock
  cannot say either. It now states the entitlement: "No SI declaration is required, because this is a random
  package", naming a carried SI declaration as permitted all the same. That keeps what the "stands alone"
  test was written to protect.

  **`FDA_NET_QUANTITY_ZONE_NOT_REQUIRED` looks like an exemption and stays on the artwork.** It is keyed on
  panel area, but 101.7(f)'s proviso applies only "when the declaration … meets the other requirements", a
  condition on the printed declaration. `docs/BACKLOG.md` already records the rule applying it
  unconditionally, and a `document` stamp would have deepened that.

  **Each answer is pinned, not just the flip.** The flip has a fixture showing the pass survives. Every
  artwork answer was then flipped in turn against the whole suite — thirteen at the time, the ingredient
  exemption still being stamped `document`; it is pinned in the entry above — and five of the thirteen —
  the proviso, ingredient order, the threshold, allergens and the Contains statement — changed nothing. One
  new document now covers all five: a 50 × 50 mm package on 20 × 60 mm stock, whose declaration, list and
  Contains statement all run off the label. The panel type-size pass is the thirteenth, and it cannot be
  observed, because it names an element the engine never omits. That is the live false clearance
  `docs/BACKLOG.md` already records.

  Two module headers argued that reading the document meant judging it. `netQuantityDualDeclaration` even
  cited the check digit as its precedent, which now rests on the document for a reason that does not carry
  over. Both headers now say the reading is a means.

- **All seven GHS passes rest on the artwork, and now say why.** Each provision governs what the label
  carries. Article 20(3) says a second signal word "shall not appear on the label". C.2.3.1 says a pictogram
  "shall include a black hazard symbol". Annex V and Article 26 decide which pictograms appear. Table 1.3 and
  1.2.1.3 size the label and the printed pictogram. And both small-container provisions list what the
  container's own label must still carry. None is an entitlement or a fact about the chemical. Each call site
  carries the note.

  **Nothing reappears in the audit report, though that was the effect this rule set was expected to show.** The
  expectation was that some pictogram passes would rest on the document and survive the glyph omission every
  audit carries.
  The only GHS pass that omission withholds is `GHS_PICTOGRAM_SIZE_MET`, and it must stay withheld: a frame
  with no symbol is not a pictogram, and on the audit path `pictogramSideMm` is never measured, so a pass on
  the document would clear a size nobody measured on every audit carrying a pictogram.

  **That answer was the only one of the seven a verdict turns on, and nothing tested it.** Stamped `document`,
  the whole suite stayed green. `certification.test.ts` now asserts the rule clears the frame and `runRules`
  withholds it, and fails under that mutation. The other six are unobservable today, which is why they carry
  notes and not tests. `GHS_PICTOGRAM_COMPLETE` cannot be reached. The signal word, set and label-size passes
  name elements this engine never omits. The precedence and small-container passes name none.

  The reading settled the two GHS questions `docs/BACKLOG.md` left for it. `GHS_PICTOGRAM_SET_MATCHES` is a
  live false clearance: it judges the pictograms the label carries, but names the strip while omissions are
  recorded per pictogram, so it survives beside a symbol-less frame. `GHS_PICTOGRAM_PRECEDENCE_MET` is not:
  glyph omissions change neither the codes it reads nor the truth of a "shall not appear". Neither is fixed
  by a stamp, so both are recorded rather than fixed. So is what reading turned up: `layOutGhsLabel` records no
  omission for a block drawn off its stock, so a 50 ml container on a 50 × 25 mm label reports that it
  "carries everything the small-container provision requires" with its manufacturer and outer-package
  statement printed below the edge.

- **The GS1 passes say what they rest on because the provisions were read, not because of a default.** Two
  of the six rest on the document. `GS1_GTIN_CHECK_DIGIT_VALID` reports a check digit, which is computed from
  the GTIN's own digits and is true of the number whether or not a symbol printed. `GS1_DIGITAL_LINK_VALID`
  reports that a URI is well-formed under the URI Syntax standard, and this engine prints no carrier for the
  link at all. The other four measure the printed symbol and stay on the artwork: magnification and bar
  height (figure 5.12.3.1-1 and §5.2.3.2), the quiet zone (figure 5.2.3.4-1), and the digits §4.14.2 says
  "SHALL be placed below the barcode". Each call site now carries a note saying which.

  **No verdict the engine can reach changes.** `layOutUpcALabel` records one omission — a symbol that cannot
  be encoded because its check digit is wrong — and on that label no GS1 rule passes. So a GS1 pass never
  sits beside an omission today, and `certification.test.ts` adds one by hand to pin what happens on the day
  one can: omit the symbol, and the check digit survives while the four passes measured off the bars are
  withheld. The assertion is exact, so changing any of those five answers fails it, and each was mutated to
  confirm that.

  **The Digital Link's survival proves nothing, and its test says so.** The pass names no element, so the
  guard has nothing to look up and keeps it whichever answer it gives; stamping it `artwork` again leaves
  every survival assertion green. The test asserts the declaration itself, which is the assertion that failed
  under the mutation. The registry's count of artwork passes naming no element drops from three to two.

  Reading the rules turned up a live false clearance that neither answer reaches, now in `docs/BACKLOG.md`:
  on 20 mm stock a UPC-A runs 3.85 mm past its top and bottom edges, and bar height and the human-readable
  digits both pass with every digit below the edge of the label. Also recorded there: the check-digit and
  Digital Link rules keep no reading of their source.

- **A pass that does not say what it certifies no longer compiles.** `Finding` is discriminated on
  `severity`: the `pass` arm requires `certifies: 'artwork' | 'document'`, and every other severity carries
  `certifies?: never`. `passed` is now `passedOnArtwork`, beside `passedOnDocument`, and both set the field.

  The field used to be optional, and absent meant the artwork, so thirty-seven of the thirty-nine passes in
  the registry took that answer because it was the default rather than because anyone read the provision.
  The distinction is not decorative: a pass on `'artwork'` is withheld when the engine could not draw the
  element it names, and a pass on `'document'` is not.

  **No verdict changes, and that was measured rather than assumed.** Every fixture, plus four documents that
  reach permission branches, was run through `runRules` on `dev` and on this branch with `certifies` stripped:
  833 findings, 743 of them passes, identical once key order is normalised. The order did change — `finding()`
  now builds the two arms separately — which is why a byte comparison is not the evidence.

  **The thirty-seven `passedOnArtwork` stamps preserve the old default. They are not yet decisions.** They
  were renamed in bulk so that no verdict moved in the same commit as the mechanism; the provisions are read
  after this, rule set by rule set, and a judged call site carries a note saying what its provision governs.

  The guarantee is the compiler's. An earlier draft enforced it with a runtime sweep over the fixtures, which
  a `max` review showed could not see what mattered most: an exemption is not a *bad* label, so no known-bad
  fixture reaches one, and the sweep never observed a single `passedOnDocument` pass. `certification.test.ts`
  now carries a `@ts-expect-error` that fails `npm run typecheck` if the type stops refusing an uncertified
  pass — confirmed by loosening the type and watching it report the directive unused.

  The sweep survives as a second check, moved to `rules/fixtures/sweep.ts` and shared with
  `citations.test.ts`. The two had grown separate copies; the newer one dropped the permission documents the
  older had added deliberately, which is how it went blind. It reaches 34 of the 39 pass codes, observes both
  answers, asserts each rule set clears rather than one pooled count, and asserts that every permission
  document reaches a pass no fixture does — because two of the four were dead on the day they were written.
  One kept a panel its rule's exemption branch requires to be absent. The other paraphrased 21 CFR
  101.9(d)(11)(iii) without its condition — the tabular display is permitted where continuous vertical space
  runs short — so it never declared that fact and got a violation instead of the pass its comment named. An
  earlier draft of this entry blamed the rule's docblock for the paraphrase; the paragraph, read from the eCFR,
  says what the docblock says.

  **The guard's own docblock gave a reason that was not true.** It said a pass with no `elementId` is exempt
  because such passes judge the document, citing a check digit — but `GS1_GTIN_CHECK_DIGIT_VALID` names an
  element. The real reason is mechanical: omissions are recorded per element, so a pass naming none has
  nothing to look up. Which means three `passedOnArtwork` passes are beyond the guard whatever they declare.

  What the review found that this commit does not fix is in `docs/BACKLOG.md`, each reproduced first: a panel
  type-size pass that counts a firm printed at 645 mm down a 240 mm label; a small-container pass stating the
  container carries everything required while its only pictogram has no symbol; a pictogram-set pass that
  names the strip while omissions are recorded per pictogram; the five pass codes the sweep does not reach;
  and duplication a reuse review reported between the sweep's documents and the rule tests' own.

- **`FindingsRail` takes its heading id, its title, whether it announces, and whether its findings can be
  selected.** All three default to what it
  All four default to what it did before, so the editor is untouched. It hardcoded `id="findings-heading"`
  and owned the application's only `aria-live` region — two of the first would have collided on the audit
  page, and a second of the second would have undone the care `EditorView.vue` documents in keeping exactly
  one live at a time. The fourth is because the audit report has no canvas: a finding rendered as a
  `<button aria-pressed="false">` that does nothing when activated announces itself as a toggle and is not
  one, which is the same defect the Digital Link finding was fixed for, arriving from the other direction.

Phase 7, stage 2 — `/audit`, where a photograph becomes a label document one accepted field at a time. The
route has been in the router's inventory since phase 3 as the one line without a "done" beside it.

- **Nothing is accepted on the user's behalf, and the code says so structurally.** `confirmed()` in
  `label-core` iterates the accepted set rather than walking the reading and asking whether each field was
  accepted. The two compute the same answer today and fail in opposite directions: losing the set the first
  way produces an empty document, losing it the second way produces a full one. Reverting to the second makes
  six named tests fail.
- **An edit takes back the acceptance it was made under.** What somebody agreed to was the value on screen at
  the time, and carrying an acceptance across an edit is how a value nobody looked at reaches a label.
- **A reading belongs to the photograph and the market it was made under.** A new photograph, or a change of
  regime, puts the previous reading away rather than leaving its rows acceptable under a different picture —
  and a reading still in flight when either changes is discarded when it lands rather than repopulating the
  screen behind it.
- **An edit stops carrying a confidence the model never gave it.** A confidence is the model's account of how
  clearly it read something; over an edit it becomes a number about text the model never saw, sitting beside
  it as though it still meant something. The row says "edited" instead.
- **A field that would contribute nothing cannot be accepted.** A supplier edited down to a name alone parses
  to nothing, and the button used to take the click, record the acceptance and put nothing in the document,
  with no way to tell that from a field that had worked.
- **The screen and the endpoint agree on how a code is spelled.** `canonicalStatementCode` moved into
  `label-core` because both of them have to reach the same answer, and they did not: the server canonicalises
  whitespace and case before it looks anything up, the screen looked up verbatim, and the symptom was a user
  typing `P337+P313` or `h225` — both of which the server accepts — having it marked unusable and dropped
  from the confirmed field without a word. `canonicalSignalWord` moved for the same reason: the endpoint
  folded case and the screen matched exactly, so an edited `DANGER` — which is what labels actually print —
  was rejected under a banner claiming this build had no wording for it. That banner now says something that
  fits the field it is about; one sentence for all four called a rejected pictogram code missing *wording*.
- **Every closed set is checked, not only the statement tables.** A reading straight from the server is
  already validated against them; an edited one was not, so typing `GHS99` confirmed it into the document.
  The pictogram check is regime-aware, because OSHA recognises eight of the nine and a flat membership test
  would have called GHS09 a pictogram on a US label.
- **A statement code this build has no verified wording for is shown and cannot be confirmed.** It really was
  on the label, so hiding it would be a lie; but `GhsRequest` admits only codes with verified text, so
  confirming one produces a label the save and export routes refuse outright — with a 400 naming a field the
  user cannot edit their way out of. Accepting the field takes the remaining codes. Which codes those are is
  asked of `label-core`'s tables rather than parsed out of the server's warning prose.
- **What a photograph cannot show is typed by the user and labelled as theirs.** The market, the package
  capacity and the measured label size, none of them filled in. `DEFAULT_GHS_STOCK` is 74 × 105 mm — the CLP
  minimum for the three-to-fifty-litre band — so a default there would hand `ghs/label-dimensions` a
  guaranteed pass on a label nobody measured. The screen names what is still missing rather than counting it.
- **A file input first, the camera second.** `capture="environment"` opens the native camera on a phone and
  picks a file on a desktop, which is both the simpler path and the better photograph. Both ends meet at one
  normaliser, because `createImageBitmap` takes a file and a video frame alike.
- **The photograph is oriented and capped before it is sent.** Claude receives no image metadata, so EXIF
  orientation is applied to the pixels or a phone photograph is read on its side. The long edge is capped at
  2576 px — the high-resolution tier's own limit, which the API would downscale to anyway — and the long edge
  is pinned to that figure rather than multiplied towards it: scaling both edges and flooring lost a pixel on
  the commonest case there is, an exact 4:3 photograph, where 3024 × (2576 / 4032) is 1932 in arithmetic and
  1931.9999999999998 in binary.

### Changed

- **`ExtractionResult` no longer admits a field that is present with no value.** `fields` is now
  `{ [K in keyof T]?: ExtractedField<NonNullable<T[K]>> }`, so `fields.supplier.value` is a `GhsSupplier`
  rather than a `GhsSupplier | undefined` and the second optional chain every consumer needed is gone.
  Absence was already sayable: the field itself is optional. `docs/BACKLOG.md` said this should land with the
  consumer that would feel it, and nothing else in the repository needed changing when it did.

Phase 7, stage 1 — Claude vision reads a label photograph. `ExtractionResult` has been defined since phase 1
with no producer; `@anthropic-ai/sdk` has been a declared dependency of `apps/api`, imported nowhere. This is
the first thing on the other side of that socket, and it ships with no user interface at all — `/audit`'s
capture, confirm and report are the two stages after it.

- **`POST /api/audit/ghs` returns an unverified reading and no verdict of any kind.** The boundary
  `docs/DESIGN.md` states — the model reads, the engine judges — is enforced by the endpoint returning an
  `ExtractionResult` whose every field is unconfirmed, and by the extraction schema having nowhere to put an
  opinion. The model authors no prose either: not a note, not a warning, values and confidences only. That is
  stricter than the design asked for, and the reason is placement, since a sentence written by a language
  model beside one carrying a CFR citation invites the confusion the boundary exists to prevent.
- **The extractor is injected, so no test touches the network and no test needs a key.** `AppOptions` takes an
  `extract` the way it already takes `webRoot` and `databaseStatus`. Absent, the endpoint answers 503 and the
  rest of the server is untouched — `ANTHROPIC_API_KEY` stays optional in `env.ts`, deliberately, because
  making `MONGODB_URI` required in phase 6 broke every harness that boots the server and this key has an
  external service and a cost per call behind it.
- **The fixture the suite replays is recorded, not written.** `npm run record:extraction` makes one real call
  against a hand-authored label and commits what came back. A written fixture would be this repository's own
  idea of the API checked against this repository's own idea of the API, which is the circularity
  `ghs/statements.ts` already paid for once. The protocol fixtures — refusal, prose instead of JSON, a body
  the schema rejects — are hand-written, and that is a different thing: their shape comes from the API
  specification, and each changes exactly one thing about the recorded reply.
- **The sample label carries a real defect on purpose.** It prints DANGER and WARNING together, which CLP
  Article 20(3) forbids. `GhsLabelData.signalWords` was made plural in phase 4 with a note saying it was the
  honest shape for this path; the recorded reading comes back `['Danger', 'Warning']`, so the field now earns
  its plural, and stage 3's report will have something true to say.
- **Every way the reading can fail is a different sentence.** A declined request, a reply cut short by the
  token budget, a reply that was not JSON, a reply the schema rejected, an image the vision service refused
  and a service that could not be reached are six outcomes, and collapsing them loses the only part a user
  can act on. The first draft had two of them and reported a truncated reply — cut-off JSON — as an
  unreadable photograph, which blames a label for a budget this server set.
- **The reading reports the model that answered it, not the one this server asked for.** Those are different
  facts — `EXTRACTION_MODEL` is the request and `response.model` is the reply — and a provenance field
  echoing the request is a claim dressed as an observation, which is the one kind of statement this
  application exists not to make. The test for it needed a fixture answered by a *different* model, because
  the recorded one answers on `claude-opus-5` and so does the constant: the obvious assertion passed
  whichever of the two the code reported, and survived the mutation that swapped them.
- **A warning that promised something untrue now says what actually happens.** An unrecognised statement code
  was reported as one a drawn label "records as omitted". It does not: `GhsRequest` admits only codes this
  build has verified text for, so confirming one has the saved-label and export routes refuse the *whole*
  label with a 400 — verified by parsing such a label. The warning says that, and the test asserts the schema
  rather than the sentence, so loosening the schema later fails here and sends someone back to the wording.
- **A 400 from the vision service no longer tells the user their photograph is bad.** It arrives as
  `invalid_request_error` whether the image was undecodable or this server asked for a parameter the API has
  stopped accepting, and the two are told apart only by prose in the message — which is the string-matching
  the SDK's own guidance warns off. The first wording said the image "may be corrupt", which blames a
  photograph for a fault that may be entirely ours.
- **One unreadable field costs that field, not the reading.** A reply is validated as a whole, and on a
  violation the offending fields are pruned and it is validated again — so a confidence of 4 on the product
  identifier no longer discards the supplier, the pictograms and every statement code that parsed perfectly
  well, after a call that has already been paid for. Each dropped field becomes a warning naming it, because
  the one thing worse than losing a field is losing it silently. A body with no field to prune — not an object
  at all — is still reported whole. A code printed twice is stored once as well as warned about once; the
  warning deduped and the stored value did not, so a confirmed label would have carried the duplicate and
  drawn it twice, and the test that should have caught it asserted the warning count and never the value.
- **A signal word printed in capitals is still a signal word.** `GHS_SIGNAL_WORDS` is `['Danger', 'Warning']`
  because that is how CLP Article 20 spells them; real labels print DANGER and WARNING, the sample one
  included, and the prompt tells the model to transcribe exactly what is printed. Those two instructions pull
  against each other on this one field, and the loser would have been the most interesting thing on a label
  carrying both. Case is matched without regard to it and mapped to the codified spelling — which is not the
  normalisation the rest of this work refuses to do, because a paraphrased H-statement is different
  regulatory text where "DANGER" and "Danger" are the same word in different type. A word that is neither is
  left exactly as it arrived, and dropped.
- **A combination code is the same code however a label spaces it.** The precautionary table is keyed
  `'P337 + P313'` and labels print it both ways, so a verbatim `P337+P313` warned as unrecognised and lost a
  statement this build has verified text for. Whitespace and letter case are matched without regard to them
  and the resolving spelling is what gets stored, because the layout engine looks these up by exact key — a
  confirmed `P337+P313` would draw nothing and record an omission, which is the printed label being blamed for
  our punctuation. A code that resolves neither way is kept exactly as read, with the warning beside it.
- **The vision call is bounded at two minutes and one retry, and the token budget is sized to fit inside
  it.** The SDK's defaults — ten minutes, two
  retries — are built for a script, and this is a request somebody is holding a phone through: they add up to
  half an hour of a browser waiting to be told the service could not be reached. The timeout and `max_tokens`
  were first chosen separately and could not both be true: 16,000 output tokens cannot be generated inside
  sixty seconds at any rate this model has produced, so the budget was unreachable, `ExtractionTruncated`
  guarded something that never happened, and a long reading became two billed attempts reported as an
  unreachable service. They are now one decision, and a test asserts they still agree — the next person to
  change either will change only one. The client is built by a factory rather than inline in `server.ts` so
  that the bound can be asserted at all, since `server.ts` opens a database and listens on a port and nothing
  in the workspace imports it.
- **The live test needs to be asked for, not merely afforded.** It was gated on `ANTHROPIC_API_KEY` alone,
  which is a variable people export into a shell profile and leave there — so a plain `npm test` would have
  quietly made a paid call for anyone set up that way. It now also needs `PACKWRIGHT_LIVE_EXTRACTION`, and it
  still does not read `.env`. Two ways to spend somebody's money without their saying so, both closed.
- **Statement codes are transcribed, never repaired.** They are extracted as free strings rather than
  constrained to a set, because `US_OSHA_HAZARD_STATEMENTS` is empty and `GhsRequest` keys its own enum to
  eu-clp whatever the regime says — so a closed set would leave a US label with no valid code at all, and the
  model would be pushed to substitute a code it can see for one it cannot. Each code is classified against the
  regime's own table afterwards. One that has no verified text becomes a warning and is still shown; a regime
  with no table at all says so once rather than once per code, because eleven identical warnings read as
  eleven defects on the user's label when the gap is in this application.

Phase 6, stage 8 — saved labels reach the editor. Persistence shipped as an API in stage 6 with no way to use
it; `/labels` and `/labels/:id` have been in the router's inventory since phase 3, waiting.

- **A list at `/labels`**, and an editor that knows which saved label it is editing. Opening `/labels/:id`
  attaches the document, so Save replaces that record rather than duplicating it, and Save as new is the
  separate act it ought to be. The list omits each label's `data` — a list whose cost grows with the size of
  the labels in it gets slower the more useful it becomes.
- **Switching label type lets go of the saved label.** A saved label is one type and its `data` is a
  discriminated union keyed on it. The API would accept the conversion without complaint, which is exactly why
  the client must not offer it: a stored record would change kind because somebody clicked a tab, under a name
  still describing what it used to be. The watcher is synchronous, because a flush on the next tick leaves a
  window in which the type has changed and the attachment has not — and a Save in that window writes the wrong
  kind.
- **Unsaved work does not leave quietly.** `onBeforeRouteLeave` covers navigation inside the application and
  `beforeunload` covers closing the tab, both gated on whether the document differs from what was last
  written. That comparison sorts keys before comparing: the editor builds its document field by field and a
  loaded one arrives through JSON, so a direct string compare reports every freshly-opened label as modified —
  and an indicator that is always on is one nobody reads.
- **The round trip `docs/BACKLOG.md` was waiting for, closed and tested.** A saved label holds `stock` beside
  `data` while the export request takes them flattened and defaults a missing one. Opening a label now restores
  its stock, and a browser test saves at 90 mm, opens, exports and asserts the PDF's MediaBox. Reverting the
  fix reports `[0 0 170.07874 113.385827]` — 60 mm, the default — which is the silent wrong size the entry
  described.

### Fixed

- **An oversized request body reported `500 Internal server error`.** `express.json` throws with
  `status: 413` and `type: 'entity.too.large'`, and the application error handler flattened every error to an
  internal one — so a caller who sent 11 MB was told the server had broken. Verified by posting exactly that
  before the fix and getting the 500 back. No route had previously taken anything large enough to reach it;
  `/api/audit` will, from every phone. The handler now answers the three failures `body-parser` actually
  raises — 400, 413 and 415 — each in this server's own words. A status range with one shared message was
  tried first and was wrong for the third: an unsupported `Content-Encoding` came back as a 415 carrying the
  sentence "Bad request", which is a status about the encoding and a sentence about the body. Anything not on
  that list stays a 500 with its detail in the log, so a library reporting a 5xx of its own cannot borrow the
  server's voice. None of the three is logged: `morgan` already records the request, and a stack trace per
  oversized upload turns the one signal that log carries into noise.
- **A blank `ANTHROPIC_API_KEY` in the environment silently beat `.env`.** `dotenv` will not overwrite a name
  that is already defined, and defined-but-empty counts as defined, so a shell exporting `ANTHROPIC_API_KEY=`
  left a perfectly correct `.env` unread and the server reported vision extraction unconfigured while the key
  sat in the file. Found by running the fixture recorder, which refused to start for exactly that reason.
  Blank now means absent one step earlier, which is the rule `env.ts` already applies through `blankAsAbsent`
  and the reason it gives — a task definition declaring a variable with an empty value has not supplied it.
  Scoped to the names the schema reads, derived from the schema so a new field cannot be forgotten.
- **`/labels/new` kept the last saved label attached, which was a way to overwrite one.** The store is a
  singleton and the editor is the same component at both routes, so arriving at `/labels/new` from a saved
  label — which the header's own Editor link does — left `savedId` set. The document still read "Saved", and
  the next edit followed by Save issued a `PUT` over the record the user thought they had navigated away from.
  The editor reacts to the route now rather than only to being mounted.
- **Both unsaved-work guards were inert for a new label**, which is the case they most exist for: an hour of
  work on something never written is the work most easily lost. `isDirty` was gated on having been saved, so a
  document with no record behind it could never be dirty. The baseline starts at the seeded document instead,
  so an untouched editor is clean and the first edit is not.
- **Two new error lines broke a `v-if` chain they were inserted into.** `v-else-if="cannotExport"` rebound
  onto `loadError`, so a failed open suppressed the only explanation beside a disabled Export button, and an
  export error could show two messages at once. They sit after the pair now rather than between it.
- **A failed open kept complaining after a successful save**, because `loadError` was set and never cleared.
- **A delete that 404s left a row nothing could clear.** A label that is already gone is a delete that got
  what it wanted.
- **A failed list showed "Nothing saved yet".** The request failing leaves the list empty too, so the empty
  state and the error appeared together — telling a reader their work is gone at the same moment as telling
  them the server could not be reached. Found by the test written to prevent exactly that.


Phase 6, stage 7 — the landing page draws all three.

- **Three regimes, rendered live rather than pictured.** `docs/DESIGN.md` has always asked the front door for
  "the three types"; it drew one. GHS and FDA food now resolve through their own engines in the browser
  alongside the retail label, each captioned with what it checks and the source it checks against. The page's
  claim is that it draws labels rather than showing images of them, and drawing one of three was the weakest
  version of that.
- **The food sample declares `marzipan (almonds)`, not `almonds (almonds)`.** `docs/BACKLOG.md` records the
  editor's seed declaring an allergen against an ingredient already named for it — a demonstration that
  demonstrates nothing. An ingredient whose name does not reveal its allergen is the case the parenthetical
  exists for, and the front door is where it earns its place. The showcase documents are declared in the view
  rather than borrowed from the store, because the editor's seeds exist to be edited and these exist to be
  looked at; sharing them would let a change to the editor's starting point silently redraw the front door.
- **The browser test counts three, and reads something the page cannot fake.** It asserted one visible
  canvas, which would have gone on passing if two of the three stopped resolving. Counting them and reading
  each `<title>` was the first attempt and was barely better: the title is a prop the caller passes, so
  pointing all three canvases at one layout drew the same label three times and the titles still read
  correctly. It now asserts the three distinct stock sizes, which `LabelCanvas` derives from the resolved
  layout rather than from anything the view hands it.
- **The showcase documents have a test, which is how the two defects in them were meant to be found.** A "2
  percent or less" statement grouped a 10% sugar and a 5% butter, and eight servings did not reconcile with
  the declared net weight — both found by hand, and neither would have been found again after the next edit.
  They live in `landingSamples.ts` now, because a const inside a `.vue` script block is reachable by no test,
  and both go through `runRules`: nothing against the food label, and exactly the two documented pictogram
  omissions against the chemical one, asserted exactly so a third cannot arrive behind them unnoticed.

### Fixed

- **`README.md` said "Phase 3 of 8 complete", 376 tests, and that the GHS label was next.** GHS shipped in
  phase 4 and the food label in phase 5. The status now says what is true, including the part that is not
  finished: scanning a real product barcode with a phone is still unverified, because a fake camera reading a
  synthetic frame says nothing about focus, glare or a curved pack.

### Added

Phase 6, stage 6 — persistence. Saved labels, as an API. No user interface yet: the list, the `/labels/:id`
route and the save experience are about the editor rather than about storage, and are the stage after this.

- **`LabelDocument`, with `data` stored as `Mixed` and judged by Zod.** The shape of a label is described
  once, in `schemas.ts`, and the persistence routes validate against the same description the export routes
  are built from. Restating three large label-data shapes in a second schema language would be a second
  source of truth for one set of facts — the drift `getSymbologyConstraints` was introduced to end. The trade
  is that nothing at the database level checks `data`; the API is its only writer, and it checks every write.
- **Five routes under `/api/labels`** — list, create, read, replace, delete. The list omits `data`, in the
  query rather than by stripping it afterwards, so the cost of listing does not grow with the size of the
  labels in it. `PUT` rather than `PATCH`, because the editor holds the whole document and merging a partial
  update into a discriminated union is where a `us-food` label still carrying a `gtin` comes from. A
  malformed `ObjectId` is a 404 and not a 500: it is a request for a label that does not exist, and letting
  Mongoose's cast error through reports a server fault for a client's typo.
- **What was validated on the way out is what is served.** Parsing a stored document and then sending the
  original checks nothing a client can see: zod strips keys it does not recognise, so a `data.gtin` left on a
  us-food label by an older shape parsed clean and the unsanitised original went out regardless. That is the
  same defect the replace on `PUT` exists to prevent, arriving from the other direction — and a stale value
  that reaches a client is a value that can be sent back.
- **A document is parsed again on the way out.** A stored document is untrusted input the moment the schema
  moves, and one saved under an older shape that silently deserializes into something the engine mis-draws —
  or that a rule then judges — is the class of defect this project keeps finding by review and never by its
  suite. A label that no longer validates is reported with its id rather than served.
- **`stock` is required on a saved label** where the export request treats it as optional and falls back to a
  default. A saved label records the stock it was designed at; inheriting `DEFAULT_UPC_A_STOCK` would mean
  that changing that constant silently resizes every label already stored against it, and the resize would
  first be visible in a PDF somebody had already sent to a printer.
- **A saved us-food label gets the same cross-field checks a posted one does.** `.refine` returns something
  that is no longer an object and `.omit` is an object method, so the saved shape has to be built from the
  unrefined base — and would have been validated more weakly than the same label sent to the exporter. The
  refinement is named and reapplied, and a test fails if it stops being.
- **`/health` reports the connection, and answers 503 without one.** Phase 8 puts an ALB target group behind
  it, and a task that reports healthy without a database holds a broken instance in service. The status is
  injected rather than looked up, for the reason `webRoot` already is: `createApp` builds the same
  application every time it is called, and importing mongoose into it would make every route test that asks
  about a PDF depend on a live connection.
- **An edit no longer re-dates the label it edits, and still clears what an older shape left behind.** A
  replacement body carries no `createdAt`, so mongoose's replace branch wrote the current time into it and
  every `PUT` reported the label as newly created — unnoticed, because the test for replacing one asserted
  only its name. Updating the known fields with `$set` fixed the date and broke the replacement: a field from
  a schema that has since moved on survived every edit, and would become live label data again the day its
  name was reused. So the replace stands and `createdAt` is carried across it explicitly. Both halves have a
  test that fails without them: drop the carried date and the first fails, swap back to `$set` and the second
  does.
- **A second `mongod` starting alongside the first no longer has its data directory deleted, in either
  direction.** The sweep that
  bounds what a `SIGKILL` leaves behind reads a directory with no recorded owner as abandoned, and the owner
  was only recorded once `mongod` had finished starting — leaving seconds in which a concurrent run would
  delete a directory that was very much in use. The claim is written before the sweep runs and handed to the
  `mongod` pid afterwards. Two wrappers started together now both come up healthy with both directories
  intact.
- **The label list sorts on an index.** An unindexed sort runs in memory against a 32 MB ceiling, which is a
  long way off for a collection of labels and a 500 with no obvious cause when it arrives.
- **A test ties the schema's label types to the ones the model accepts.** The union restates them because each
  arm carries a different `data` schema, so the arms cannot be derived from a list — but the two lists
  agreeing can be asserted, and has to be: a type in one and not the other turns a request the schema accepts
  into a 500 from the Mongoose enum validator. That is the same two-sources-of-truth failure this stage exists
  to avoid, one level up from where it was being avoided.
- **The wrapper's owner file is renamed into place rather than written over.** A plain write truncates first,
  so a neighbour's sweep reading it in that window got an empty string — which parses to zero, fails the
  liveness test, and reaches the one conclusion that must never be reached by accident: that a live database's
  directory is free. The Y4M fixture already writes itself this way for the same reason.
- **`templateId` is not in the model** that `docs/DESIGN.md` sketches. It has no referent — `templates/`
  exports element maps and defaults rather than identified templates, and `labelType` already selects which
  `layOut*` function runs. A field naming nothing gets filled in with something arbitrary and then read as
  meaningful.

### Changed

Phase 6, stage 6 — persistence. The first of two parts: nothing new works yet, and one file learned to share.

- **The server now refuses to start without `MONGODB_URI`, and everything that boots it supplies one.**
  `env.ts` has argued since it was written that reading config at each use site "defers a missing database URI
  until the first request that needs it, which in a container means a task that reports healthy and then 500s
  under traffic" — the variable was only optional because there was nothing yet to store. `blankAsAbsent`
  still wraps it, so an ECS variable declared with an empty value is reported as *missing* rather than as
  failing a non-empty check, which is the difference between looking at the task definition and looking at the
  schema.
- **Making it required exposed four tests that were passing on the wrong thing.** Every case in `env.test.ts`
  built its environment from scratch, so once the URI was mandatory the three asserting `Invalid environment`
  threw on the missing URI rather than on the port or the `NODE_ENV` they name — green, and true with their
  own subject deleted. They now vary one field against a complete base environment. Confirmed by removing the
  TCP upper bound: "rejects a port above the TCP maximum" fails, where before it would not have noticed.
- **`verify:build` and the browser suite start a real `mongod` rather than being handed a stub.** Both boot
  the shipped artifact, so both stopped working the moment it demanded a database — `verify:build` exited 7 on
  a health check that never answered. `mongodb-memory-server` rather than a container, so a clean checkout
  with no Docker still runs the whole suite, and `scripts/serve-with-memory-mongo.mjs` sets one variable and
  imports the built `server.js`, so what is verified is still the artifact. `docker compose up -d`, an
  `apps/api/.env.example` and a README note cover the one case that does want a database outliving its
  process: `npm run dev`, which the required variable had quietly broken. The template sits in `apps/api/`
  rather than the repository root because `dotenv` resolves `.env` against the working directory and npm runs
  a workspace script from that workspace — a root `.env` is read by nothing, which was harmless while every
  variable was optional and a failure to start the moment one was not.
- **The browser suite gets its database from the same wrapper, which is what makes its lifetime simple.** The
  first attempt owned a `mongod` in `playwright.config.ts`, and that config is re-imported in every worker —
  the behaviour the Y4M fixture already works around with an atomic rename — so it needed a guard to avoid
  starting one per worker, a teardown to stop it, and an exception for workers that construct `webServer`
  without ever starting one. Measured, the guard did work: the config loads six times here and one `mongod`
  started. It was still the wrong owner. `--list` started one, a failed `webServer` left one behind, and the
  global teardown ran before the server it was serving had stopped. Started inside the process Playwright
  already manages, all three stop being possible and the guard, the teardown and the exception all go away.
- **The wrapper cleans up after the failures it exists to catch, including the ones that arrive late.** A
  server that throws on the way up is precisely what `verify:build` is for, and letting that take the wrapper
  down orphaned the `mongod` — reproduced, and flatly contradicting the comment above it claiming none was
  left behind. A `try` around the import was not enough either: an error thrown *after* the module evaluates,
  which is what a failed `listen` is, reaches neither the `catch` nor anything Node installs by default.
  `uncaughtException` and `unhandledRejection` now do, and the signal handlers are registered before the
  database is created rather than after. Proven with a deliberate throw 300 ms after listening: no process
  and no directory survive it.
- **The sweep asks whether the `mongod` is alive, not whether the wrapper is.** It asked the wrong process:
  `mongod` is a child that outlives a wrapper killed outright, so a later run would find the wrapper gone and
  delete the wiredTiger files out from under a database still using them — the precise hazard the comment
  claimed to prevent. Each run now records its `mongod`'s pid beside the directory and spares any directory
  whose recorded owner still answers. Demonstrated with three planted directories: a dead owner and an
  ownerless one are removed, a live owner is left alone.
- **`verify:build` notices a server that has already exited.** The health budget was spent in full on a
  process that had died in one, reporting a timeout for a crash — the same misdirection the budget was
  widened to remove, just slower. It checks the pid each time round and now says so in a second.
- **What a `SIGKILL` leaves behind is bounded at the other end.** A graceful stop cleans up after itself —
  verified by signalling the wrapper directly — but Playwright does not always let it finish, and nothing
  survives being killed outright. So each run sweeps the directories left by runs whose process is gone and
  spares any whose process is alive, which is what makes it safe when `verify:build` and the browser suite
  overlap. Demonstrated with a planted dead pid and a live one: the first is removed, the second is not.
- **A connection string has to be one mongoose can dial, not merely non-empty.** `blankAsAbsent` maps only
  the empty string to absent, so `MONGODB_URI="   "` was a *present* value that satisfied a non-empty check —
  booting a server that reports healthy and fails at first connect, which is the precise deferral this change
  was made to prevent. The scheme is checked instead, so `localhost:27017` and a stray `postgres://` are
  refused at startup where the message can still name the variable.
- **`verify:build` waits thirty seconds for health, and says so when it does not get it.** Ten was tight
  enough to expire on a slow start now that a `mongod` comes up before the server listens — seconds, not
  minutes, since `mongodb-memory-server` fetches its binary during `npm ci` rather than at boot. An earlier
  version of this entry claimed that download happened here and budgeted ninety seconds for it; the cache
  directory says otherwise, and a budget padded for something that does not happen only delays a real hang.

- **What a label is now lives in `apps/api/src/labels/schemas.ts`, not inside the export routes.** The three
  request schemas and the `toX` mappers that reconcile Zod's `string | undefined` with `label-core`'s
  genuinely-absent optionals were module-local to `routes.ts`, which was fine while exporting a PDF was the
  only thing that needed to know the shape of a label. Saving one needs the same answer, and writing a second
  description of the same fields is how two sources of truth for one set of facts get created — the drift
  `getSymbologyConstraints` was introduced into this very file to end, when each side carried its own copy of
  the payload length and the magnification range and could disagree without a test failing. `routes.ts` goes
  from 752 lines to 277.
- **The move is a move.** Every declaration is byte-identical to the one it replaced, bar three signatures
  prettier reflowed because `export ` pushed them past the print width, and **no test file was edited** — 918
  tests pass against code that was only relocated. That property is the whole reason this is its own commit:
  a refactor that needed its tests changed to stay green is not a refactor, and the claim is worth being able
  to check at a glance rather than inferring from a diff that also adds a feature.

### Added

Phase 6, stage 5b — the camera. **Done-when #1**, as far as a headless browser can carry it.

- **A scanner in the retail form**, reading through whichever engine the browser has. The read goes to
  `store.applyScan`, so nothing here decides what may become a GTIN-12 — `normaliseScannedGtin` does, and it
  is the only thing permitted to.
- **The ponyfill rather than the polyfill.** The polyfill assigns `globalThis.BarcodeDetector`; a library that
  patches a global is one whose absence is untestable and whose presence is invisible.
- **The `.wasm` ships in the bundle.** zxing resolves it from jsdelivr by default, which would make a label
  editor stop scanning when a CDN has a bad day, put a third party in the path of a shopper's camera, and
  breach the policy the API serves this client under.
- **The Content-Security-Policy gains `'wasm-unsafe-eval'`, and nothing else.** `script-src 'self'` forbids
  `WebAssembly.instantiate`. `'unsafe-eval'` would have worked and would also re-enable `eval` and
  `new Function` for the whole application, which is the grant this policy exists to withhold.
- **A scan-back test, which `docs/DESIGN.md` calls the one that actually matters.** The symbol the camera
  reads is drawn by `layOutUpcALabel` and rasterised into the frames Chromium serves as a camera, so it
  asserts what no unit test can: that what the engine draws is what a reader reads back. The fixture decodes
  its own frame before writing it, because an undecodable one would otherwise surface as a browser test timing
  out with no reason given.

### Fixed

- **The browser's own detector is now trusted only as far as it reads.** `getSupportedFormats()` is a claim,
  not a demonstration: headless Chromium reports `upc_a` and `ean_13` and then returns an empty array from
  every `detect` call, against a frame zxing reads immediately. A user cannot tell that from a camera that
  will not focus — they hold the phone steadier and give up. After eight seconds of reading nothing, the
  frames go to zxing instead. Eight and not the two it started at: a barren frame is usually just aiming, and
  two seconds downgraded a working platform decoder on any device where someone took a moment to line the
  pack up.
- **The camera is asked for 1280×720.** The default stream is 640×480, which puts a UPC-A module at about
  five pixels once the pack is far enough away to fit in frame, and five is under what the reader needs.
- **`ref="video"` bound to nothing.** The composable owned the ref and the component assigned it across, which
  vue-tsc reported as an unused local and Vue never populated: `play()` was called on nothing and the camera
  sat paused with no frames while the status read "scanning". The component owns the element now and hands it
  over.
- **A camera handed in was reported as a browser without one.** `start` checked `navigator.mediaDevices`
  before using the injected stream, so every test in jsdom answered `unsupported`. That check belongs to the
  real implementation, which is the only thing it is knowable about.
- **Two browser tests that passed without scanning.** The editor opens on the GTIN the fake camera carries, so
  "the field contains the scanned value" was true before the camera was opened — both passed in 590ms. Every
  scanner test now moves the field off its default first.
- **One `zxing-wasm` in the tree, pinned rather than ranged — the scanner was running one version's
  WebAssembly under another version's loader.** `detector.ts` resolves the `.wasm` from *this* package and
  hands the URL to `setZXingModuleOverrides`, while the Emscripten glue that loads it comes from whichever
  copy `barcode-detector` resolved; `barcode-detector@3.2.2` pins `zxing-wasm` to an exact `3.1.3`, so the
  root's `^3.1.4` — added for the fixture that rasterises the frames — hoisted 3.1.4 and split the pair. The
  two are not interchangeable and they do not say so: 3.1.3's reader is 1,093,289 bytes against 3.1.4's
  953,527, the import and export names still line up, the module instantiates, and the first `detect()` then
  spins in WebAssembly for ever. No exception, no console output, no failed request — the page's main thread
  simply stops, and it presents as a camera that has gone quiet. Both manifests now pin the version
  `barcode-detector` pins, and `wasmPairing.test.ts` asserts the single copy by resolved path, so the guard
  keeps holding when that pin next moves.
- **A frame that threw did not count as a frame that read nothing.** `barrenTicks` advanced only when
  `detect()` resolved empty; a rejection was swallowed on its own, so a detector that threw on every frame —
  which is what Chromium reports when the platform's barcode service is unavailable — never spent its trial
  window and never lost the camera. The one failure the window exists to rescue was the one it could not see.
  Both outcomes now go through `symbolsIn`, which has read nothing either way.
- **The fake-camera fixture downloaded its reader from jsdelivr.** `assertDecodes` calls `readBarcodes` in
  Node without overriding `locateFile`, and zxing-wasm's default points at `fastly.jsdelivr.net`. It runs at
  `playwright.config.ts` module scope, so the whole browser suite fetched a megabyte from a CDN before the
  first test and died at config load without a network — the client refuses to do this for reasons that apply
  just as well to the fixture checking it. It now reads the bytes off disk with `wasmBinary`, which was
  confirmed by running the config with `fetch` blocked: clean with the override, `Aborted(both async and sync
  fetching of the wasm failed)` without it.
- **"The WebAssembly comes from the bundle" assumed zxing had run.** The test required at least one `.wasm`
  request, which is true only where the platform's own detector failed to read — the same operating-system
  assumption that put `data-scan-engine="native"` in a test that would have failed on `ubuntu-latest`. The
  same-origin assertion holds everywhere and stays unconditional; the premise is now tied to whether `zxing`
  was actually observed on the status element, recorded by a `MutationObserver` because a successful scan
  closes the panel before the test could read it. The scanner spec also gets a 60 s test timeout: a 25 s
  assertion inside Playwright's default 30 s, on a path that spends eight seconds on the native trial, turned
  a useful mismatch into a bare timeout.
- **The fallback's own tests stopped testing it when the window moved.** Widening the trial from two seconds
  to eight left one sleeping a fixed five, so it timed out waiting for a swap that had not happened yet — and
  left the other asserting the detector was *still* native at 2.6 seconds, which it now is whatever the code
  does. That one had been written for the abandoned comparison and claimed a behaviour the scanner does not
  have: the swap is unconditional. Both now walk a fake clock to the near and far edges of the exported
  `NATIVE_TRIAL_MS`, so they track the constant instead of a number typed beside it, and they assert what
  ships — barren at the near edge, swapped at the far one, whether or not zxing reads either. Eight seconds
  of real sleeping per assertion became 504ms for the file.
- **Two recorded causes for that hang were wrong, and are corrected where they were written.** It was first
  read as `WebAssembly.instantiate` hanging, which retired the sharper fallback that offers zxing the frame
  native failed on; then as the Content-Security-Policy refusing a CDN request, which is why
  `setZXingModuleOverrides` was imported statically while the detector beside it was not. Neither survived
  being run: the ponyfill requests nothing until a `BarcodeDetector` is constructed, and that is after the
  override is set either way. Both imports are dynamic again, so the glue and its megabyte are fetched when
  the camera opens rather than on every page load.


### Added

Phase 6, stage 5a — turning what a scanner read into a GTIN-12, or refusing to.

- **`normaliseScannedGtin` in `label-core/src/gs1/`.** A camera hands back whatever the symbol carried and
  the retail form takes twelve digits; those are not the same thing. It narrows the one read GS1 defines as
  lossless — a GTIN-12 *is* a GTIN-13 with a leading zero — and refuses the rest by name rather than by
  truncation. **It never recomputes a check digit**, because the most common real defect in a supplied GTIN is
  a transposed digit and an engine that repairs one silently accepts the wrong product.
- **Paste goes through it.** `maxlength="12"` is right for typing and wrong for a paste: it keeps the first
  twelve characters of a 13-digit read, so the *check digit* is what falls off. Most truncations then fail
  that check — but **about one in ten passes it**, measured at 527 of 5,000, and becomes a structurally valid
  GTIN naming a different article with nothing said. A paste shorter than eight characters is a fragment and
  is left alone.
- **A refused read is announced, not merely shown.** A refusal a screen reader never hears leaves the field
  unchanged and silent, which is the state the feature exists to avoid.

### Fixed

- **Three claims of my own, corrected by measuring them.** The first: a 13-digit scan was described as
  producing a "silent non-check". It does not — the engine refuses to draw and the editor says "A GTIN-12 is
  exactly twelve digits", with zero findings. `findings: 0` means nothing ran, not everything passed, and that
  is the second time this phase the distinction has been got wrong.
- The second: naive truncation was described as producing a plausible wrong product. The check digit catches
  it, and the reason is exact — the dropped digit sits at an odd index counted from the right, so it carries
  weight 1, and the check digit survives truncation **if and only if that digit is zero**, which is precisely
  the lossless case. The refusal exists for the error message, not for safety: `slice(1)` would be caught, and
  reported as a wrong check digit about a barcode with nothing wrong with it.
- The third, and the worst: the test that measured the claim above generated every payload with
  `padStart(12, '7')`, so all 2,000 codes began with a 7 and the one interesting branch never ran. Mutating
  its expectation to a nonsense number still passed, while the docblock cited it as evidence. It now covers
  all ten leading digits and asserts that it does.
- **A regex that had been corrupted into control characters.** `[\s -]` had become `[\s\x00-\x1F]` through a
  shell-escaped mutation command, and every test passed either way. Replaced with `trim`, which is all the
  behaviour that can actually be justified.
- **A vacuous paste test.** jsdom does not insert on paste, so asserting the field equalled the value it
  already held proved nothing — removing the paste handler left it green.


### Added

Phase 6, stage 4 — the responsive collapse. **Done-when #3.**

- **Below 1024px the editor's three panes take turns behind a Form / Preview / Checks control.** They do not
  shrink: the editor is desktop-first because a phone is a bad place to lay out a 100 × 150 mm label, and
  three squeezed columns would be worse than one usable one. `docs/DESIGN.md` names one threshold, and `lg` is
  exactly 1024 in Tailwind v4 — so no `--breakpoint-*` token was added. 375 / 768 / 1024 / 1440 are four
  widths to verify at rather than four breakpoints, which is what the plan had assumed.
- **A tablist, where the zoom control beside it is a group of pressed buttons.** Zoom is a set of independent
  states of one thing and `aria-pressed` says so; this switches which of three regions is displayed, which is
  what `tablist` / `tab` / `tabpanel` describes. Forcing them to match would announce one of them wrongly.
- **Following a finding goes to the canvas it outlines.** Below `lg` the canvas is not on screen when the
  findings are, so without this the interaction the editor is built around silently does nothing on a phone —
  worse than not offering it.
- **The masthead fits 375px.** Found by looking at a screenshot: the label-type select and the export button
  did not fit on one line and "Export PDF" was cut off at the window edge, while every assertion passed,
  because a clipped button is still visible and still clickable by its accessible name.
- **Browser tests at the four widths.** This is the file jsdom could not have written: it has no layout
  engine, cannot evaluate a media query or resolve a `lg:` variant, and would report all three panes visible
  at every width.

### Fixed

- **A required dimension left blank now holds `NaN` rather than the empty string.** `v-model.number` hands
  back the original string when `parseFloat` gives NaN, so clearing a container dimension wrote `''` into a
  field the type declares as `number`.
- **The entry in `BACKLOG.md` calling that a false clearance was wrong, and is corrected rather than
  quietly dropped.** It said the empty string multiplied out to a zero-area panel and cleared every 101.7
  rule. The arithmetic is right — `'' * 240` is `0`, and `isNetQuantityZoneRequired(0)` is `0 > 5` — and the
  path is not: `assertContainerDrawable` reaches the container first and `Number.isFinite('')` is `false`
  because it does not coerce, so the label never resolved and no rule ever ran. It was written from reading
  the predicate rather than running the path, and said so approvingly. Reading a predicate tells you what it
  returns for an input, and nothing about whether that input arrives.
- **A mutation that killed nothing, which was the more useful result.** Removing the `lg:` from the grid's
  column template left all nine collapse tests green, because the panes are shown and hidden by their own
  classes — while the one visible pane sat in a 380px column on a 375px screen and the editor scrolled
  sideways. Visibility and fit are two claims and only one was being made.


### Added

Phase 6, stage 3b — the rule catalogue. **Done-when #2.**

- **`/rules` lists all thirty-four encoded rules, generated from `listRules()`.** Nothing on the page is
  written by hand, which is the whole point: a hand-written catalogue is a second description of the rule set,
  and it goes stale the first time someone adds a rule and forgets the page — leaving a document claiming the
  tool checks something it does not. The page calls the same function `runRules` dispatches through, so a rule
  a user can read about is a rule that runs.
- **Every provision, not just the primary.** Sixteen rules report under more than one paragraph, so the entry
  renders `citationsOf` — 68 distinct provisions across the set. `ghs/signal-word-precedence` shows both CLP
  Article 20(3) and 29 CFR 1910.1200 Appendix C, rather than telling a US labeller their signal-word rule comes
  from an EU regulation.
- **A citation with a reference and no title renders as the reference.** That state is legitimate rather than
  missing data — `untitled()` drops an inherited title rather than composing one, because writing a description
  of a regulated provision would be this project authoring regulatory text — and the page shows what is known.
- **Registry order is preserved within each section.** It is ordered as a person would check a label, and
  sorting it into something tidier would throw that away for nothing.
- **`SiteHeader`, mounted by the reading routes rather than wrapping everything.** A global shell would sit
  above the editor too, and the editor is a full-height three-pane application with its own header and its own
  `h-screen` scroll contract — a band of chrome would push the canvas off the bottom of the window. It sits
  outside `<main>`, so the page has a `banner` landmark and a skip link lands past the nav rather than on it.
- **The button recipe is one constant, and carries no size.** The landing page's call to action and the
  editor's export control had already drifted — `px-4 py-2` against `px-3 py-1.5` — and that difference is real
  rather than drift, since one is a primary action and the other a toolbar control. `BUTTON` holds the border,
  hover and focus treatment; callers add their own scale. Flattening them would have been a visual regression
  dressed as a cleanup. The canvas zoom control deliberately keeps its own: its background is conditional on
  `aria-pressed`, so sharing would mean parameterising away everything that was shared.
- **The tests compare the page against the registry, never against a typed number**, in jsdom and in the
  browser alike. A spec asserting "34 rules" would pass a page that had stopped rendering one and been updated
  to match, which is the hand-written catalogue's failure moved into the test file.

### Fixed

- **`text-chrome-500` reached for the citation lines again.** It measures 3.01:1 on `chrome-900` and the
  guardrail in `theme.test.ts` exists because it was used for the citation lines on the landing view once
  before. It caught the same reach on the catalogue's authority column within a minute of it being written,
  which is the argument for enforcing a palette rule rather than documenting one.


### Added

Phase 6, stage 3a — every provision a rule enforces, declared.

- **`Rule.citations`, and `citationsOf`.** `citation` is the primary a finding inherits, but **sixteen of the
  thirty-four** rules override it per finding. The thirty-four primaries cover **31 distinct provisions**; the
  rules between them cite **68**. So a catalogue generated from `citation` alone would have answered under half
  of the question `/rules` exists to answer. `us-food/dual-column-form` would have shown 101.9(e) and hidden
  (e)(1), (e)(2) and (e)(3); `us-food/nutrition-rounding` would have shown 101.9(c) and hidden twelve nutrient
  paragraphs.
- **`ghs/signal-word-precedence` no longer misattributes its own authority.** It carries CLP Article 20(3) as
  its primary and emits 29 CFR 1910.1200 Appendix C whenever the label's regime is `us-osha`, so a catalogue
  showing the primary alone would have told a US user their signal-word rule comes from an EU regulation. Both
  are listed now.
- **`citations.test.ts` runs every fixture and fails on any provision a finding cites and no rule declares.**
  It found seventeen on its first run — the exact measure of what the catalogue would have hidden. The check is
  a test rather than a throw inside `finding()` because several references are looked up from tables at
  judgement time, and a rule citing a real provision nobody had listed would otherwise crash a user rather than
  fail a build.
- **Derived where a table exists, written out where one does not — and the difference is recorded.** The
  rounding rule's thirteen paragraphs come from `NUTRIENTS` and the SI exemptions from their own table, so
  neither can drift from what the rule reads. `us-food/nutrition-type-size` is written out instead, because
  (d)(7)(iii) is cited from the check body rather than from `minimumsFor` and a derivation would have looked
  tidier while quietly omitting one.


### Fixed

Phase 6, stage 2b — the dual column, corrected on three counts. Source: 21 CFR 101.9(e), (e)(1), (e)(2) and
(e)(3), read from the eCFR on 2026-09-13.

- **A second column is drawn where there are figures to put in it.** `columns.mode === 'dual'` is a request
  and was being read as the answer, so a panel with no second amounts was drawn with both headings above a
  single column of numbers. (e)(1) requires headings "accurately describing the amount per serving size …
  **that are being declared**", and a heading over a column that does not exist describes nothing that is
  being declared; the opening of (e) says it from the other side, since "equal prominence shall be given to
  **both sets of values**" presupposes two sets. Such a panel is now drawn as the single-column panel it is,
  and the engine's omission reports the column that was asked for and not drawn.
- **The first column prints the percentage the label declares.** The dual branch called
  `printedPercentDailyValue` for both columns, which ignores `declaredPercentDv` — so the panel printed the
  *correct* percentage while `us-food/nutrition-percent-dv` read the document and reported the wrong one. The
  artefact and the finding contradicted each other, and the mis-declared-percentage defect was undrawable on
  every dual-column label: the rule could not be right about that panel in either direction. The second
  column derives its own, because nothing in `UsFoodNutritionFacts` declares one for it.
- **`us-food/dual-column-form` reports a column carrying one figure of fourteen** — `FDA_DUAL_COLUMN_INCOMPLETE`
  under **(e)(2)**, which requires the quantitative information "for the form of the product as packaged **and
  for any other form**". The engine emits the second-column band as soon as any single nutrient carries a
  second amount, which is correct, and left the form rule clearing a panel whose second column was a
  fourteenth full. (b)(12)(i)'s mandate satisfied by one number.
- **All four dual-column fixtures were themselves that defect.** Each carried `secondAmounts: { 'total-fat':
  7.5 }` and nothing else, so every fixture proving the dual-column rules work was built on a panel declaring
  a second form for one nutrient. Each is written to provoke one defect in the *form* of the panel, and a
  fixture wrong about anything other than its own defect can pass for the wrong reason.
- **A second-column Calories figure is no longer lost in silence.** The dual branch draws Calories in its own
  block above the nutrient rows, and that block carries one figure — so `secondAmounts.calories`, which the
  rail offers a box for, was accepted, stored and dropped, while the new (e)(2) check scanned only nutrient
  rows and cleared the panel as complete. Whether a dual panel should carry two Calories figures is a question
  for 101.9(e)(6)(i)'s display, which is an illustration rather than a paragraph and has not been read, so the
  engine does not invent the drawing — it records the omission.
- **The engine and the panel now agree about how wide the panel is.** The engine sized it on
  `columns.mode === 'dual'`, the request, while the drawing decides on the figures — so an unfilled dual
  request was drawn as a single column at the width of two. Both ask `willDrawSecondColumn`.
- **An omission that blamed the wrong thing.** Two causes reach "a second column was asked for and not drawn"
  — a tabular panel the engine cannot draw, and any panel given no figures — and one reason was written for
  both, citing (e)(6)(ii)'s unbuilt tabular display at a vertical panel that simply had no amounts in it. An
  omission exists to explain itself, so the wrong explanation is worse than a vague one.
- **The (e)(2) finding said "first column only" about a nutrient declared only in the second.** It counted
  value cells per row and never asked which column the survivor was in, pointing the reader at the one column
  that did carry the figure. The column edges are read off the headings, which are anchored at them.
- **A comment that had been repeated without being checked.** `nutritionPanel.ts` recorded that a dual panel
  with no second amounts is "exactly what the rail's checkbox produces, since it seeds headings and has no
  field for the figures". The rail has had a box per nutrient since the displays were made reachable from the
  editor. The state is reachable for a duller reason — the boxes start empty — and the wrong reason had been
  copied into four further places before anyone looked at the rail. Corrected at all five.

### Added

Phase 6, stage 2a — a browser, at last.

- **Playwright, against the built artifact rather than the dev server.** Six phases of this project have been
  verified entirely in jsdom, which has no layout engine: it cannot say whether an element is visible, what it
  measures, or whether two things overlap. "Preview == print" has therefore held by construction and by
  assertion without anyone having looked. Scoped as `docs/DESIGN.md` scopes it — critical paths, not a suite —
  because a browser test is flaky in proportion to how much of it there is.
- **The Content-Security-Policy question is answered.** `apps/api` mounts helmet at its defaults, and until
  stage 1 it served only JSON, so no browser had ever run a page under that policy. It runs clean: no
  violations, no console errors, no failed requests, and the stylesheet is applied rather than merely served.
  Confirmed to be a real check by adding an inline script to `index.html` and watching it fail with
  `script-src-elem blocked inline`.
- **The dual-column nutrition panel has been looked at.** It draws its two column headings side by side, which
  is the thing jsdom could never confirm — two headings at the same x are one heading on top of another, and
  every resolved-layout assertion passes either way.
- **`e2e/` is type-checked**, which it was not. `npm run typecheck` walks the workspaces and the browser tests
  sit outside all of them, so a type error there would have surfaced only when Playwright ran. It found one
  immediately, in the CSP collector.
- **The CSP collector asserts its own binding.** Had `exposeFunction` failed to bind, it would have reported
  zero violations forever and the assertion would have passed by finding nothing rather than by there being
  nothing — a harness certifying what it never checked, which is the same defect as a rule doing it.

### Fixed

- **A browser test that claimed more than it checked.** `draws the second column beside the first` measured
  the two *headings* and passed on a panel that has no second column of values at all — the rail's checkbox
  seeds headings and has no field for the figures. Renamed to what it checks, and joined by one that asserts
  the engine reports the column as undrawn. A test certifying content that was never drawn is this project's
  signature defect wearing a different hat.

### Removed

- **`cors()`, which was answering every request with `Access-Control-Allow-Origin: *`.** Nothing here makes a
  cross-origin request: Vite proxies `/api` and `/health` in development, and in production this server *is*
  the origin because it serves the client. The wildcard solved a problem neither mode has, and invited any
  page on the internet to call this API from a visitor's browser. It cost little on a stateless endpoint that
  takes JSON and returns a PDF — it stops being cheap at saved labels, which put user data behind these
  routes, and at the vision endpoint, which spends money per call behind a key. Found by a security pass
  before stage 2; closing it now was one line, and closing it after either of those would have been a
  migration. `cors` and `@types/cors` are gone from `apps/api` with it.

### Security

- **`qs` 6.15.3 → 6.16.0 and `morgan` → 1.12.1**, the two advisories reachable from production dependencies
  (a `qs` array-limit bypass and a denial of service via an attacker-controlled `isBuffer`). Both arrive
  through `express@5.2.1`. The three that remain are dev-only — `vitest`, `@vitest/mocker` and `esbuild` —
  and are recorded in `docs/BACKLOG.md` rather than fixed by forcing a test-runner major inside a security
  change.
- A pass over the repository found **no secret ever committed**: no `.env` or key-shaped file in any of the 46
  commits, and no `sk-ant-`, `AKIA`, `mongodb+srv://…@`, `ghp_` or PEM block anywhere in the history. The
  browser bundle carries no secret either, which is one of phase 8's done-when items confirmed early.
- The static handler stage 1 added was checked against the obvious ways to escape it. `server.js`, its source
  map and the vendored TTFs all sit outside the served root and 404; `../`, percent-encoded `%2e%2e%2f` and
  `....//` traversal all 404; and no source map is emitted into the served directory.

### Added

Phase 6, stage 1 — one artifact, verified by running it.

- **`apps/api` serves `apps/web`'s build.** `npm run build` now produces a single deployable thing: the
  client is copied into `apps/api/dist/public` and the server serves it from the same origin as the API it
  calls. This is the one assumption phase 8's deployment rests on — one ECS service rather than two — and
  confirming it locally cost nothing, where discovering it on a first deploy would not have.
- **The copy happens after tsup, not before.** `clean: true` empties `dist/` when tsup starts, so a client
  copied in earlier is deleted by the build that was meant to ship it. `publicDir` takes a single path and
  the fonts already have it, so the client travels by `onSuccess` instead.
- **The static root is resolved from a candidate list**, the same shape as `renderPdf.ts`'s `resolveFontDir`
  and for the same reason: one relative path cannot serve both the source tree and the bundle. Resolving
  `../../web/dist` at runtime would work from a checkout and find nothing in a container shipping `dist/`
  alone. `undefined` is an ordinary answer — the API is a working JSON server without a client in front of
  it, which is what `npm run dev` serves while Vite proxies across.
- **`createApp` takes the client root rather than finding it.** Resolving inside would make every route test
  depend on whether `apps/web/dist` happened to exist: `GET /nope` would 404 as JSON on a clean checkout and
  return the client after a build. `server.ts` decides, tests state it, and `verify-build.sh` exercises the
  real resolution against the real artifact.
- **The history fallback declines three things.** `createWebHistory` makes a deep link a real navigation, so
  `/rules` has to return the client — but not `/api/labels/nope`, which needs its JSON 404 rather than a page
  of HTML carrying a 200; not a non-GET; and not a path whose last segment has a dot, because answering a
  missing asset with `index.html` turns a broken reference into a page that half-loads and reports nothing.
- **What it declines is matched by path segment, not by string prefix**, which the first cut got wrong in
  both directions at once: `startsWith('/api/')` missed bare `/api`, so the path most likely to be typed by
  hand came back as the client with a 200 on it, while `startsWith('/health')` would have swallowed any later
  client route beginning with those letters and 404'd `/health-report` instead of serving the page.
- **Fingerprinted assets are cached for a year and immutably; the entry point is not.** Vite changes the
  filename whenever the bytes change, which is the whole point of content hashing and is what makes the long
  cache safe — serving them at the default `max-age=0` spends a revalidation round trip per asset per load to
  be told nothing changed. `index.html` names the current bundles, so a stale copy would pin a browser to a
  deployment that no longer exists.
- **`verify:build` builds the repository root**, not the api workspace alone — which verified a bundle whose
  client was whatever an earlier run had left behind, or nothing at all. It now also asserts that `/`, two
  deep links and the client's own hashed bundle come back, and that the API still 404s as JSON. CI already
  runs this step, so the single-artifact assumption is checked on every pull request from here on.

Phase 5, stage 6 (in progress) — the dual-column display, drawn and judged.

- **`us-food/dual-column-form` — 101.9(e).** Three of its four requirements are geometry and were
  unmeasurable until the display was drawn: (e)'s "equal prominence **shall** be given to both sets of
  values", (e)(1)'s column headings, and (e)(3)'s vertical lines between the columns. It says nothing about
  *whether* to carry two columns — (e) opens "Nutrition information **may** be presented", and only the
  (b)(12)(i) rule is entitled to demand one.
- Equal prominence is measured as **type size, not horizontal extent**. "Sodium 0mg 0%" and "Sodium 1,250mg
  54%" are different widths and equally prominent; a rule comparing column widths would report the arithmetic.
- (e)(1)'s headings are checked for presence **and distinctness**. Two columns both headed "Per serving" pass
  a presence check and still leave a reader unable to tell the package figure from the serving one. Whether a
  heading *accurately* describes what its column declares is a question about the food, and the passing
  finding says so rather than implying a check that did not happen.
- **(e)(4) is deliberately not checked here.** It puts the vitamins and minerals in the order Vitamin D,
  calcium, iron, potassium, which `us-food/nutrition-order` already measures over the whole panel under
  101.9(c). Two rules reporting one defect under two citations is the mistake the net-quantity family was
  untangled to avoid. (e)(4) and (e)(6)(i) also differ by one parenthetical — "(except sodium)" — which
  changes nothing about the order, recorded because a later reader will wonder.

- **The displays are reachable from the editor at last.** `format`, the surface area (j)(13) measures, the
  continuous vertical space (d)(11)(iii) turns on, the two declared facts no artwork can show, and the second
  column with its basis and headings all had no control in the rail — so the tabular and linear displays
  committed earlier in this stage could not be selected, and `us-food/nutrition-format` was a rule nobody
  could provoke from the app it ships in. Four tests now drive the entitlement and the dual column through
  the real editor rather than through a constructed document.

### Fixed

- **No rule read the omissions, so the fix below only ever landed in half the engine.** The entry that
  follows records the net quantity at x −57.5 mm being given an omission; what it did not do was make
  anything read it. All 34 rules ignored `layout.omissions` entirely — the only mention of it anywhere in
  `rules/` was `gtinCheckDigit.ts` borrowing an element id — so the same 1800 mm carton on 120 mm stock still
  came back with **eighteen findings and every one of them a pass**, five of them the net-quantity rules
  certifying a declaration more than half of which is off the label. `runRules` now withholds any pass for an
  element the engine recorded as not printed. The violations are untouched, for the reason `quietZone.ts`
  records at length: an earlier fix there skipped the uncertifiable element outright and manufactured a
  second false clearance out of the first.
- **`elementId` was saying where to look and being read as what was judged.** The first version of that guard
  keyed on `elementId` alone and deleted two entitlements — 101.9(b)(12)(i)(C)'s exemption and
  (j)(13)(ii)(A)'s format permission — both of which point at the nutrition panel so the canvas can highlight
  it, and neither of which says anything about what printed. A food excused from carrying a second column is
  excused whether or not its panel fit on the stock. `Finding.certifies` now names the difference, defaulting
  to `artwork`, because a wrong guess in that direction withholds a pass that was earned where the other way
  round certifies ink that was never laid down.
- **The statement of identity was the one mandatory element that could leave the substrate in silence.** It is
  drawn by its own loop rather than through `stackText`, so it never inherited that helper's bounds check —
  the check whose own comment records phase 4 shipping this exact hole for the GHS product identifier. A
  59-character identity on an 18 mm label ran off the bottom, recorded nothing, and `us-food/statement-of-
  identity` read the document and cleared it.
- **A declined check now reads as declined.** Withholding a pass silently would have been the wrong half of
  the fix: the rail would show five fewer passes for the same label, which is indistinguishable from five
  checks nobody wrote. The "Cannot be checked" block already existed for symbols no rule judges, and now
  carries the engine's omissions beside them.
- **The net quantity was the only drawn element with no overflow check.** 101.7(i) sizes the declaration from
  the *package*, not from the label, so a container far larger than the artwork derives type wider than the
  substrate: a 1800 mm carton on the default 120 mm stock put it at x −57.5 mm, entirely off the label, with
  no omission recorded and all five net-quantity rules reporting it compliant. A mandatory 101.7(a) element
  absent from the printed artefact and clean in the findings is the hole every other block here already
  plugs.
- **A second column was marked drawn on the strength of the declaration.** The element that tells a rule the
  panel carries two sets of values was emitted whenever `columns.mode` was `dual`, while the comment beside
  it said "emitted whenever a second set of values was drawn". So a panel declaring two columns with no
  figures in the second — which is exactly what the editor's own checkbox produced, since it seeds headings
  and had no field for the amounts — drew one column, cleared the form rule, and suppressed the engine's
  "asked for and not drawn" omission, because that omission keys off the same element. The rail now has a
  field per nutrient for the second column, and there is no button to derive them: multiplying by the
  servings per container is arithmetic this tool has no business doing, and (c) rounds each declared amount
  in its own right.
- **Four fields were stripped silently at the API boundary.** `secondAmounts`, `separated`,
  `secondColumnTypeScale` and the dual-column duty facts were missing from the schema, and Zod strips unknown
  keys rather than rejecting them — so a document previewed with a populated second column in the browser
  exported a blank one. Adding them to the schema was half the fix: the reconciliation below it rebuilds the
  object key by key, so a field present in the schema and absent there is dropped just as quietly. The test
  asserts on the exported artefact rather than on the status code.
- `dualColumnForm` spelled `'food-nutrition-row-'` as a literal where every sibling imports
  `NUTRITION_ROW_PREFIX`. A rename would have emptied its row set, and the `length > 0` guard would have
  turned the equal-prominence check into a silent pass rather than an error.
- **A denylist that had to be maintained in step with another file, and was wrong three times.** The 101.2(c)
  rule excludes the Nutrition Facts panel from the 1/16 inch information-panel floor, for the reason its own
  note gives at length: 101.9 sets 8 point nutrient rows whose lowercase "o" is 1.52 mm, so applying the floor
  would report every compliant nutrition label in the country. It did that by listing the panel's element ids
  one by one — so splitting the Calories numeral off its word put the numeral outside the exclusion, and
  adding (e)(1)'s column headings put those outside it too, each reported under a citation saying nothing
  about them. It excludes the panel by prefix now, which is what the note said all along.
- **A rule certified a column the engine never drew.** `us-food/dual-column-required` read `columns.mode` off
  the document and reported `FDA_DUAL_COLUMN_MET` on a tabular panel, which draws a single column — the exact
  failure `layout/types.ts` records learning the hard way with the GHS pictograms, where a rule must not
  clear a symbol that was never printed. It reads the resolved layout now, which is the standing convention
  and which makes it right for any display that fails to draw the column rather than for this one only.
- A second column asked for and not drawn is now **recorded as a `LayoutOmission`** rather than passing in
  silence. 101.9(e)(6)(ii)'s dual-column tabular display has its type row and its display id wired and its
  drawing is in `BACKLOG.md`; without the omission the label looked finished and the finding said the column
  was missing without anything saying why. Every GHS label omits its pictogram glyphs and says so; this is
  the same admission.
- `separated` and `secondColumnTypeScale` exist so the panel can be drawn **wrong**, which is why `typeScale`
  exists too: the vertical lines and equal prominence are requirements, so a panel that always satisfies them
  complies by construction and the rules checking them could never fail. Both are also the realistic defects —
  lines dropped to save width on a crowded panel, and the package column set smaller than the serving one so
  a reader skips it.
- Emitting the second column's element inside the same branch as its vertical lines made a panel drawn
  without the lines look like a panel with one column: the mandate rule reported the column missing and the
  form rule that should have reported the lines declined. Two questions, two conditions.

### Added

Phase 5, stage 6 (in progress) — the dual-column display, drawn.

- **(e)(3) puts the weight *in* the column, beside the percentage.** "The quantitative information by weight
  and the percent Daily Value **shall** be presented in two columns and the columns **shall** be separated by
  vertical lines." So the weight comes off the nutrient name, where the single-column display carries it, and
  the row reads `Total Fat | 3g 4% | 8g 10%`. This is not the one-column row with a figure appended.
- **The second column's amounts are declared, never derived.** Multiplying the serving figures by the servings
  per container is the obvious arithmetic and exactly the kind this engine refuses on a labeller's behalf, for
  the reason the SI net quantity is typed rather than converted. Rounding under (c) also applies to each
  declared amount in its own right rather than to a product of two, which a derived column would get wrong at
  every half-gram boundary.
- (e)(1)'s column headings — "two or more column headings accurately describing the amount per serving size" —
  are printed as given. "Per 1/4 cup mix" and "Per prepared portion" are the regulation's own examples, so
  their wording is the labeller's and nothing here composes it.
- **The panel takes the information panel's width rather than 2.5 inches.** No paragraph sets a panel width at
  all; 2.5 inches is the illustrations' figure for a panel carrying *one* column of values. A second column
  has to come from somewhere, and taking it out of the nutrient names is how the tabular display once ended up
  stacked into the single column it exists to avoid.

Phase 5, stage 6 (in progress) — the first rule here that reports a label for **not** using a display.

- **`us-food/dual-column-required` — 21 CFR 101.9(b)(12)(i) and (b)(2)(i)(D).** Every format rule so far is
  deliberately careful never to demand a display, because (j)(13)(ii) opens "may modify the requirements" and
  101.9(e) opens "Nutrition information **may** be presented for two or more forms". These two are the other
  kind: a package "packaged and sold individually" holding 200–300% of its reference amount "**must** provide
  an additional column", and where a *unit* weighs the same the manufacturer "**shall** provide" one. A rule
  silent about those clears a label the regulation does not.
- **The band is inclusive at both ends** — "at least 200 percent and up to and including 300 percent" — so
  200.0 and 300.0 are inside it. Two exclusive comparisons would have cleared the two labels sitting exactly
  on the boundaries.
- **It fires only on facts the label has asserted.** The trigger is a percentage of "the applicable reference
  amount" from §101.12(b), a table of roughly 140 food categories that this project does not carry, so the
  figure is declared on the label and the rule declines entirely without it. Reporting a missing column
  against an inferred reference amount would be a demand the user cannot check resting on a number the engine
  invented.
- **All three exemptions are implemented, and they are load-bearing.** (b)(2)(i)(D) closes with "The
  exemptions in paragraphs (b)(12)(i)(A), (B), and (C) of this section apply to this provision", so one set
  serves both. (A) turns on **entitlement** — "products that **meet the requirements to use** the tabular
  format", not products that use it — so any package small enough for the reduced displays is excused
  whatever display it carries, which is a large share of those that would otherwise qualify. (C) is
  **conjunctive**: it excuses a product that has the named property *and already provides* a second column
  under (e), so most of it falls out of the declared basis rather than needing to be asserted. Each exemption
  reports as a pass naming the paragraph that granted it, because a rule that declines invisibly cannot be
  told from one that is broken — and each has a test on a label that would otherwise be reported.

Phase 5, stage 6 (in progress) — the columns axis, which dual-column needs before it can be drawn.

- **The panel has two axes, not one list of variants.** `format` says how the information is *arranged* —
  standard vertical, tabular, linear — and the new `columns` says how many sets of values it *carries*. They
  are separate because the regulation draws labels that combine them: 101.9(e)(6)(ii) is "the provisions of
  (b)(2)(i)(D) and (b)(12)(i) ... **for labels that use the tabular display**", a dual-column tabular panel,
  with (e)(6)(i) showing the vertical one beside it. A fourth member of `NUTRITION_FORMATS` would make both
  inexpressible — and (d)(1)(iii) names (e)(6)(ii) separately from (d)(11), so the engine has to tell them
  apart. `aggregate` will extend this same union when (d)(13) is built.
- **`DUAL_COLUMN_BASES` carries what the second column counts, and the modality differs across it.** Four are
  permissions under (e) — as prepared, common combinations, different units, RDI groups — and two are
  mandates: (b)(12)(i)'s per-container and (b)(2)(i)(D)'s per-unit. Keeping the basis rather than a boolean is
  also what will make (b)(12)(i)(C)'s exemptions computable, since that carve-out excuses a product already
  providing a second column for one of the other reasons.
- `nutritionDisplayFor` takes the panel itself now, structurally, rather than an object each caller builds by
  hand. The renderer and the type-size rule had begun spelling the same mapping twice — and a mutation
  proved it: severing the new axis in the renderer failed no test, because nothing observed the difference.
- **The panel-box epilogue is one helper instead of three copies**, done before a fourth display lands on it.
  The three had already drifted: the linear branch pushed the panel element where the other two unshifted it,
  so a linear label listed the panel in the middle of the reading order `LabelTextView` renders rather than at
  its head.
- `docs/BACKLOG.md` — findings that are real and deliberately not being done, with the reason. Reviews on
  this branch have each turned up three to five genuine defects in already-committed territory, and fixing all
  of them immediately turned four planned items into three unplanned commits. The aggregate display, the
  bilingual one and the permitted abbreviations are recorded there too, deferred so phase 5 can reach `dev`.

Phase 5, stage 6 (in progress) — three rules for three things the engine drew and nothing checked, found by
asking why the API was rejecting documents the engine is built to draw.

- **`us-food/statement-of-identity` — 21 CFR 101.3(a).** "The principal display panel of a food in package
  form **shall** bear as one of its principal features a statement of the identity of the commodity." No
  exception is stated anywhere in the section. It was the one mandatory element of a US food label this engine
  drew and no rule examined: a blank reached the renderer, which drew no primitive for it, and every rule
  reported a clean label. Only (a) is checked. (b)'s "common or usual name" is a question about 21 CFR part
  102 and about usage rather than about a label; (d)'s "bold type" is satisfied by construction, so a rule for
  it could never fail; (d)'s "size reasonably related to the most prominent printed matter" states no
  measurable standard; and its "lines generally parallel to the base" is the clause `netQuantityPlacement`
  already declines for the identical wording in 101.7(f).
- **`FDA_INGREDIENT_NAME_MISSING` — 21 CFR 101.4(a)(1).** The paragraph does not merely require a list:
  ingredients "**shall** be listed by **common or usual name** in descending order of predominance by weight".
  An entry with no name is not one, and the engine draws it — "INGREDIENTS: whole grain rolled oats, sugar,
  salt, ." — which is the shape the rail's removal handler already carries a comment about.
- **`us-food/serving-size` — 21 CFR 101.9(d)(3)(ii).** "Information on servings per container and serving size
  **shall** immediately follow the heading ... Such information **shall** include ... (ii) 'Serving size'".
  **Only one of the two is unconditional**, and that asymmetry is why they are not checked as one requirement:
  (d)(3)(i) excuses the servings count "on single serving containers as defined in paragraph (b)(6) ... or on
  other food containers when this information is stated in the net quantity of contents declaration", while
  (ii) states no exception at all. The rule checks that a serving size is *declared* and not that it is the
  right one — the amount comes from the reference amount in §101.12(b), a table this project does not carry,
  and the passing finding says so rather than implying a check that did not happen.

### Fixed

Phase 5, stage 6.

- **Five `min(1)`s in the API were deciding regulatory questions.** `statementOfIdentity`, `netQuantity.
  inchPound`, `ingredients[].name`, `responsibleFirm.name` and `nutritionFacts.servingSize` were all
  `z.string().min(1)`, so the export route rejected label documents the engine exists to draw and the rules to
  report. It was reachable from the editor: "Add an ingredient" writes `{ name: '', percentByWeight: 0 }`, so
  clicking it turned Export into a raw-JSON 400 — a compliance finding delivered as a schema error, in the one
  place a user cannot see a citation.
  **The order of the fix was the whole of it.** Of the five, only two were reported by any rule; a blank
  statement of identity, ingredient name or serving size was reported by *nothing*. Relaxing them first would
  have traded a visible 400 for a silent pass, which is much the worse failure, so the three rules above came
  first and the schema was relaxed after. The GS1 and GHS `min(1)`s stay: a blank `DigitalLink.domain` or
  `Artwork.text` is a malformed request rather than a non-compliant label, and the schema is the right place
  for those.
- **A food-source word inside one allergen's ingredient name cleared a different allergen.**
  §403(w)(1)(B)(ii) excuses the parenthetical where "the name of the food source ... appears elsewhere in
  the ingredient list", except where that appearance is "part of the name of a food ingredient that is **not**
  a major food allergen". `declaresSource` struck out the names of ingredients bearing *no* allergen and left
  every other name standing — so `coconut milk`, which carries tree nuts, stayed in the searched text and the
  word "milk" inside it discharged the **dairy** declaration of an undeclared `whey` beside it. The label came
  back with no findings at all. The function's own note names coconut milk as the example it handles, and
  handled it the other way round.
  The search runs once per allergen, so the test is now "is this ingredient *this* allergen" rather than "does
  this ingredient have an allergen at all": only names that identify the source being searched for survive,
  and a food-source word can settle only the question it belongs to. This is the most serious kind of defect
  this project can have — a false clearance on an allergen — and it had no fixture, which is why it lasted.
- **The engine's own tightest layout failed its own adjacency rule.** §403(w)(1)(A) puts the "Contains"
  statement "immediately after or [...] adjacent to the list of ingredients", and the rule allows a gap of one
  line of the list. The engine placed it with the generic 3 mm it leaves between any two blocks, so below an
  ingredient em of about 2.3 mm the gap exceeded the allowance and a conformant label reported itself
  non-adjacent — which the project's own 2 mm information-panel fixture did, alongside the type-size findings
  it was written for. These two blocks are specified as adjacent and are no longer spaced as though unrelated.
  `containsStatementGapMm` is still how a label is drawn adrift on purpose, so the rule can still fail.
- The separation rule spelled `'food-nutrition-'` as a literal where its siblings import a prefix constant.
  It has one now, `NUTRITION_ELEMENT_PREFIX`, beside `NUTRITION_ROW_PREFIX` — a rename would otherwise have
  quietly re-admitted every nutrient row as a neighbour and turned one crowding back into a finding per row,
  which is the defect that constant's own note records fixing.
- A fixture asserted its expected citation as `'21 CFR 101.9(j)'.replace('(j)', '(c)')`, which evaluates
  correctly and hides the string from grep in the one file whose purpose is asserting exact citations.
- **A permission enforced as a requirement, in the function whose own doc says not to.**
  `roundNutrientAmount`'s header reads: "Where the regulation offers a *permission* rather than a requirement
  — 'amounts less than 5 calories **may** be expressed as zero' — this returns the permitted value, because
  that is what a label that takes the permission declares **and a rule has to accept both**." No rule accepted
  both. `us-food/nutrition-rounding` compared `declared === required` against the single value the function
  returns, so an analysed 3 calories declared as the 5 that 101.9(c)(1)'s main clause gives — "expressed to
  the nearest 5-calorie increment" — was reported as a violation against a lawful label. `roundNutrientAmount`
  has to pick one number because the renderer has to draw one; the rule does not, and now compares against
  `permittedNutrientAmounts`. The divergence is only across `[2.5, 5)` — below 2.5 the nearest 5-calorie
  increment is already zero — which is why obvious test values never showed it. No other nutrient needs it:
  fat's floor says *shall*, sodium's states the zero as part of the declaration, and the gram nutrients round
  to zero and permit zero at the same threshold.
- **Clearing an optional number in the rail wrote an empty string into the document.** `v-model.number` runs
  Vue's `looseToNumber`, which returns the *string* when `parseFloat` gives NaN, so emptying "Servings per
  container" put `''` where a number goes — drawing " servings per container" with a hole in it and making
  Export return the same raw 400 this stage set out to remove, by a different route. `typeScale` had carried a
  guard since the panel was once drawn at zero-size type; the other two optional numbers had not. The
  container and stock dimensions are deliberately left out: they are required, a blank has no defined meaning
  there, and deciding what one should do is a different question.
- The barrel test could only check the modules it listed, so a rule module left out of the table was unguarded
  *because* it was missing — which is how `usFood/statementOfIdentity.ts` shipped outside an invariant every
  other rule module sits inside. It is driven from the registries now, so a rule cannot be registered without
  being covered.
- Three tests indexed into `US_FOOD_FIXTURES` **positionally**, so adding a fixture at the front of the list
  silently repointed them at a different label — two failed loudly and one went on asserting the wrong thing
  about the wrong document. They look fixtures up by name now. A fixture's name is its identity; its position
  is not.

Phase 5, stage 6 (in progress) — which display a package may use. The selection rule first, because it is
what makes five variants worth having rather than five ways to draw one panel; the reduced displays
themselves follow.

- **They are permissions, and the rule reports accordingly.** 21 CFR 101.9(j)(13)(ii) opens "Foods in
  packages that have a total surface area available to bear labeling of 40 or less square inches **may**
  modify the requirements". So `us-food/nutrition-format` reports a label using a display it is not entitled
  to, and never demands that a small package use one — reading a permission as an obligation is what CLP
  Article 26's "optional" clauses already taught this project.
- **Two thresholds, and only one of them is inclusive.** A tabular or linear display is permitted where the
  area is "less than 12 square inches", or where it is "40 or less square inches and the package shape or
  size cannot accommodate a standard vertical column". Twelve itself falls to the second limb and needs the
  declaration; forty does not.
- **Linear is gated behind tabular.** "Nutrition information may be given in a linear fashion only if the
  label will not accommodate a tabular display" — so a package entitled to tabular is still not entitled to
  linear.
- **The area (j)(13) measures is not the principal display panel.** 101.1 computes the panel for the net
  quantity; (j)(13) measures the whole surface available to bear labeling. Two different numbers answering
  two different questions, and a label now carries both rather than one standing in for the other.
- **The linear display, drawn.** 101.9(j)(13)(ii)(A) puts the information "in a tabular or ... linear (i.e.,
  string) fashion rather than in vertical columns", and that is the whole of what makes it linear — one run
  of text at 35 mm where the vertical panel is 129, which is why a small package can carry it at all. It
  keeps the heading (d)(2) requires and drops the footnote for the abbreviated "% DV = % Daily Value" that
  (j)(13)(i) permits in its place.
- **Per-format type minimums, and the two Calories figures move independently.** (d)(1)(iii) drops the
  Calories *word* to 10 point in **every** tabular display — (d)(11), (e)(6)(ii) and (j)(13)(ii)(A)(1) — but
  the *numeral* to 14 only on the small-package tabular and the linear one. One exception lists three
  paragraphs and the other lists two, so (d)(11)'s ordinary tabular display keeps a 22 point numeral beside a
  10 point word. Both servings lines drop from 10 to 9; the nutrient rows stay at 8 and the small print at 6,
  with no exception stated for either.
- **The tabular display, drawn** — the serving information in a left-hand block and the nutrients in columns
  beside it. 188 x 26 mm against the vertical panel's 64 x 129, which is the whole of what it is for.
- **A second entitlement to it that does not run through (j)(13) at all.** 101.9(d)(11)(iii): "If there is
  not sufficient continuous vertical space (i.e., approximately 3 in) to accommodate the required components
  of the nutrition label up to and including the mandatory declaration of potassium, the nutrition label may
  be presented in a tabular display." A package of any size qualifies, so a rule knowing only the area route
  would have reported a tall thin label squarely within this one. It reaches the tabular display and not the
  linear one, which stays behind (j)(13)(ii)(A)'s areas and its own gate.

- FDA's illustrations annotate the linear display "all type sizes are 6 point", which cannot be squared with
  the 9, 10 and 14 point minimums the regulation states. The regulation governs — the annotation came out of
  a PDF that had to be decoded rather than read, and a fragment is not a reason to disbelieve the text.

- Whether a shape "cannot accommodate" a display and whether a label "will not accommodate" a tabular one are
  facts about a package that no artwork shows, so they are declared and never inferred — the GHS
  small-container call for the fourth time in this phase.

Phase 5, stage 5 — the Nutrition Facts panel drawn. The standard vertical display only; the other five
formats are stage 6, on the reasoning phase 2 used for label types.

- **The rule weights are cited, not invented.** `fda/nutritionPanel.ts` carries the ½ pt box, the 7 pt
  section bars, the 3 pt bar under Calories and the ¼ pt hairline between nutrients, each with the FDA
  sentence it came from. They survive to the PDF exactly — a 7 pt bar measures 2.469 mm in the exported
  file, a hairline 0.088 mm.
- **The footnote is quoted.** 21 CFR 101.9(d)(9) states it verbatim, so it is looked up like an H-statement
  and never composed, with both variants the paragraph gives: 1,000 calories for a food for children 1
  through 3, and the first sentence alone for a food that may bear the §101.60(b) calorie-free terms.
- **Every nutrient row is its own element**, so a finding about Added Sugars outlines the Added Sugars line.
  Ten finding sites were anchored to the whole principal display panel until this stage, which is the GHS
  pictogram lesson repeating: a finding pointing at an id nothing resolved sets the selection and draws
  nothing.
- **The form rail for the panel**, and it is where the fact/print split earns itself. The amounts are what
  the food contains; the rail shows beside each what will actually be printed, rounded by 101.9(c) and
  percented by (d)(7)(ii) or (c)(8)(iii) as the nutrient requires — so the rounding is visible as it happens
  rather than arriving later as a finding. Behind one toggle sit the overrides that let the panel print
  something else, which is the only way the rounding and percentage rules can be reached from the editor at
  all.
- A sixteenth rule, `us-food/nutrition-type-size`, for the sizes 101.9(d) *does* state — 22 point heading,
  16 point Calories, 10 point serving size, 8 point nutrient rows. It measures in **points, not letter
  heights**: every other type-size rule here converts through `glyphHeightMm` because 101.7(i) and 101.2(c)
  state a letter height and 101.7(h)(2) says which letter, but 101.9 states a *type size* and never mentions
  a letter, so converting would answer a question the paragraph does not ask.

Phase 5, stage 4 — the Nutrition Facts panel as content: what is declared, in what order, rounded how, and
against which Daily Value. Four rules and the reference table they are measured against. The panel's geometry
is stage 5; these rules read the document, because whether 8.7 grams of fat was rounded to 9 is a fact about a
number rather than about where ink lands.

- **Two different rounding rules share the one % Daily Value column**, which is the trap in 21 CFR 101.9.
  **(d)(7)(ii)** rounds a nutrient with a DRV "to the nearest whole percent"; **(c)(8)(iii)** rounds a vitamin
  or mineral "to the nearest 2-percent increment up to and including the 10-percent level, the nearest
  5-percent increment above 10 percent and up to and including the 50-percent level, and the nearest
  10-percent increment above the 50-percent level". Applying either to both is wrong in a way nobody notices,
  because the two agree often enough to look correct — iron at 8 mg of an 18 mg RDI is 44.4 percent, which is
  **44** under one rule and **45** under the other, and only one of those is what the label prints.
- **The regulation works four examples and they are the strongest golden vectors available.** 101.9(d)(8)
  prints "(e.g., Vitamin D 2 mcg 10%, Calcium 260 mg 20%, Iron 8 mg 45%, Potassium 235 mg 6%)". The last is
  the useful one: 235 of 4,700 is *exactly* 5.0 percent, halfway between the 4 and the 6 that the 2-percent
  banding allows, and nothing in the text says which way a tie goes. The printed 6 does. Round half down and
  that example breaks, which is why it is a test.
- **Order comes from the regulation, not from the sample label.** 101.9(c) requires the nutrients "in the
  following order", so the order is (c)(1) through (c)(8) and their subparagraphs; (c)(8)(ii) fixes the four
  vitamins and minerals separately as "vitamin D, calcium, iron, and potassium in that order".
- **Trans fat and total sugars carry no Daily Value and their cells stay blank.** Neither appears in the
  (c)(9) DRV table, and inventing a figure would fill a cell the regulation leaves empty.
- **Either basis is permitted for the percentage, and they often disagree.** 101.9(d)(7)(ii): "The percent
  shall be calculated by dividing **either** the amount declared on the label for each nutrient **or** the
  actual amount of each nutrient (i.e., before rounding) by the DRV". 8.7 g of fat declared as 9 g is 11
  percent one way and 12 the other, and both are proper. A rule computing one of them would report a violation
  against a label that took the other.
- **Protein's percentage is not checked**, and that is recorded rather than quietly skipped. The same
  paragraph says it "may be omitted", and where it is given, (c)(7)(ii) corrects the amount by a digestibility
  score no label carries.
- The conditional exemptions inside (c)(2)(i), (c)(3) and the two sugars paragraphs are **not applied**: each
  relieves a nutrient below a threshold "if no claims are made" about it, claims are 21 CFR 101.13, and this
  label carries none — so the condition cannot be evaluated and the relaxation is not taken.

- `DESIGN.md` calls these "13 mandatory nutrients". The regulation produces **fifteen** declared lines, and
  fifteen is what ships — the count in the plan was a recollection and this is the section.

Phase 5, stage 3 — the nine major food allergens. Two rules, from a statute rather than from 21 CFR 101.

- **`fda/allergens.ts`, the §201(qq) table**, in a module named for the regulator the way `gs1/` and `ghs/`
  are. The nine names are the Act's own words and are looked up, never composed: "Crustacean shellfish" is
  capitalised as the Act capitalises it, "tree nuts" and "soybeans" are plural there and singular nowhere. A
  label reading "Contains: Shellfish" has not declared what the Act asks for, so the table may not quietly
  normalise them.
- **§403(w)(2) is the trap, and three of the nine fall into it.** The food source name is §201(qq)(1)'s name
  — except "in the case of a tree nut, fish, or Crustacean shellfish", where it means "the name of the
  specific type of nut or species of fish or Crustacean shellfish". So "Contains: tree nuts" declares
  nothing and "Contains: almonds" does, while milk, egg, wheat, peanuts, soybeans and sesame are named by
  their category. `foodSourceName` returns **undefined** rather than falling back to the category when no
  specific type is given, because inventing "almonds" for an unspecified tree nut would be this engine
  composing the regulated string it exists to check.
- **The rule reads the printed label, not the document**, and that collapses four clauses into one
  measurement. §403(w)(1)(A)'s "Contains" statement, (B)'s parenthetical, (B)(i)'s ingredient whose own name
  carries the source — `buttermilk` for milk — and (B)(ii)'s source appearing elsewhere in the list are all
  just "the name is printed", and the statute treats them as equally sufficient. The one place they differ is
  (B)(ii)'s caveat, that the appearance must not be "part of the name of a food ingredient that is not a
  major food allergen": coconut milk contains no dairy, so non-allergen ingredient names are struck out of
  the list before it is searched.
- **The first *relative* type-size requirement in the project.** §403(w)(1)(A) sizes the "Contains" statement
  against the ingredient list rather than against a figure in a table, which is why it needs the letter
  heights `text/metrics` generates: comparing `fontSizeMm` to `fontSizeMm` would be right only while both
  blocks shared a typeface, and would stop being right the moment one did not. Adjacency is measured too, with
  an allowance taken off the list's own line advance rather than guessed.
- Four clauses **deliberately not modelled**, recorded as decisions: §403(w)(3)'s finding that labeling may
  substitute for the label, §403(w)(5)'s power to modify the two forms by regulation, and the §403(w)(6) and
  (7) petition and notification exemptions. All four are facts about a Federal Register docket rather than
  about a label.

Phase 5, stage 2 — what the food is made of, and who is answerable for it. Four rules from 21 CFR 101.4 and
101.5, and one from 101.2 that turned out to be the bridge between this stage and the next.

- **21 CFR 101.2(c) is the keystone, and it was not in the build list.** It sets the floor for everything on
  the panel — "in no case may the letters and/or numbers be less than one-sixteenth inch in height" — and
  then says "The requirements for conspicuousness and legibility shall include the specifications of
  §§ 101.7(h)(1) and (2)". That second sentence incorporates the casing rule stage 1 built for the net
  quantity, so the same function answers which letter is measured for the ingredient statement and the
  responsible firm. `netQuantityGlyphBasis` is `regulatedGlyphBasis` now, because it never was specific to
  the net quantity — it only looked that way from where it was first needed.
- **Ingredient order is checked against declared weights, not asserted.** A list of names in an order is a
  claim about predominance that nothing can test, so `UsFoodIngredient` carries a weight share and
  101.4(a)(1) becomes a rule with something to run on. The engine draws the order it is given and never
  sorts: a list sorted on the way to the canvas is a defect that cannot be drawn, and therefore one that
  cannot be reported.
- **The 101.4(a)(2) grouping is a closed set of four figures** — "2 percent, or, if desired, 1.5 percent,
  1.0 percent, or 0.5 percent" — and nothing behind the quantifying statement may exceed the one chosen.
  Both halves are checked, and the API rejects a fifth figure at the boundary rather than drawing it: an
  impermissible threshold is a defect in the request, not a label this engine should render.
- **Two facts about the world are declared, never inferred**, following the GHS small-container precedent.
  Whether the named firm actually made the food decides whether 101.5(c) demands a qualifying phrase, and
  whether its address appears in a current city or telephone directory decides whether 101.5(d) demands a
  street address. Neither is answerable by looking at artwork. §101.100's ingredient exemptions are the same
  shape and get the same treatment.
- 101.5(c)'s qualifying phrase is **free text and deliberately not an enum**. The regulation gives
  "Manufactured for" and "Distributed by" as examples and then permits "any other wording that expresses the
  facts", so a closed list would reject compliant labels.
- 101.5(b) is **deliberately not enforced**, recorded as a decision. Whether a string is a corporation's
  actual registered name is a question about a companies register, and a rule guessing at it from the
  presence of "Inc" or "Ltd" would report confident nonsense about sole traders.

Phase 5, stage 1 — the net quantity of contents declaration. The first thing in this project to call
`geometry/pdp.ts`, written in phase 1 and unused by any label since.

- **Four rules, each measuring the declaration as drawn.** Type size against the panel area
  (`21 CFR 101.7(i)`), placement within the bottom 30 percent (`101.7(f)`), separation from other printed
  label information (also `101.7(f)`), and the inch/pound-plus-SI declaration (`15 U.S.C. 1453(a)(2)`).
  Six known-bad fixtures between them, each asserting code, severity and the exact citation string.
- **A fifth rule, `us-food/net-quantity-present`** — 21 CFR 101.7(a), "The principal display panel of a food
  in package form shall bear a declaration of the net quantity of contents." Added during the stage-1 review,
  for the reason under Fixed: the other four each decline when nothing is drawn, and four honest declines add
  up to a clean bill of health unless one rule owns the missing element. It reports `blocking`, the severity
  reserved for non-compliant as drawn.

- **The label stock and the package are now different geometries.** Earlier templates had one. A 120 × 170 mm
  label can sit on a carton, on a bottle or on a wedge of cheese, and 21 CFR 101.1 computes a different panel
  area for each — the full face, 40 percent of height × circumference, or 40 percent of total surface. The
  type-size band comes from the container and the placement zone from the drawn panel, so `UsFoodLabelData`
  carries both and the two are not interchangeable. A fixture makes the gap concrete: a 60 × 90 mm wrap on a
  200 mm bottle is 8.37 in² of label around a 37.20 in² panel, and sizing type to the label understates the
  requirement by a third.
- **The compliant type size is derived; the wrong one has to be stated.** With no `netQuantityFontSizeMm` the
  engine computes the em that meets 101.7(i) for this panel, this marking method and this casing, so the
  default label passes — and the suite asserts that rather than the comment claiming it. Supplying the field
  draws that size instead, which is the only way an undersized declaration reaches the rule. Same shape as the
  GHS engine deriving a pictogram set unless one is stated.
- **The editor, the rail and the export route, for a third label type.** `UsFoodFormRail.vue`, a third
  branch in `EditorFormRail`, a `POST /api/labels/us-food/export` route and a `us-food` arm on the store.
  The rail shows the panel area and the letter height the table demands as the container is typed, both read
  from `label-core` rather than restated — the same discipline that has the GHS rail read its small-container
  threshold from the rule that enforces it.
- The container reaches the API as a **discriminated union**, not one object with every dimension optional.
  A request carrying a circumference *and* a panel width describes two packages, and Zod rejects it at the
  boundary rather than letting the engine choose which one was meant.

- Vertical font metrics. `FaceMetrics` gains `lowercaseOHeightEm` and `capHeightEm`, generated from the
  embedded TTFs alongside the advance widths that were already there, with `glyphHeightMm` and
  `fontSizeMmForGlyphHeight` in `text/measure` to convert. The generator now fails rather than emits if the
  cap height taken from the `H` outline disagrees with the font's own `OS/2.sCapHeight`, or if the `o` does
  not exceed `OS/2.sxHeight` by a small overshoot — two bounds against tables it did not produce.

Phase 4, stage 6 — small containers, which are two different rules rather than one.

- `29 CFR 1910.1200(f)(12)` and CLP Annex I 1.5, both read from source. They are not the same provision with
  different numbers: OSHA sets a **requirement** — at 100 ml or less, a reduced but mandatory minimum set —
  while CLP grants a **permission**, allowing statements to be omitted at 125 ml or less for listed hazard
  categories. Different thresholds, different contents, and only OSHA names a statement pointing at the outer
  package.
- **Neither applies on capacity alone, so the supplier declares it.** OSHA's applies only where the
  manufacturer "can demonstrate that it is not feasible to use pull-out labels, fold-back labels, or tags", and
  CLP's hangs on Article 29. Both are determinations about packaging and process that no inspection of a label
  can settle. A rule switching on capacity would be enforcing a provision nobody invoked — so a 50 ml label
  that has not invoked it is still judged in full, and the rail says only that a lighter path exists.
- The telephone number is checked, because both regimes name it explicitly and it is optional everywhere else
  on the label — the element most easily left off.
- The 3 ml tier in (f)(12)(iii) is **deliberately not encoded**. It turns on whether "any label interferes with
  the normal use of the container", and encoding the relaxation without its condition would let a label drop
  its pictograms on a capacity check alone.

### Changed

- Form controls are both nested in their label and associated by `for`/`id`. The accessibility lint requires
  both, and it is right to: the two associations are handled differently by different assistive technologies,
  and nesting alone is the one that silently degrades.

Phase 3, stage 2 — the rule engine. Six GS1 retail rules, each citing a clause that was read rather than
recalled, each shipping with a label that provokes it.

- `rules/` — a registry of rules, each a pure function from a resolved label to findings. It is the only place
  in the system permitted to say something is non-compliant. The `/rules` catalogue in phase 6 is generated
  from this list, so a rule that ships is a rule whose citation a user can go and read.
- The six: GTIN check digit, magnification against the 0.8–2.0 range, bar height against the minimum for its
  X-dimension, quiet zone against measured clear space, human-readable digits, and Digital Link URI syntax.
  Every citation traces to a phase 1 module where it was verified against a source — none is new research and
  none was written from memory.
- **Findings inherit their citation from the rule that produced them.** Hand-writing it at each `return` is
  how a quiet-zone message ends up carrying the bar-height clause: invisible in review, survives any test that
  only checks the code, and makes the whole report untrustworthy. `finding()` also refuses a code the rule
  does not declare, because the catalogue is generated from those declarations and an undeclared code would be
  invisible to a user browsing them.
- **An empty result means the rule did not apply, and that is not a pass.** No symbol to measure because the
  GTIN could not be encoded, no Digital Link configured, no quiet-zone figure verified for the symbology — in
  each case the rule says nothing rather than something reassuring. A check that could not run has not cleared
  anything.
- Eight known-bad fixtures asserting the exact code, severity **and citation string**, plus a conformant
  control that must produce nothing but passes. The defects are the ordinary ones — a transposed check digit,
  a brand block that took the quiet zone for artwork, a symbol scaled past what the specification allows — not
  contrivances chosen to make a test go red.
- The quiet-zone rule reads `clearSpaceLeftMm`, not `requiredQuietZoneLeftMm`. Comparing the requirement
  against itself is the shape this bug takes, and it passes every label put to it.
- Measurements are formatted through one place, and it discards representation error first. A UPC-A centred on
  60 mm stock leaves exactly 14.325 mm either side; in binary the two straddle the boundary two-decimal
  rounding turns on, so the rail read "14.33 mm / 14.32 mm" for a label symmetric to the micrometre. X-dimensions
  get three places, since the permitted range spans 0.264 to 0.660 and two places cannot tell 0.264 from 0.26.
- **Two rules deliberately not shipped, recorded here so they read as decisions rather than oversights.** A
  distinct `GS1_SYMBOL_CLIPPED_BY_TRIM`: the quiet-zone rule already catches it — clipped bars measure as
  negative clear space and the message says so in millimetres — and no clause has been confirmed that treats
  bars running off the trim as separate from a quiet-zone failure. And the Sunrise 2027 2D-placement notice:
  the symbol adapter rejects two-dimensional symbologies outright, and the guidance needs a verifiable GS1
  reference before it can carry one.
- `rules` added to both export guards. Neither is a sweep — they are hand-maintained checklists, which is
  exactly why the manifest subpath was missed twice before; the barrel guard was confirmed to fail, naming the
  dropped symbols, before being relied on.

Phase 3, stage 1 — making a label able to be wrong. The rule engine has nothing to catch unless the layout
engine will draw a non-compliant label, and it would not.

- **The engine resolves; it no longer refuses.** It used to throw when a symbol's quiet zone would not fit the
  stock, or when the magnification fell outside the 0.8–2.0 the specification permits. The reasoning was
  sound — silently shrinking a symbol produces a label that looks right and does not scan — but refusing is
  worse, for a reason that only surfaces a layer up: a label that cannot be resolved cannot be measured, so
  the quiet-zone rule had nothing to run against and could never fail. Every rule in this project ships with a
  known-bad fixture, and there were no known-bad labels to write one from. The engine now draws what it was
  asked for, off the edge of the stock if that is what the inputs describe, and `rules/` says what is wrong.
  What still raises `LayoutError` is input that describes no drawing at all: a magnification of zero, stock
  with no area, a GTIN that is not twelve digits.
- **`ResolvedSymbol` now separates the requirement from the measurement.** `quietZoneLeftMm` was
  `9 * xDimensionMm` — a restatement of the specification, true of every UPC-A ever drawn — under a name that
  read like a measurement. A quiet-zone rule written against it would have passed every label put to it. It is
  now `requiredQuietZoneLeftMm`, alongside `clearSpaceLeftMm`, which is what this label actually leaves blank.
  Only the second can fail.
- `layout/clearSpace.ts` measures that blank space to the nearest encroaching element or to the trim edge,
  whichever is closer, and goes negative when the bars themselves run off the label — "the quiet zone is 0 mm"
  and "the symbol is 1.35 mm off the edge of the stock" are different problems and the caller has to be able
  to tell them apart. It excludes the symbol's own boxes, because an EAN/UPC prints its first digit in the
  left quiet zone and its check digit in the right; counting those fails every conformant label.
- **`ResolvedLayout.elements` — the box the engine allocated to each element.** Primitives are for drawing;
  boxes are for measuring. It exists because a `TextPrimitive` has no width: deriving one needs font metrics,
  which `label-core` deliberately does not carry, so measuring encroachment primitive-by-primitive would be
  guesswork for exactly the elements most likely to encroach. The engine knows what box it set aside, so it
  says so once instead of every consumer guessing. It also gives the finding-to-canvas highlight something to
  outline and the text-equivalent view something to enumerate.
- **`ResolvedLayout.omissions` — anything the engine could not draw, and why.** bwip-js rejects a UPC-A whose
  check digit is wrong (`upcAbadCheckDigit`), and it is right to: a UPC-A's twelfth digit *is* the check
  digit, so such a barcode cannot exist. Rather than throw, or quietly encode a corrected GTIN the user never
  asked for, the engine omits the symbol and records why. The rest of the label still resolves. An omission is
  a fact; the verdict and the citation belong to `rules/`.
- **`UpcALabelData.gtin` takes the full twelve digits as printed**, replacing the eleven-digit `gtinPayload`
  whose check digit was computed. Computing it sounds like a feature and is in fact the removal of a check:
  the commonest real defect in a supplied GTIN is a transposed digit, and an engine that recomputes the check
  digit silently accepts the wrong product. `completeGtin` remains for minting a new identifier.
- An artwork block with a nine-position anchor, and the same anchoring for the symbol. A brand block crowding
  a barcode is the ordinary way a real quiet zone gets lost, and without a second element on the label the
  only thing that could ever violate one was the trim edge. Nothing is clamped: a box larger than the panel is
  drawn hanging off the stock, because nudging it back inside would hide the defect.
- `digitalLink` on the label data — held as data rather than a finished URI, so the rules can hand it to
  `buildDigitalLinkUri` and report what that rejects instead of a second implementation of the same syntax
  drifting away from the first.
- The print-test sheet's sabotaged control now emits its obstructions as elements as well as ink, so the sheet
  states in millimetres what it is asking the phone to fail on.

Phase 2, stage 3 — design tokens, IBM Plex and the canvas. The label now reads as paper on a work surface,
and the type in the export is the type on the screen.

- Design tokens in `apps/web/src/assets/main.css`: warm-neutral graphite chrome — ink rather than blue-black,
  so paper-white reads warm against it and the high-chroma severity colours sit still instead of shouting —
  plus a true paper-white canvas and the IBM Plex scale.
- **The severity scale is derived from the ANSI Z535 signal words, not taken from the standard.** Z535.1
  specifies safety colours in Munsell and CIE coordinates and is paywalled; even the Pantone equivalents that
  circulate are described by the standard itself as reference-only and not valid for compliance. So these are
  hues chosen to read as DANGER / WARNING / CAUTION / NOTICE / safety-green against this chrome. They are
  interface colours, they are not a claim about what the standard prints, and nothing generated onto a label
  may take its colour from them. A test asserts the file says so.
- Contrast is measured rather than assumed. `theme.test.ts` parses `main.css` and checks every severity
  against every surface it can sit on — all clear 4.5:1 — and the palette is declared once, in the CSS, so
  the test reads what ships instead of a second copy. Two results worth recording: `chrome-500` fails as body
  text at 3.01:1 and is a hairline token only, and warning and pass differ in luminance by a factor of 1.06,
  which is near-identical in greyscale and exactly why colour never carries meaning alone here.
- That guardrail is enforced, not just documented. Writing the rule in a comment did not stop `chrome-500`
  being used for the citation lines on the landing view, so a test now scans the components for it — and was
  verified to fail, naming the offending file, before being relied on.
- IBM Plex Sans and Mono vendored from IBM's own releases under the OFL, in `assets/fonts/` — woff2 for the
  browser, TTF for the PDF. Deliberately outside `packages/`, which is an npm workspace glob.
- **The PDF embeds Plex rather than substituting Courier.** Type is geometry too: a different face means
  different advance widths, so preview == print was true of the bars and only approximately true of the
  digits. Both paths now draw from the same four font files.
- `LabelCanvas` renders the label true-scale on the field, with crop marks at the corners, a dimension
  callout with tick ends, and a live readout in tabular figures. Verified in a real browser at 100%: a 60 mm
  label measures 227 px, which is 60 mm at 96 dpi.
- The landing view renders a real label through the real engine in the browser — the same `layOutUpcALabel`
  the API export calls — rather than showing a picture of one, and no longer uses placeholder styling.

Phase 2, stage 2 — the PDF renderer and export path. The second consumer of a `ResolvedLayout` now exists,
and with it the property the phase was built to establish: preview and print are the same drawing.

- `toPDF`, and the `PdfCanvas` interface it draws through. `label-core` never imports PDFKit — it runs in the
  browser too — so the canvas is described structurally and injected. A real `PDFDocument` satisfies it
  without knowing the interface exists, and a recording stub satisfies it in tests, which is what lets the
  renderer be verified without producing a PDF at all.
- A test that reduces both renderers to the geometry they were handed and compares them directly. If SVG and
  PDF ever disagree, one of them is doing arithmetic it should not be.
- `POST /api/labels/upc-a/export`. The API computes no geometry: it validates, calls the same engine the
  browser preview uses, and streams the result. A request that is well formed but impossible — a 2x symbol on
  stock too small to carry its quiet zone — is a 422 with the measurements that did not fit, not a 500.
- Assertions against a real exported PDF, read back out of the content stream: the MediaBox equals the stock,
  every bar lands within a micrometre of its resolved position, the bar pattern measures 31.35 mm in the file
  itself, and the digits are embedded as text rather than outlines so the export stays selectable.
- `npm run print-test --workspace @packwright/api` writes an A4 sheet carrying the same GTIN at 0.8x, 1.0x
  and 2.0x, plus a control whose quiet zone is deliberately obstructed. The control is the point: if every
  symbol scans including that one, the phone is being generous and the test proved nothing. Only the control
  failing means the spine is correct.
- Human-readable digits scale with magnification on the sheet. A fixed type size left the 2x symbol wearing
  digits sized for the nominal one, which misrepresents what a printed pack carries.

- npm workspace scaffold: `@packwright/label-core`, `@packwright/web`, `@packwright/api`
- Toolchain — TypeScript 6 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Vitest 4 with
  v8 coverage, ESLint 9 flat config, Prettier with the Tailwind class-sorting plugin, EditorConfig
- ESLint rule enforcing that `label-core` imports no framework — verified to fire, not just configured
- `Finding`, `Citation`, `Measurement` and `Severity` contracts, with severity mapped to the ANSI Z535.4 signal-word scale
- `ExtractionResult<T>` contract, defined ahead of any extraction producer so that the photo-audit path, a
  future SDS path, and an eval harness are all additive rather than refactors
- GS1 check digits — `calculateCheckDigit`, `appendCheckDigit`, `isValidCheckDigit`, `normaliseToGtin14`,
  covering GTIN-8/12/13/14 and SSCC-18
- GS1 Application Identifier table with charset, length and predefined-length rules, plus `validateAiValue`
- Element strings — `encodeElementString` (FNC1 separation, brackets never encoded), `formatHumanReadable`,
  `parseHumanReadable`
- GS1 Digital Link URI builder — numeric-AI paths, automatic GTIN-14 widening, normative qualifier ordering,
  attributes in the query string
- Geometry — unit conversion, PDP area for rectangular/cylindrical/other containers, FDA net-quantity minimum
  type size by panel area, X-dimension ↔ magnification, quiet zones
- Symbology constraints ported from `barcode-crud` — payload lengths, numeric-only flags, check-digit
  behaviour and pharmacode value bounds, with `validatePayload`
- `apps/api` — Express 5 app with a `/health` endpoint shaped for the ALB target group, JSON 404 and error
  handlers, and startup-time environment validation via Zod
- `apps/web` — Vue 3 + Vite 8 + Pinia + Tailwind 4 skeleton with the route inventory stubbed out
- GitHub Actions CI running lint, format check, `vue-tsc` typecheck, tests and build
- 146 tests; full CI sequence green locally
- `README.md` and `docs/DESIGN.md` — the design document now lives in the repo rather than outside it,
  so it is version-controlled alongside the code it describes and discoverable without a path

Phase 2, stage 1 — the rendering spine. A layout engine now produces a `ResolvedLayout`, a flat list of
primitives positioned in millimetres, and the SVG renderer consumes it without doing arithmetic of its own.
That is what makes preview == print structural rather than something two code paths have to keep agreeing on.

- `ResolvedLayout` and the `LayoutPrimitive` union — `rect`, `line` and `text`, every field in millimetres.
  Each primitive carries an `elementId`, so phase 3's findings can point at geometry rather than at intent.
  `ResolvedSymbol` records each barcode's measured position and quiet zones, so a rule can ask what was drawn
  instead of what was requested.
- bwip-js adapter. Two things had to be established by probing the library rather than trusting its
  documentation. At `scale: 1` one bwip-js unit is exactly one module, so a UPC-A comes back spanning exactly
  the 95 modules GenSpec figure 5.2.3.5-1 implies — which lets every millimetre trace to our own verified
  X-dimension. And its `height` option is in millimetres but converts at 72 units per inch, treating a unit as
  a point while horizontally a unit is a module; two unit systems in one call, so its vertical output is
  discarded and bar heights come from the specification instead.
- The symbol is requested with `includetext: false` and the human-readable digits are drawn separately. Not a
  stylistic choice: bwip-js's text metrics feed back into its bar positions, so supplying different metrics
  moves the bars. With text off the bar pattern is byte-identical regardless of font.
- Module-count and nominal-height tables for the EAN/UPC family, and the symbol structure — start guard 101,
  six characters, centre guard 01010, six characters, end guard 101. That composition sums to 95, closing
  against the specification's 113-module total less two 9X quiet zones, so guard bars and digit groups are
  positioned from arithmetic rather than measured off a rendering.
- `layOutUpcALabel` and the UPC-A template. A symbol that will not fit its stock is refused rather than scaled
  down, because shrinking it silently breaks the quiet zone and produces a label that looks right and does not
  scan.
- `toSVG` — pure string building, no DOM. Pairs `width`/`height` in millimetres with a bare-unit `viewBox` so
  one user unit is one millimetre, which is what makes a browser print at 100% produce a scannable symbol.
- A barrel-export guard. Checks what a consumer can actually import rather than what a regex finds in a file,
  and is verified to fail when an export is removed. It only sees runtime values, so type-only exports remain
  unguarded — stated in the test rather than left to look more complete than it is.

- `POST /api/labels/upc-a/export` takes `gtin` rather than `gtinPayload`, and no longer rejects a
  non-compliant label. A 2.5x symbol or a quiet zone lost to artwork is a finding, not a malformed request;
  refusing here would mean the export path and the preview disagreed about what a label is, which is the one
  thing this architecture exists to prevent. A magnification of zero is still a 400.

- Retargeted from Node 22 to **Node 24** (Active LTS; 22 is in maintenance)
- Prettier now owns formatting outright — added `eslint-config-prettier` after
  `eslint-plugin-vue`'s stylistic rules started arguing with it over the same lines
- CI actions bumped to `actions/checkout@v5` and `actions/setup-node@v5`. The v4 pair targets
  Node.js 20, which GitHub has deprecated on its runners and was force-running on Node 24.
- CI now runs on pushes to `dev` as well as `main`. `dev` is the integration branch — everything is cut from
  it and merged back to it — but the push trigger still named only `main`, so the branch carrying all the work
  was the one branch CI never watched. Pull requests were always covered; direct pushes were not.

### Fixed

Phase 5, stage 6.

- The format rule's **pass cited the rule's own paragraph rather than the one that granted the permission**,
  so a label entitled under (d)(11)(iii) was cleared under (j)(13)(ii)(A). `finding.ts` records this exact
  mistake shipping once before — a passing GHS signal-word check reporting under the EU regulation on a US
  label — which is why `passed()` takes a citation at all.
- The tabular display was held to the vertical one's 2.5 inch width and **stacked into a single column**,
  which is the shape it exists to avoid. The reduced displays take the whole panel now.

- The linear display was drawn without the heading 101.9(d)(2) requires, **and a comment beside it claimed
  the heading was there**. The reduced displays are excused from setting it "the full width of the
  information provided under paragraph (d)(7)" — not from carrying it. A comment asserting what the code
  does not do is the same defect the box-rule comment had one stage earlier.
- The type-size rule reported "0 parts of the panel meet the type sizes" as a **pass** on a linear display,
  where one undifferentiated run leaves no servings line, serving size or Calories element to measure. A rule
  with nothing it can identify has declined, not cleared.
- **Declining was the right answer to the wrong question.** With it, *nothing* measured any type size on the
  linear display: a panel at `typeScale: 0.05` — 0.4 point type — came back with ten passes and no violation.
  The premise underneath was the defect. The linear display is **named in every one of the exceptions**:
  (d)(3)(i) and (ii) put both servings lines at 9 point "in ... the linear display for small packages as shown
  in paragraph (j)(13)(ii)(A)(2)", (d)(1)(iii) puts the Calories word at 10 and its numeral at 14 in the same
  sentence, and (d)(7)(iii) puts the nutrients at 8. One run at one size cannot satisfy four different
  minimums, so the display was being drawn non-compliant by default — its Calories numeral set at 8 point
  where the paragraph requires 14 — and the rule that would have said so had been taught to look away. The run
  is a flow of spans now, each set at its own minimum and carrying its own id, which is what makes the drawing
  right and the check possible at once. The same 0.4 point panel reports five violations under five
  paragraphs.
- **The heading had been borrowing a figure that stopped being the largest.** (d)(2) asks for "no smaller than
  all other print size in the nutrition label except for the numerical information for 'Calories'" — a
  relative requirement the engine satisfies by construction, which the type-size rule therefore declines to
  check. It took the serving-size figure, true only while every part was one size; with the Calories word at
  10 and serving size at 9 it would have been the smaller of the two. It is computed from the spans now, so
  "by construction" is something the code does rather than something a comment claims.
- Each nutrient in the linear run also gets an element of its own, so a finding about Sodium outlines the
  words that say Sodium. The whole run was one `nutritionPanel` before, which is the shape that once had a
  finding about Iron outlining the entire label.
- **The abbreviated footnote was printed on every tabular display, and the comment above it reasoned its way
  there backwards.** 101.9(j)(13)(i) relieves "foods in packages **subject to requirements of paragraphs
  (j)(13)(ii)(A)(1) and (2)**" of the (d)(9) footnote and lets them use "% DV = % Daily Value" instead. Two
  named paragraphs again. The comment read "(d)(11)'s tabular display is not one of them, so it keeps the
  abbreviated statement rather than nothing" — but not being one of them is exactly what makes the full
  footnote due. (d)(11) is a set of space accommodations; it permits the arrangement and relieves nothing.
  Nothing caught it because no rule checks the footnote at all.
- **Two `shall`s the tabular display was not drawing.** (d)(4) requires the subheading "Amount per serving"
  and states one exception — "the dual column formats shown in paragraphs (e)(5), (e)(6)(i), and (e)(6)(ii)"
  — which no tabular display is. (d)(6) requires the "% Daily Value" column heading and states no exception at
  all. The display drew neither.
- **The rail told the user a percentage the panel would not print.** 101.9(d)(7)(ii) lets protein's percentage
  be omitted and sends it to (c)(7)(ii), where the amount is corrected by a digestibility score no label
  carries, so the renderer omits it — and the editor's "what the panel will print" column, which spelled the
  same rule separately and missed that branch, showed Protein at 10% beside a panel showing none. The decision
  is one exported function now, `printedPercentDailyValue`, which both the renderer and the rail call.
- A mutation escaped: putting the tabular Calories numeral back to 22 point left the suite green, because
  nothing tested the tabular column of the minimums table at all. It is pinned now, along with the property
  that every reduced figure is lower than its vertical counterpart and none is higher.

- **The entry above has its premise backwards, and the table it pinned was wrong.** 22 point *is* what
  (d)(11)'s tabular display requires; the mutation that escaped was the correct figure, and pinning 14 in
  place fixed the test and not the defect. The minimums table was keyed on the base display — vertical,
  tabular, linear — while **every exception in (d)(1)(iii) and (d)(3) is keyed on a paragraph**, and the four
  exceptions name four different sets of them. The Calories word drops to 10 point in the displays "shown in
  paragraphs (d)(11), (e)(6)(ii), and (j)(13)(ii)(A)(1)" and the linear one; the numeral drops to 14 only "for
  the tabular display for small packages as shown in paragraph (j)(13)(ii)(A)(1)" and the linear display;
  (d)(3)(i)'s servings statement drops to 9 on that same small-package pair alone; and (d)(3)(ii)'s "Serving
  size" drops to 9 on all four. No two of the figures move together, and only "Serving size" and the Calories
  word share a list. One `tabular` row cannot satisfy four lists that disagree, and the one that tried put a
  14 point numeral and a 9 point servings statement on (d)(11)'s display, where the regulation requires 22 and
  10 — drawn that way by the renderer and unreportable by the rule, wrong in both directions at once. The
  table is now keyed on the paragraph that illustrates each display, which is the axis the exceptions are
  written on.
- **The Calories numeral was never measured at all.** It shared the word's element id, and the rule takes the
  smallest primitive under an id, so the word's 16 point always won and an undersized numeral beside a correct
  word could not be seen — the 22 point minimum had no check behind it in any display. It is drawn under its
  own id now and measured separately, while a finding about it still outlines the Calories row a reader can
  point at rather than a bare numeral.
- **The tabular display drew "Calories" and its numeral as one string at one size**, which is the conflation
  that hid the paragraph split: (d)(1)(iii) gives the word and the numeral separate minimums, so a single run
  at a single size cannot satisfy both and misdraws the line besides. They are two primitives on one baseline,
  the taller setting the leading.
- This is the fourth defect in phase 5 of one kind — a figure enforced without reading what it was attached to
  — so the kind is now written down in `CLAUDE.md` rather than rediscovered a fifth time.
- **The tabular display drew its nutrients off the label and reported them present.** The columns were placed
  from the right-hand edge of the serving block unconditionally. On a 60 mm label whose block took 42 of them
  the remaining width was negative, the column count clamped to one, and all fourteen rows were drawn from
  x 42 rightward — past the panel and past the substrate — while `us-food/nutrition-completeness` reported
  `FDA_NUTRITION_COMPLETE`. The nutrients now go beneath the serving block where there is not room for a
  column beside it, and the panel box grows to enclose them, which it did not when its height was measured
  from the top of a block the columns no longer start level with.
- **Overflow was only ever measured downward.** The engine checked the panel against the bottom edge of the
  label and never against the right, which is why the case above was silent rather than reported. It checks
  both now — the reduced displays are the ones wide enough to need it — and a panel that still cannot fit says
  so instead of being drawn away. The column arithmetic was also off by one column: *n* columns occupy *n*
  widths and *n−1* gutters, so the gutter belongs on both sides of the division.
- **The Calories numeral, newly given an id of its own, fell into the 101.2(c) rule.** That rule's own note
  explains at length why the Nutrition Facts panel must be excluded from the 1/16 inch information-panel floor
  — 101.9 sets 8 point rows whose lowercase "o" is 1.52 mm against a 1.59 mm floor, and applying it would
  report every compliant nutrition label in the country. The numeral was not in the exclusion set, so it was
  judged twice under two citations, and having no `ResolvedElement` it reported under a raw element id that
  highlighted nothing when clicked. Splitting an element for one rule put it in reach of another.

- **A "shall" the panel was not drawing.** 101.9(d)(1)(v): "A hairline rule that is centered between the
  lines of text **shall** separate 'Nutrition Facts' from the servings per container statement and shall
  separate each nutrient and its corresponding percent Daily Value ... from the nutrient and percent Daily
  Value above and below it." One sentence, two places, and the panel drew the second and not the first —
  which is exactly why it went unnoticed: the half that was present made the half that was missing look
  handled. Found while reading (j)(13) for something else.
- The test guarding the hairline placement said "no rule above the first nutrient row", which was true when
  written and too broad the moment a required rule appeared higher up. It is scoped to the gap it meant.

Phase 5, stage 5 review. Nine findings, and the two worth naming first are both cases of a *shall* and a
*may* being treated alike.

- **Fat under half a gram must be declared as zero, and was being rounded up to 0.5.** 21 CFR 101.9(c)(2):
  "If the serving contains less than 0.5 gram, the content **shall** be expressed as zero." The gram
  nutrients at (c)(6) and (c)(7) get a *may* for the same threshold, and the two were implemented alike — so
  0.4 g of fat came back 0.5, a compliant "Total Fat 0g" was reported as a violation, and a derived panel
  printed the figure the regulation forbids. A test asserted the wrong answer, which is how it survived.
- **The heading was enforced at 22 points under a citation that says nothing of the sort.** 101.9(d)(2) is a
  *relative* requirement — "no smaller than all other print size in the nutrition label except for the
  numerical information for 'Calories'" — and the 22 points comes from FDA's nonbinding illustrations. A
  panel scaled down in proportion complies and was being reported. The relative requirement is now not
  checked either: this engine always draws the heading largest, so a rule for it could never fail — the same
  call 101.7(f)'s "lines generally parallel to the base" already gets.
- **The percentage finding printed the Daily Value where it meant the declared amount**: "12% is what 78 g
  gives". 78 g is the Daily Value, which gives 100%.
- **The percentage pass counted nutrients it never checked.** A declared percentage with no amount behind it
  could not be recomputed, so it was neither reported nor verified — and the pass said it matched.
- **The panel printed a protein percentage the rule deliberately declines to check.** 101.9(c)(7)(ii)
  corrects protein by a digestibility score no label carries, and (d)(7)(ii) says the percentage "may be
  omitted" — so printing an uncheckable figure was the worst of the three options.
- Clearing the type-scale field set `typeScale` to **zero** — `'' / 100` — and drew the whole panel at
  zero-size type.
- The order rule walked the *expected* entries rather than the listed ones, so everything past the end went
  uninspected and a duplicated trailing nutrient passed.
- `'food-nutrition-row-'` was spelled out in three files. It is exported from one now; drift would have had
  the 101.2(c) rule reporting every compliant 8 point nutrient row.
- A comment said the box rule is "drawn last" where `unshift` draws it first. The code was right and the
  comment would have talked a reader into breaking it.

Phase 5, stage 5.

- **The row elements existed and no rule used them.** Stage 5 gave every nutrient its own element to pay off
  the debt stage 4 recorded, and the four nutrition rules went on anchoring their findings to the principal
  display panel — so clicking a finding about Iron outlined the entire label. The web test that clicks it is
  what caught it, which is the argument for driving the editor rather than asserting on rule output alone.
  Findings about one nutrient point at that nutrient now; findings about the panel point at the panel.
- **21 CFR 101.2(c) does not govern the Nutrition Facts panel, and applying it would have condemned every
  compliant label in the country.** 101.2(b) does list 101.9 among the sections whose information belongs on
  these panels, so a literal reading puts the 1/16 inch floor over the nutrition label too. It cannot be the
  reading: 101.9(d)(7)(iii) sets the nutrient rows at "no smaller than 8 point", and 8 point of IBM Plex puts
  the lowercase "o" at 1.52 mm against a 1.59 mm floor. The specific provision governs, and 101.2(d)(1)
  already defers to 101.9 by name elsewhere. The panel is excluded, and stage 5's own rule checks the sizes
  101.9 sets.
- **The default stock could not carry a compliant label.** The panel alone is 129 mm tall, so on the previous
  120 × 170 mm stock everything below it ran off the substrate — caught by the overflow omissions added in
  the phase 5 review rather than by anyone noticing. It is 120 × 240 mm now, still 44.64 in² and still in the
  same 3/16 inch band. That the old stock was too small is the sort of thing only drawing it reveals.
- **A prefix collision made the panel fail its own rule.** Generated row ids read `food-nutrition-<id>` and
  the fixed ones `food-nutrition-heading`, `-servings`, `-footnote`, so a rule selecting "the nutrient rows"
  by prefix picked up the 6 point footnote and reported it against the 8 point row minimum. Rows are
  `food-nutrition-row-*` now.
- **A rule was drawn where no printed label has one.** The hairline between nutrients was keyed off the loop
  index, and Calories occupies index 0 while being drawn in its own block further up — so a hairline landed
  under the "% Daily Value" heading. It counts rows actually drawn.
- **The separation rule counted one block of ink sixteen times.** Both the panel box and its fifteen rows
  were neighbours, so the pass read "stands clear of the 24 other elements" on a label carrying five printed
  blocks, and a single crowding could have produced a finding per row. The box stands for its contents.
- **`typeScale` was unreachable through the API**, and it is the only way to draw a panel under the minimums
  — so the type-size rule could not be exercised from there at all.
- **The §101.9(j) exemption had shipped in stage 4 with no test.** It appeared in the suite only as *setup*
  for a separation case, which is how a documented branch ends up uncovered while every code it emits looks
  accounted for. It is asserted now, including that claiming it does not excuse a panel printed anyway.

Phase 5, stage 4 review.

- **One blank ingredient row undeclared every allergen on the label.** §403(w)(1)(B)(ii)'s caveat is
  implemented by striking non-allergen ingredient names out of the printed list before searching it, and
  `split('')` splits between every character — so a single empty name turned the list into spaced-out letters
  and nothing was ever found in it again. The rail's "Add an ingredient" button inserts exactly that row, so a
  label printing `whey (milk)` reported milk undeclared the moment a user clicked it, and went back to clean
  when the row was filled in.
- **A nutrient the panel held but did not print was reported by nobody.** The order rule narrows its
  expectation to what `order` lists and leaves omissions to the completeness rule; the completeness rule was
  reading `amounts`. A panel listing 14 of 15 came back "All 15 mandatory nutrients are declared" beside
  "14 nutrients run in the order 101.9(c) sets" and no failures at all. Completeness judges what is printed
  now — where an order is stated, that order is the panel.
- **The example label declared an allergen the food does not contain.** The seeded document marked
  `whole grain rolled oats` as wheat, so the first label anyone opens printed `whole grain rolled oats
  (wheat)` and `Contains: wheat.` Oats are not wheat and are not one of the nine. On a tool whose only value
  is being right, the demo being wrong is the worst place for it to be. The example is oat and almond granola
  now, which is true and exercises §403(w)(2)'s specific-type requirement into the bargain.
- The fixture carried **two copies of the ingredient list** — a `BASE_INGREDIENTS` const and an inline array
  inside `BASE` that was never switched over — so the corrected allergen data landed in one of them and not
  the other, and a test written to catch exactly that caught it. Collapsed to one.
- Renaming the example's nut ingredient to `almonds` made two fixtures stop provoking their rules, because an
  ingredient whose own name carries the food source satisfies §403(w)(1)(B)(i) by itself. They use a name that
  says nothing now, which is the case worth testing anyway.

Phase 5, stage 4.

- **I invented the rounding increments for the vitamin and mineral weights, and the regulation's own worked
  example caught it.** The (c)(8)(iv) table sets units and Daily Values but no increments, and I filled the
  gap with 0.1 mg and 10 mg figures that looked reasonable. 101.9(c)(8)(ii) actually says the amounts use "the
  levels of significance given in paragraph (c)(8)(iv) ... except that zeros following decimal points may be
  dropped, and **additional levels of significance may be used**". So whole units is a baseline and not a
  requirement, 235 mg and 235.4 mg of potassium are both proper declarations, and no single value can be
  demanded. The invented 10 mg increment turned 101.9(d)(8)'s printed "Potassium 235 mg 6%" into 240 mg — the
  conformant fixture disagreeing with the regulation is what surfaced it. Those weights are no longer checked
  for rounding; their percentages still are.
- **Zod 4 makes a record over an enum key exhaustive**, so the API demanded all fifteen nutrients and answered
  400 to a panel declaring fourteen — the boundary refusing the very label the completeness rule exists to
  judge. It also rejected any single-nutrient override. `z.partialRecord` is the one that means what was
  meant.
- **Two mutations escaped, both on clauses I had gone to the source to get right.** Accepting only one basis
  for the percentage, and forcing the mineral weights to a single value, each left the suite green — the code
  was correct and nothing held it there. The subtle clause and the untested clause turn out to be the same
  clause, because subtlety is what makes a case easy to leave out of a fixture.
- A script asserted only that it had changed the file, so a two-replacement edit passed while one half of it
  silently missed its anchor and a value import was never added. Each replacement is asserted separately now.
- **A golden vector that could not fail.** The sodium rounding test asserted 148 mg rounds to 150, and its own
  comment said the point was to prove the band above 140 mg is 10 rather than 5 — but 148 rounds to 150 under
  either, so the vector proved nothing. A mutation collapsing the three sodium bands into one left the suite
  green. It asserts 163 → 160 and 145 → 150 now, which the 5 mg band cannot produce. The comment had described
  the right test and the assertion had not implemented it.

Phase 5, stage 3 review.

- **The relative type-size comparison failed the most ordinary layout there is.** §403(w)(1)(A) sizes the
  "Contains" statement against the ingredient list, and each block was converted through *its own* casing —
  an all-caps list on cap height, a mixed-case statement on the "o" — so two blocks set at an identical 4 mm
  em came out 2.79 mm against 2.16 mm and a typesetter who set both to one size got a violation. A comparison
  between two blocks has to use one basis on both sides or it is not measuring type size.
- **The engine composed an allergen declaration the recipe did not support.** A `containsStatement` id left
  behind after its ingredient's allergen was cleared still printed `Contains: milk.` on a food containing only
  sugar, because the source name fell back to the category. Nothing reported it either — the allergen rule
  returns early when no ingredient bears one — so the label came back with nine findings, all passes. An
  orphaned id now draws nothing and records an omission.
- **Two tree nuts could never both be named.** The statement was composed per allergen *id*, taking the
  specific type from the first matching ingredient, so almonds and walnuts drew `Contains: almonds.` and the
  rule then reported walnuts undeclared with no route through §403(w)(1)(A) that could fix it.
- **The form fabricated a food source name.** Changing an ingredient's allergen kept the specific type
  belonging to the old one, so fish/"cod" followed by tree-nuts produced `walnut pieces (cod)` — which the
  rule accepted, because as far as it could tell a source had been declared. And an allergen cleared from an
  ingredient lost its "Contains" checkbox while staying in the statement, leaving no way to untick something
  the label went on naming.
- **A duplicate import dropped a whole test file and the run still read green**: 585 tests passed with no
  failing test, because the 65 that could not load counted as nothing. `Test Files 1 failed | 34 passed` is
  the line worth reading. Checking `Tests` alone is how a suite quietly stops covering what it claims to.
- **Every phase 5 entry under this heading was written and silently lost, twice over.** The insert anchored on
  `"### Fixed\n\nPhase 4, "` where the file reads `"Phase 4 review."`; `str.replace` returns the string
  unchanged when it matches nothing, and every later anchor depended on the first having landed. Two commits
  shipped with their Added entries and none of their Fixed ones, and one entry described a code fix that had
  itself failed to apply. This changelog already records the same class of defect twice — "the patch to the
  shared text helper silently failed to apply and was never checked". Third time. Every edit here now asserts
  that it changed the file.

Phase 5, stage 3.

- **A rule that could not fail, caught before it shipped.** The engine appended §403(w)(1)(B)'s parenthetical
  wherever it knew an allergen, so an undeclared allergen was undrawable and `FDA_ALLERGEN_NOT_DECLARED` was
  unreachable — a check that clears every label put to it, the shape `ResolvedSymbol` was restructured to
  avoid and the reason 101.7(h)(1) was not shipped at all. Whether the parenthetical prints is stated on the
  ingredient now, the way both GHS signal words can be ticked.
- **The adjacency allowance was guessed and was wrong.** Measuring "immediately after or adjacent to" against
  the statement's em alone made it narrower than the gap the engine leaves between any two blocks, so every
  conformant label came back non-adjacent. It is measured off the ingredient list's own line advance now.
- The allergen table's lookup copied an `Object.hasOwn` guard out of habit and allocated a fresh nine-key
  object on every call to prevent nothing: a `Map` does not walk a prototype chain. That guard belongs on the
  plain-object tables in `text/metrics` and `ghs/statements` and nowhere else.
- The reference module is `fda/`, not `usFood/`, after `packageExports.test.ts` rejected the camelCase
  directory. The guard was right and the name was wrong — top-level modules are named for the body whose data
  they carry, which is what `gs1/` and `ghs/` already do.

Phase 5 review — findings across stages 1 and 2.

- **A quantifying statement covering the whole list produced a false pass.** With the grouped count at or past
  the length, the order rule sliced its list to nothing and reported "0 ingredients run in descending order of
  predominance by weight" — a pass, with a citation, about a list it had not looked at. The engine drew
  `INGREDIENTS: . Contains 2 percent or less of …` beside it. The form never lowered the count on removal and
  the API set no upper bound; all three are fixed, and the API refuses rather than clamping silently.
- **The 101.2(c) floor was read from one line of a wrapped element.** A statement breaking to an all-caps
  first line and a lower-case second was judged on the first and cleared at 2.5 mm of em while the responsible
  firm at the identical size failed at 1.35 mm. 101.7(h)(2) asks whether upper and lower case "are used" — of
  the text, not of a line of it.
- **Content ran off the stock and nothing said so.** Four hundred ingredients put two mandatory elements at
  509 mm and 516 mm on a 170 mm label with zero omissions recorded. This is the phase 4 defect repeating,
  where a product identifier set 88.9 mm on a 74 mm label ran off the substrate and was recorded nowhere.
  Blocks now record a detail omission when partly cut and an element omission when they start past the bottom
  edge, which gates the export.
- **Rounding reintroduced the em/letter-height defect one decimal place down.** The stage 1 review fixed the
  type-size override to seed from `fontSizeMmForGlyphHeight`; `toFixed(2)` then rounded 6.823066 to 6.82,
  0.002 mm short and past the tolerance, so ticking the box still reported a compliant label too small. A fix
  that is right to six places and wrong at two is still wrong.
- **The §101.100 exemption was excusing more than it grants.** Claiming it short-circuited the rule while the
  engine went on drawing the list, so a printed statement in the wrong order went unchecked. It relieves a
  food of having to *bear* a list, not of ordering one it prints.

Phase 5, stage 2.

- **A mutation escaped the suite and the gap it found was real.** Fixing the 101.2(c) rule's glyph basis at
  cap height instead of reading the casing left every test green, so nothing pinned the one clause that makes
  the rule correct. An all-lowercase ingredient statement measured on capitals clears type 23% under the
  floor.
- Two stage 1 tests asserted a literal pass count, which stage 2 made wrong the moment it shipped a fourth
  rule. They count against `US_FOOD_RULES.length` now — a total that has to be edited every time a rule lands
  is a test nobody trusts by the fourth edit.
- The "nothing else on the panel" separation test was passing for the wrong reason a second time, by the same
  mechanism: it cleared the statement of identity while the panel had since gained two more elements.

Phase 5, stage 1 review.

- **A label with no net quantity declaration reported three passes and no findings.** The engine drew an empty
  text primitive; the type-size rule measured the empty string, found it 4.76 mm "on capital letters", and
  passed it with a real CFR citation. Blank text now draws nothing, so all three measuring rules decline, and
  `netQuantityPresent` reports what is actually wrong. **Four rules declining is not four rules clearing.**
- **An absent statement of identity still occupied 7.8 mm of the panel.** `wrapTextMm('')` returns one empty
  line, so the engine pushed an invisible primitive and an element for it, and the separation rule measured
  the declaration against ink that will never be printed.
- **The form rail reintroduced the em/letter-height conflation this stage exists to remove.** Ticking "set the
  type size by hand" seeded an em with a 101.7(i) letter height, so taking control of the size on a compliant
  label wrote 4.76 mm and instantly produced a violation.
- **The rail authored half of a regulated statement.** The SI declaration was a checkbox that wrote `(340 g)`
  whatever the inch/pound half said, so `NET WT 5 LB (340 g)` passed with a conversion that is simply false.
  It is a typed field now, and empty means absent.
- **The metric exemption claimed a declaration "stands alone" when it did not.** Both exemptions are
  permissions, so a label can carry both and still be exempt.

Phase 5, stage 1 — found by reading 21 CFR 101 from the eCFR before building on `geometry/pdp.ts`.

- **`21 CFR 101.105` does not exist, and this project was about to cite it.** It is the number this same
  section carried until **81 FR 59129**, 29 Aug 2016, redesignated it as **101.7** — out of subpart G, where
  FDA noted it had never belonged because it "contains no information pertaining to when a food is exempt".
  Paragraph letters survived unchanged, and the 2016 edition of §101.105 is word-for-word identical to the
  current §101.7 on the type-size table. Much of the secondary literature still points at the dead number.
- **The measured letter depends on the casing, and `pdp.ts` said it was always the "o"**, citing 101.7(i),
  which is only the table. The measurement rule is **101.7(h)(2)**: capitals are the default and the "o" is
  the exception. `NET WT 12 OZ` is judged on its capitals, and assuming otherwise over-demands type by a
  third.
- **The em-to-letter ratio was assumed at about a half and is 0.540.** `text/metrics.ts` carried advance
  widths only, so the ratio was not measurable and `layout/types.ts` carried a standing prohibition on judging
  type size from `fontSizeMm`. An em is 1.852 lowercase "o"s and 1.433 capitals; comparing a requirement
  against `fontSizeMm` directly clears type at **54 percent** of the legal minimum.
- **The "o" is not the x-height**, and `OS/2.sxHeight` would have been wrong by 4.7 percent: a round letter
  overshoots at top and baseline. The rejected reading is kept as a test.
- **Dual metric/US units is not in 21 CFR 101.** FDA proposed SI declarations in 1993 and never took final
  action. The requirement is **15 U.S.C. 1453(a)(2)**, with exceptions cited to their own paragraphs rather
  than to the general clause.
- **101.7(i)'s closing sentence was missing entirely**: a declaration blown, embossed or molded into a glass
  or plastic surface needs a sixteenth of an inch more type. The CFR's own cross-reference in that sentence
  points at "(h)(1) through (4)" where it means (i)(1) through (4) — an error in the official text, now noted
  in a comment so a later reader does not "correct" it.
- **Two rules deliberately not shipped, recorded as decisions.** 101.7(h)(1)'s 3:1 cap, because
  `TextPrimitive` has no horizontal scale so the rule could not fail; and 101.7(h)(3)'s half-height allowance
  for fraction numerals, because the declaration is set as one run. The engine records an omission for the
  second.
- **Three comments denied a capability the tree now has**, written before phase 4 added the advance-width
  table and never updated when it did.
- **A fixture that proved nothing**, caught by inspecting what the rules actually returned: the molded-bottle
  case was sized on the reasoning that 6.823 mm gives capitals of exactly 4.7625 mm, but its declaration reads
  `NET WT 12 OZ (340 g)` and that lowercase `g` puts the run on the "o" basis, so it failed the *printed* band
  too and would have passed with the marking-method code deleted.

Phase 4 review. Fifteen findings from a full pass over the branch, and the most serious is about how the
regulatory data was checked rather than about any single line of it.

- **The duplicate-heading defect came back.** `## [Unreleased]` had accumulated seven `### Fixed` headings and
  two `### Changed` ones, because each stage's entry was inserted above the last rather than merged into the
  section that already existed. This changelog records fixing exactly that once before — "Duplicate `### Added`
  and `### Fixed` headings under one `## [Unreleased]`, created by an earlier insert". Same cause, same file,
  a second time. Consolidated to one heading per category in Keep a Changelog's order, with the content
  verified line-for-line against the previous version.

- **Twelve statements carried corrupted regulatory text, and the verification could not have caught it.** The
  check was "every extracted string appears verbatim in the source PDF" — computed with the same extractor on
  both sides, so any artefact it introduced matched itself. That proved the parser was self-consistent, not
  that the text matched the regulation, which is the shape `CLAUDE.md` explicitly warns against. EUR-Lex
  typesets the degree sign as a raised letter `o` that the text layer emits as a separate character, so `P412`
  stored *"50 o C/122 o F"* and would have printed that on a label; six more had a line break after a slash
  welded into a space, giving *"vapours/ spray"*. Each was corrected by rendering that row of the PDF at
  300 dpi and **reading it**, which is independent of the text layer in the way the original check was not. Two
  apparent defects turned out to be real and were left alone: `P250` and `P401` genuinely set a space before
  the closing full stop, and `P410 + P412` genuinely reads *"Do no expose"* where `P412` reads *"Do not
  expose"* — the regulation's own typo, pinned by a test so nobody tidies it away.
- **A mistyped hazard id produced a green pass.** `hazards` was accepted as free strings and unknown ids were
  silently discarded, so an id one character off drew *no pictograms at all* and the rules reported
  "every pictogram on the label is required by a declared hazard class" as a pass. The schema now validates
  against `label-core`'s own list, as it already did for signal words and pictogram codes. It is a 400.
- **A prototype key crashed the layout engine.** `hazardStatementText(regime, 'constructor')` returned a
  function rather than `undefined`, sailed past the `!== undefined` guard and threw on `text.split` — a 500
  from a well-formed request. The same defect class sat in the font metrics table and in the PDF exporter's
  face allowlist, which its own comment calls a security boundary. All three use `Object.hasOwn` now.
- **`pictogramSet` reintroduced the disagreement stage 5 removed.** It compared the drawn set against
  `requiredPictograms` rather than `applyPrecedence`, so it raised "GHS07 is required and is not on the label"
  for sets this tool had itself derived as Article 26-compliant.
- **Only statements were wrapped.** The previous entry claimed text wrapping was in place; it was in place for
  statements and nothing else, because the patch to the shared text helper silently failed to apply and was
  never checked. A realistic product identifier — mandatory under CLP Article 18 — set 88.9 mm on a 74 mm
  label and ran off the substrate with no omission recorded and no rule measuring it.
- **The label-size finding pointed at an element that did not exist.** It anchored to `label-border`, which
  neither engine ever put in `ResolvedLayout.elements`, so clicking it set the selection and drew nothing —
  the same silent break this engine records having fixed for pictograms. The label is now an element in its
  own right.
- Several omissions shared one element id, which `LabelTextView` keys its list on.
- The export button's explanation read `omissions[0]` while the button itself filtered on scope, so a disabled
  button could explain a non-blocking omission.
- Three copies of "which omissions block an export" and two of the download-filename sanitiser are now one
  each, in `label-core` beside the types they interpret. The small-container thresholds are read from the rule
  that enforces them rather than restated in the form — a regulatory figure written twice is one that drifts.
- `runRules` fell off the end of its switch for a label type `LABEL_TYPES` already declares, returning
  `undefined` where every caller expects an array. An exhaustiveness check makes that a compile error.

- `docs/DESIGN.md` described the small-container provision, and was wrong in four ways: it had the rule
  backwards (a permission to use fold-out labelling, where the regulation applies when fold-out labelling is
  *not feasible*), used "under 100 mL" where the text says "less than or equal to", omitted two of the five
  required elements — the manufacturer's phone number and the outer-package statement — and never mentioned
  the second tier at 3 ml. CLP's own derogation, a different rule at a different threshold, was absent
  entirely. Corrected against both sources.

Phase 4, stage 5 — precedence applied, not only reported.

- **The editor's own default output was non-compliant.** Deriving pictograms from a classification returned the
  raw Annex V set, so a chemical classified for serious eye damage and skin irritation produced the corrosion
  pictogram *and* the exclamation mark — and the precedence rule immediately flagged it. The form produced a
  label its own rules rejected. `docs/DESIGN.md` asks that overlapping hazard classes "resolve to the correct
  pictogram set"; they now do.
- **Article 26 lives in one place, and both consumers read it.** The derivation needs it to build a compliant
  set and the rule needs it to judge one, and two implementations are how a form comes to disagree with its own
  checker. `ghs/precedence.ts` returns the clauses that apply; the rule turns them into findings and the
  derivation removes what they forbid. A test pins the consequence: a set the derivation produced has no
  mandatory suppression left for the rule to find, across both regimes.
- **Clauses that make a pictogram optional are deliberately not applied.** "Shall be optional" means a supplier
  may omit it, not that they must, and silently removing a hazard symbol would be this tool making a labelling
  decision on someone else's behalf — while hiding a hazard while doing it. They stay on the label and the rule
  raises them as guidance.

- **Two precedence clauses reported a violation on labels that were correct.** Article 26(1)(c) and (d) were
  checked against the corrosion and health-hazard pictograms being present and against the *classification*
  that would require the exclamation mark — but never against the exclamation mark actually being on the
  label. So a label that properly omitted GHS07 was told that GHS07 may not appear on it. Reachable from the
  editor as soon as the derivation started removing it, and shipped in the stage 2 rules commit. Found by
  writing the test that asserts the derivation and the rule cannot disagree, which is the only thing that
  would have looked.
- The precedence fixtures now state their offending pictogram set explicitly rather than relying on the
  derivation to produce one. That makes each a genuinely wrong label rather than a reflection of the engine's
  own bad default — which is what a known-bad fixture is supposed to be.

Phase 4, stage 4 — text that stays on the label.

- **Statements wrap, and they wrap at layout time.** Measured against the embedded typeface, 58 of the 199
  statements were wider than the panel they were drawn on and ran off the edge, the worst nearly four times its
  width. Every drawn line now fits: across all 70 hazard statements, zero lines exceed the panel, with the
  widest at 65.74 mm of 66.
- **A shared advance-width table, not a measurer injected per renderer.** The obvious fix — let each renderer
  measure with what it has — would have the browser using canvas metrics and the server using PDFKit's, and two
  measurements that agree today and diverge on one character tomorrow move a line break in the preview and not
  in the print. `text/metrics.ts` is generated once from the TTFs by
  `npm run generate:font-metrics`, and both consumers read identical numbers. Line breaks are geometry, and
  this engine computes geometry once.
- Checked against what will actually be drawn rather than assumed: the table agrees with PDFKit's own
  measurement of all 199 statements to within 0.28% at worst, and is the wider of the two in 190 of them.
  Kerning is deliberately excluded — it narrows a pair, so omitting it overestimates and wraps marginally
  early, which is the safe direction to be wrong in.
- A single word wider than the line overflows rather than being hyphenated. Hyphenation is language-specific,
  and breaking a hazard statement in the wrong place would read wrong rather than merely look wrong.
- Element boxes grow to the wrapped height, so a rule measuring a statement block measures what was drawn
  rather than what one line would have been.

Phase 4, stage 3 — the GHS form rail, and the end of free-text regulatory strings.

- **Classification is the input; the pictograms follow.** The rail asks what the substance *is* — its hazard
  classes, from CLP Annex V — and derives the pictograms. Asking a user to choose pictograms directly is asking
  them to apply Article 26 by hand and then checking their arithmetic. The 44 classifications are grouped by
  Annex I part so they read as four lists rather than one.
- **Statements are chosen by code and never typed.** The dropdown shows `H225 — Highly flammable liquid and
  vapour.`; what is stored is `H225`, and the text is looked up. There is no longer any path by which a
  paraphrase can reach a label.
- `GhsLabelData` now carries `hazardStatementCodes` rather than statement text. Stage 1 held these as free
  strings and said the lookup would replace them once the tables existed; this is that replacement, and it
  closes the last route by which regulatory text could be authored rather than retrieved.
- **A code with no verified text for the label's market is omitted, not substituted.** Asked for H225 on a US
  label, the engine draws nothing and records why — the OSHA wording is untranscribed, and printing the EU
  wording would produce a label that looks complete and is not. The rail does the same thing visually: it
  offers no statement dropdown for that market and says why, rather than presenting an empty one.
- The form rail split by label type, with `EditorSection` — which owns half the finding ↔ form link — staying
  common to both. A rail per type with its own section wrapper would let the signature interaction work on one
  label type and silently not on the other, which is exactly the defect the stage 2 verification found.
- The signal word is still chosen rather than derived, and **both words can be selected at once**, so a label
  violating Article 20(3) can be drawn and reported. Deriving it needs CLP Annex I Parts 2–5 — 28 tables across
  157 pages — which stays deferred. Enforcing it by rule rather than by disabling the control is the right way
  round anyway: a form that cannot express a wrong label leaves the rule with nothing to catch.

Phase 4, stage 2 — the GHS rules. Six of them, each citing a clause that was read rather than recalled, and
each shipping with a label that provokes it.

- **Pictogram precedence, enforced properly rather than approximately.** Three of CLP Article 26's five rules
  turn on *why* a pictogram is on the label, not merely that it is: 26(c) suppresses the exclamation mark under
  the corrosion pictogram only where it is there for skin or eye irritation, and 26(d) only where the health
  hazard pictogram is there for respiratory sensitisation. A rule firing on "GHS05 and GHS07 are both present"
  would report a violation on a label whose exclamation mark came from acute toxicity category 4 — a false
  verdict under a real citation. Reading the classification is what makes the difference, and the rule
  **declines** when a label lists pictograms without hazards, because without the cause the article is
  unanswerable.
- Two of Article 26's clauses say a second pictogram "shall be optional", not that it is forbidden. Those are
  **guidance**, not violations. Flattening all five into violations would misstate the law in the stricter
  direction, which is no more correct than missing them.
- Signal-word precedence, label dimensions against Table 1.3, pictogram dimensions, pictogram integrity, and
  the regime's recognised pictogram set. Each cites the regulator it actually judged against — the dimensional
  rules **decline entirely under OSHA**, which sets no minimum size anywhere, because nothing to measure
  against is not a pass.
- **An empty frame is not a pictogram**, and the engine currently draws nothing else. OSHA C.2.3.1 forbids a
  frame without its hazard symbol outright, so every US label this engine produces now carries a blocking
  finding saying so. That is the honest state of things while the Annex V specimen artwork is unverified, and
  far better said by a rule than left implicit in a source comment.
- Eight known-bad fixtures asserting the exact code, severity **and citation string**, plus a conformant
  control. The precedence fixtures classify each label so the exclamation mark is present *for the right
  reason* — a fixture that merely listed two pictogram codes would pass against the broken rule this project
  nearly shipped.

- **Clicking a pictogram finding set the selection and then drew nothing.** The signature interaction —
  click a finding, see the offending element outlined — was extended to a second label type without anything
  ever pointing it at one. GHS findings carry element ids like `ghs-pictograms-GHS05`, but the engine recorded
  only the pictogram *strip* in `ResolvedLayout.elements` and left the individual pictograms in
  `layout.pictograms`, which is not where the canvas, the text-equivalent view or the form ring look for a box.
  So the store held the right element id and the canvas silently had nothing to draw. Each pictogram is now an
  element in its own right. Found by driving the real editor rather than by reading, which is the only way this
  class of defect surfaces.
- **A label could contradict its own classification and be reported as passing.** The precedence rule judges
  the pictograms that were *drawn*, which is correct, but nothing compared that set against the hazards the
  document declared. A label declaring serious eye damage and skin irritation while drawing the flame came back
  with precedence "met" — a green tick on a pictogram set no declared hazard justifies. A new rule compares the
  two: firm where it can be certain (a pictogram nothing requires is a violation) and deliberately soft where it
  cannot (a missing pictogram is an advisory, because Article 26 legitimately removes some and this rule does
  not model which).
- **Two of CLP's own pictogram minimums fail CLP's own one-fifteenth rule, and the rule as first written
  reported them as violations.** The regulation states the requirement twice — a dimension per capacity band in
  Table 1.3, and in 1.2.1.3 a floor of one fifteenth of the label's information area. Checking both looked
  obviously right. They are the same requirement written twice: the tabulated dimension is
  `sqrt(labelArea / 15)` rounded to the nearest millimetre, and all four bands match. Two of those roundings go
  *down*, so applying the fraction as well made a 32 mm pictogram on a 200 litre drum miss by 12 mm² — 1.2%,
  entirely an artefact of rounding, and reported against the regulator's own tabulated figure. The dimension
  check now enforces both provisions, and the arithmetic is pinned by a test so it cannot quietly stop being
  true.
- **Every OSHA citation in the tree was written from memory and has now been verified.** Twelve subsection
  references across the rules and the reference data — C.2.1.1 through C.2.1.4, C.2.3.1, C.2.3.2, C.2.3.4 and
  C.2.4.7 — were read from the eCFR API on 2026-09-12 against title 29 as issued on 2026-09-09. All twelve are
  correct, including a quotation of C.2.3.1 that claimed to be verbatim and is. Getting them right from memory
  is not the same as having sourced them, and `CLAUDE.md` is explicit that an unverifiable citation is worse
  than no rule; the provenance is now recorded beside them.
- **The rules were dead code.** Four rule files were written, compiled and committed to a branch while
  `GHS_RULES` remained an empty array and nothing exported them, so the suite stayed green at 436 tests with
  nothing being checked. Worse, two tests asserted the emptiness — pinning the broken state as though it were
  the specification. They now assert the opposite, and the count rose to 458 the moment the rules were wired.
- `passed()` could not carry a citation, so a *passing* signal-word check on a US label was reported against
  the EU regulation. It takes the same override `finding()` already had.

Phase 4, stage 1 — a GHS chemical label that draws. No rule ships in this stage: the point is to make a
chemical label able to be **wrong**, the same way phase 3 stage 1 had to make a barcode label able to be wrong
before the rule engine had anything to catch.

- **A path primitive, and both renderers grew a fourth case.** Rectangles and lines drew a barcode label
  completely; a GHS pictogram is a red square set at a point around a glyph, and no composition of rectangles
  makes one. `PathPrimitive` carries **structured commands in millimetres**, not an SVG `d` string — the plan
  said `d` and PDFKit's parser, and that was wrong. It would have made preview == print depend on two
  independent SVG path parsers agreeing, which is the trade this project already declined once when it threw
  away bwip-js's vertical output rather than let a library's metrics feed back into bar positions. Each
  renderer emits its own form from the same numbers. The cross-renderer equivalence test was extended to cover
  paths and confirmed to fail when the PDF side skipped its millimetre conversion.
- `ghs/` — CLP label and pictogram dimensions, and the nine Annex V codes with their symbol names, read from
  the consolidated regulation rather than recalled. **Every figure traces to `02008R1272 — EN — 01.09.2025 —
  029.003`**, retrieved 2026-09-11.
- **The pictogram dimension was ambiguous in the source, and the source resolved it.** Table 1.3 says "not
  smaller than 10 × 10" and §1.2.1.1 says a pictogram is "a square set at a point" — so is 10 mm the square's
  edge or its bounding box? They differ by a factor of two in area. §1.2.1.3 sets a floor of 1 cm², and a
  10 mm edge is exactly 100 mm² while the bounding-box reading gives half that. Only one leaves the regulation
  consistent with itself. The rejected reading is kept as a test so the decision stays visible rather than
  becoming folklore.
- `layOutGhsLabel`, a sibling of `layOutUpcALabel` rather than a branch inside it. It takes no barcode encoder,
  because a chemical label has no symbol to encode. It resolves rather than refuses: an undersized pictogram
  or undersized stock is drawn as asked, because a label that cannot be resolved cannot be measured.
- `ResolvedPictogram` keeps `drawnSideMm` and `requiredSideMm` apart, for the reason phase 3 learned the hard
  way — `quietZoneLeftMm` was a restatement of the specification under a name that read like a measurement,
  and a rule written against it passed every label put to it. Only the drawn figure can fail.
- **The pictogram glyphs are deliberately not drawn.** CLP Annex V requires conformance to specimen artwork
  published with the standard, and no verified vector of it could be retrieved. Each frame is drawn to its
  resolved size and each missing glyph records a `LayoutOmission` saying so. An approximated flame would look
  compliant without being so, which is the failure this project exists to prevent.
- `LayoutOmission.scope` distinguishes an **absent element** from a **missing detail**. The export gate was
  "any omission is a 422", which was correct while one label type existed and would have made every GHS export
  a 422, since every GHS label omits its glyphs. A UPC-A with no symbol is still refused; a GHS label with
  frames and no glyphs still ships.
- **The label-type seam.** `RuleContext` is now a discriminated union and every rule declares `appliesTo`, so
  `runRules` narrows on the type and hands each rule set a context it already matches — no cast anywhere. The
  alternative was one widened context and an assertion at the dispatch, and this project has been bitten by
  exactly that: the export route's `as never` switched off the only check that the request schema and
  `UpcALabelData` still described the same thing.
- `POST /api/labels/ghs/export`, and the editor renders either label type. Both enums in the request schema are
  derived from `label-core`'s own lists rather than restated.

- **The signal word would have printed in a different typeface than it previewed — and the first fix moved the
  bug instead of closing it.** Worth recording in full, because it took three attempts and the first two both
  looked correct.

  The GHS template first asked for `IBM Plex Sans Bold`, which the PDF exporter does not embed, so its
  allowlist quietly substituted the regular weight in print while the browser rendered bold. That was caught
  and "fixed" by renaming to `IBM Plex Sans SemiBold` — a face the exporter *does* embed. But the browser
  declares one family at two weights, not two families, so there is no `@font-face` by that name at all: the
  preview fell back to the system sans instead, and the divergence simply changed sides. The word `DANGER` on
  a hazard label, in a different typeface in preview than in print, through a fallback designed not to
  complain.

  The reason it survived a fix is that the only guard read the exporter's allowlist. A font is a contract
  between the layout and **two** renderers, and a test that reads one of them cannot see a mismatch with the
  other. `TextPrimitive` now carries `fontWeight`, which is what both renderers actually understand — SVG
  emits `font-weight`, and the exporter resolves family plus weight onto its registered face — so the layout
  never names a bold family again. Weight is expressed as intent and satisfied differently by each renderer,
  exactly as `anchor` already was.

  Two tests now, one per side, and the new one was confirmed to fail on the flagged state **while the old one
  passed it**, which is the whole point. Verified in a real export: the PDF embeds `IBMPlexSans-SmBld` and uses
  it for the signal word alone, and the SVG asks for `IBM Plex Sans` at `font-weight="600"`.
- `PathCommand` and `PathPrimitive` were declared but never re-exported from the layout barrel, so a consumer
  authoring pictogram artwork could not name either without deep-importing `layout/types`. The barrel guard
  sees only runtime values and types are erased before it runs — a limit it documents about itself, and the
  second time that limit has let something through.
- The pictogram strip computed its own width and each frame's position from two separate expressions of one
  formula, so a change to the spacing could have moved the frames without moving the box that measures them.
  Its `length - 1` was also non-negative only by grace of the guard above it. One expression now, used by both.
- `docs/DESIGN.md`'s OSHA compliance dates were wrong and superseded. It gave "substances 19 Jul 2026,
  mixtures 19 Jan 2028"; 29 CFR 1910.1200(j) as of the 2026-09-09 eCFR issue gives 19 May 2026 and 20 Nov 2026
  for substances and 19 Nov 2027 and 19 May 2028 for mixtures — manufacturers and employers respectively, a
  distinction the old summary lost entirely. The first has already passed.
- `docs/DESIGN.md` summarised CLP Article 26 as two suppression rules. There are five, and two of them make
  the second pictogram **optional** rather than forbidden — a rule engine built on the summary would report
  violations that do not exist.

Phase 3, stage 3 — the editor. Three panes, and the link between them that is the whole point.

- `/labels/new` — the form rail, the canvas and the findings rail, on an in-memory document. `/labels/:id` and
  persistence are a later phase; inventing an id now would mean either a fake route parameter or a
  browser-storage layer built to be thrown away, and the route shape is the cheaper of the two to change.
- **Click a finding and the offending element outlines on the canvas and its form section rings. Focus a field
  and the same element outlines.** One piece of store state carries both directions, so the two halves cannot
  drift into disagreeing about what is selected. It is tested by driving the real components rather than the
  store alone — the store holding the right element id proves nothing about whether the canvas draws anything
  — and the test was confirmed to fail when the outline was disabled.
- Findings grouped by the ANSI Z535.4 signal-word scale, passes collapsed at the bottom. Every severity
  carries an icon and a word; `theme.test.ts` already pins why, since warning and pass are within 1.06 of each
  other in luminance on this chrome and all but identical in greyscale.
- The rail announces through a **polite** live region carrying a summary, not `role="alert"` per finding. The
  findings recompute on every keystroke, and an assertive region per item would interrupt a screen-reader user
  continuously while they typed a GTIN. The summary is what changed; the detail is there to navigate to.
- Overlays drawn into a second SVG sharing the label's `viewBox`, so an annotation sits in the same millimetre
  space as the thing it annotates and stays registered at any zoom: hatched quiet-zone bands, symbol dimension
  callouts, and the selection outline. Selection is dashed and inset so it cannot be read as a severity —
  it is transient interface state and says nothing about the label.
- "Label contents as text" — every element with its position and size, and every omission with its reason. An
  accessibility requirement for an SVG canvas that turns out to be the fastest way for anyone to see what the
  layout engine actually produced.
- Export warns rather than refuses when a blocking finding is present. "Non-compliant as drawn" is what that
  severity means, and exporting anyway is the user's call — the confirmation only makes sure the finding was
  seen.
- A half-typed GTIN reads as a form state, not a compliance verdict. Inventing a finding for it would fire on
  every keystroke.

Phase 3, third review. Four findings, all in the web layer — and the notable result is where they are *not*.
The second round's fixes were the least-reviewed code in the phase and the ones with the worst track record,
since the first round's fixes had introduced a regression. This pass found nothing wrong with them: the
narrowed overprint suppression, the vertical-containment measurement, the font allowlist, the number
validation and the 422 export path all came through clean, as did every rule and citation in `label-core`.

- **Focusing a field could clear the highlight the user had just set.** `EditorSection` emitted its `select`
  event on every `focusin`, passing an element id that Stock and Digital Link do not have — so the emit
  carried `undefined` and the store read it as "nothing is selected". The cost lands on the one interaction
  this phase exists for: click a quiet-zone finding, see the symbol outlined, then tab into Stock to widen the
  label and fix it, and the outline showing what needs to move vanishes mid-edit. The canvas and the rail stop
  agreeing about what is selected at exactly the moment it is being acted on. Only a section that owns an
  element now speaks for the canvas, and the emit is typed `string` rather than `string | undefined` so the
  invariant is stated rather than remembered. The existing test only ever focused a field that *did* own an
  element, which is why it passed throughout.
- The overlay checkbox ids were hardcoded, reintroducing the exact collision the hatch pattern had just been
  fixed for — three lines below the comment explaining why hardcoding them was wrong. Two canvases on a page
  bound both sets of labels to the first one's checkboxes, leaving the second's overlays untoggleable by their
  label. Both ids are now seeded from `useId()`, like the hatch beside them.
- The uncertifiable-symbol notice hand-rolled `.toFixed(2)` instead of the shared `mm()` helper. This is the
  third instance of that pattern and the second time it has been recorded as fixed; `mm()` exists precisely
  because raw `toFixed` skips `collapseFloatNoise`, which is what produced the "14.33 / 14.32" readout on a
  label symmetric to the micrometre.
- The live region announced "All 1 checks passed" — `findings` and `symbols` were both pluralised on the
  neighbouring lines and `checks` was not. Small, but it is read aloud to the users least able to ignore it,
  on a tool that will not paraphrase a single character of a regulated statement.

Phase 3, second review. Fifteen findings from a full multi-agent pass, including a regression the first round
of fixes had introduced — which is the argument for reviewing each stage rather than a whole phase at once.

- **The overprint fix from the first round had manufactured a second false pass.** Suppressing the whole
  symbol when artwork crossed it also suppressed real, measured violations: a brand block anchored bottom-left
  produced a quiet zone of 0.00 mm against a required 2.97 mm with every verdict reading "pass". The rule now
  withholds only the **pass**, never the finding. Two mistakes compounded: the overprint band was the symbol's
  full drawn height, so artwork merely level with the printed digits — which touches no bar — tripped the
  suppression. `PlacedSymbol.guardBarHeightMm` now gives the bar ink its own extent.
- **Nothing measured vertical containment.** `measureClearSpace` was only ever told the label's *width*, so a
  symbol drawn off the top and bottom of its stock reported six passes and no findings. The changelog's
  justification for not shipping a clipped-by-trim rule — "clipped bars measure as negative clear space" — was
  true horizontally and silently false the other way. `ResolvedSymbol.verticalOverflowMm` records it, and the
  quiet-zone rule declines to certify a symbol that is not entirely on the label.
- **A quiet zone exactly at the minimum was reported as a violation.** The comparison had no tolerance, unlike
  the bar-height rule beside it, so on stock exactly one symbol footprint wide the two sides reached 2.97 mm
  by different arithmetic and one landed a fraction under: *"The right quiet zone measures 2.97 mm; UPC-A
  requires 2.97 mm"* — a violation contradicting its own message under a real GS1 citation. The tolerance is
  now declared once and shared.
- **`artwork.fontFamily` was an arbitrary local file read.** It reached PDFKit's `document.font()`, which
  resolves an unregistered name as a filesystem path — `'Arial'` returned a 500, and a real path was opened by
  the server process. The API now accepts only the faces the exporter embeds, and the renderer passes
  everything through that allowlist before it reaches PDFKit.
- **The export handed out blank PDFs.** A GTIN with a bad check digit — newly reachable, since the check digit
  is supplied rather than computed — returned 200 and 1,145 bytes of empty page, with the reason recorded only
  in a field no HTTP client reads. It is now a 422 carrying the omission, and the editor does not offer the
  button.
- **A Digital Link with no valid resolver passed.** `buildDigitalLinkUri` never inspects the domain, so "it did
  not throw" was being read as conformance: an empty string, `not a url` and `javascript:alert(1)` each came
  back as a green pass under a GS1 citation. It also emitted a `pass` and an advisory for the *same* URI when
  the convenience alphas were used, so the rail counted a check as cleared that the rule had just faulted.
- **Blank and negative numbers corrupted the layout instead of being refused.** A cleared margin field arrived
  as `''` and string-concatenated through every coordinate — `symbol.xMm` became `"11.3552.97"`, the rail
  printed "the left quiet zone measures NaN mm" under a real citation, and the renderer threw on a coordinate
  that was not a number. A negative bar height inverted the band used to detect encroachment, turning a real
  violation into two passes. The engine now validates every number it is given.
- **The quiet-zone hatch was invisible.** `currentColor` inside a `<pattern>` inherits from the pattern's own
  ancestors — `<defs>` — never from the element referencing it, so the overlay resolved to the body text
  colour and rendered at roughly 1.1:1 on paper. Ticking "Quiet zones" appeared to do nothing. The pattern id
  is also unique per instance now, rather than colliding as soon as two canvases share a page.
- The canvas caption hand-rolled `.toFixed()` and reproduced the exact `14.33 / 14.32` asymmetry
  `collapseFloatNoise` had just been written to kill — while the rail three inches away, formatting through
  the shared helper, printed 14.33 for both. Both now use the same helper.
- Smaller: a finding with no geometry is no longer a button, since clicking it *cleared* the canvas highlight
  instead of setting one; findings use phrasing content, as `<p>` and `<dl>` are not permitted inside a
  `<button>` and ARIA flattened them into one unreadable name; only the first form section owning an element
  scrolls, so a shared selection no longer races two `scrollIntoView` calls; and an API test asserting
  `expect([200, 422]).toContain(status)` — which no behaviour could fail — now asserts one status.
- `scripts/verify-build.sh` still posted the removed `gtinPayload`, so CI was red on this branch. It was the
  only surviving reference and it sat in a shell script, which a `--include='*.ts'` sweep never looked at.

**Reviewed and not changed.** `measureClearSpace` ignores artwork lying entirely outside the trim. That was
raised as a dropped obstruction; it is the correct answer, because ink outside the trim is never printed and so
obstructs nothing. Artwork straddling the edge still counts, via its right edge landing inside. Also left
alone: re-encoding the symbol on every magnification change. It is 92% of the keystroke pipeline and the
pipeline is 0.4 ms, so caching it would add state to a pure module to buy nothing measurable.


Phase 3 review. Four defects, two of them false passes — the failure class this project exists to prevent.

- **A label with artwork printed through the barcode reported six passes and no findings.** `measureClearSpace`
  only considered elements extending past the left or right edge of the bar pattern, so a block sitting
  entirely inside it was neither and got skipped; both quiet zones measured clean. Reachable from the editor in
  two clicks. `ResolvedSymbol.overprintedBy` now records it, and the quiet-zone rule **declines to certify**
  such a symbol rather than passing it — a pass would be true in the narrow sense and gravely misleading in
  every other. No violation is raised either: no clause covering overprinting has been verified against a
  source document, and this project does not ship rules it cannot cite. The editor states the fact in words
  instead, under "Cannot be checked", and suppresses the all-clear banner while it stands.
- **The findings rail claimed "Every check passed" when no check had run.** The guard tested only that nothing
  had failed. With a half-typed GTIN there is no resolvable layout, so there are no findings at all — and the
  rail rendered a green tick beside a live region correctly announcing that no checks had run. It now requires
  a check to have actually passed, and says so plainly when none has.
- **The landing page drew hatched quiet-zone bands over the label with no way to remove them.** The overlay
  defaulted on regardless of whether the toggles were offered, so the one page whose entire point is "this is a
  real label, not a picture of one" covered it in apparatus. The default is now seeded from whether the
  controls are shown.
- **The Digital Link rule blamed the URI for a fault in the GTIN.** `buildDigitalLinkUri` validates the check
  digit and throws, so a transposed digit produced two findings for one cause — the second of them
  misattributed to a Digital Link that was perfectly well formed. It now declines when the key it builds from
  is unsound, and leaves that defect to the rule that owns it.
- The API export route no longer casts past its own type checker. `z.enum(ANCHORS)` widened to `string`, which
  forced an `as never` on the engine call — and that cast switched off the only check that the request schema
  and `UpcALabelData` still describe the same thing. `Anchor` is now derived from `ANCHORS` so the enum stays
  typed, and the nested Zod optionals are reconciled with `exactOptionalPropertyTypes` by construction rather
  than by assertion.

Findings from the stage 3 review.

- **The production build's PDF export was completely broken.** `renderPdf.ts` resolved the font directory four
  levels up, which is correct from `src/labels/` and wrong from the tsup bundle at `dist/server.js` — where it
  pointed outside the repository altogether. `node dist/server.js` answered the first export request with a 500
  and `ENOENT`. All 283 tests passed throughout, because every one of them runs from source. Two changes
  close it: the resolver now checks explicit candidates and fails with the paths it tried, and tsup copies the
  fonts beside the bundle so a `dist`-only container has them.
- CI now builds the server and exercises the export against the artifact (`npm run verify:build`). Unit tests
  could not have caught the above and still cannot; only running what ships can.
- `toSVG` interpolated `fill` and `stroke` without escaping, unlike every other value. Unreachable today since
  fills are literals — but the browser renders that string through `v-html`, and the suppression there
  justified itself by claiming the renderer escapes everything it interpolates. The claim is now true, and
  tested: the fix originally shipped without one, which made the invariant true and unverified rather than
  false. The tests were confirmed to fail with the escaping removed.
- The `vue/no-v-html` suppression was a `disable-next-line` above the opening tag, while the rule reports at
  the `v-html` attribute two lines down — so it suppressed nothing and the warning stood. Replaced with a
  block disable, which is also stable under Prettier's reformatting.

Findings from the stage 1 + 2 review, each reproduced before being fixed.

- **Bar height did not scale with magnification, so a 2x symbol was drawn half as tall as the specification
  requires.** GenSpec figure 5.12.3.1-1 tabulates a minimum symbol height against each X-dimension — for
  UPC-A, 18.28 mm at X = 0.264, 22.85 at 0.330 and 45.70 at 0.660, which are exactly 22.85 multiplied by the
  magnification. The engine took the nominal 22.85 mm regardless. Nothing about the result looks wrong: the
  bars are the right width, the quiet zones are right, the symbol merely reads as slightly squat. It is
  non-conformant at point of sale, and the print-test sheet's "2.0x" block was printing a symbol that was not
  a 2x symbol. The table had been extracted during stage 1 and only its middle column used.
- The guard extension scaled while the bar height did not, so the guard-to-data ratio drifted with
  magnification too. Both now derive from `nominalBarHeightMm`, and a test pins the ratio across 0.8x, 1x
  and 2x.
- The same unscaled height was computed a second time in the layout engine, so the stock-fit check accepted
  stock that could not carry a conformant symbol. Both sites now share one helper rather than each doing the
  arithmetic.
- A non-numeric GTIN reached `normaliseToGtin14` and raised `Gs1FormatError` instead of `DigitalLinkError`.
  `'ABCDEFGH'` is a valid GTIN *length*, so it passed the length guard added in the phase 1 review — and a
  caller catching this module's documented error type would have missed it.
- `layOutHri` returned early when a declared digit group had no matching data area, skipping the cursor
  advance and silently mis-slicing every later group and the trailing digit. Unreachable today, but a silent
  wrong-digits path is precisely what this engine may never produce; it throws now.
- The human-readable type size scaled only in the print-test sheet, not in the engine the API export and the
  browser preview both use. The previous entry claimed this was fixed; it was fixed in one of the two places.
  Scaling now lives in the template as `upcAHriFor`, and both consumers call it.
- The export route restated the payload length, the magnification bounds and the default stock rather than
  importing them from `label-core`. Each side was tested against its own copy, so the two could drift apart
  without a single test failing.

Findings from the stage 1 review, all reproduced before being fixed.

- **The human-readable digits printed 1.3 mm into the guard bars.** The baseline sat a fixed gap below the
  bars, but glyphs rise *above* their baseline rather than hanging below it — so the digits overlapped the bar
  pattern, which is a scanning failure. The style now reserves a vertical *band* and puts the baseline at its
  lower edge, so glyphs grow upward into space set aside for them. The band must be at least the font's
  ascent, which is the caller's to know because the caller chose the font. The old test asserted only the
  baseline position, so it passed while the output was wrong.
- **EAN-13 inherited UPC-A's digit grouping.** It rendered `5 | 90123 | 412345 | 7`, splitting eleven digits
  by a half that truncated to five and pushing the check digit into the 7X right quiet zone — the one place a
  digit must never go. An EAN-13 prints `5 901234 123457`: one digit left, six under each half, nothing to
  the right. The grouping is now part of each symbology's structure rather than hardcoded, and a mismatch
  between grouping and digit count throws instead of silently dropping a digit.
- **The label was not vertically centred** — 6.075 mm above the artwork and 8.825 mm below. The engine added
  the HRI font size as though text hung below the baseline, while the symbol's own footprint excluded the
  digits it had just emitted. The footprint now includes the band, and the same error also refused stock that
  was in fact large enough.
- **`npm run typecheck` was failing and reported green.** `bwip-js` does not resolve under
  `moduleResolution: bundler` — its `exports["."]` has no `default` condition — and `import.meta.glob` is
  untyped under the deliberate `"types": []`. Both are fixed: tests import `bwip-js/generic`, the
  platform-neutral build, which also means they exercise what `label-core` actually ships rather than the
  node build Vite was silently selecting; and the barrel guard now uses explicit imports. The failure was
  missed because the verification piped `npm run typecheck` to `tail`, and npm continues to the next
  workspace after one fails, so a clean-looking ending hid three errors.
- `exports` omitted `./layout`, `./render` and `./templates` — the same omission as `./symbology` in phase 1.
  A test now pins the manifest, which the barrel guard could not do: that one checks *within* a module, this
  one checks the manifest that makes a module reachable at all.
- The bar collector treated any `line` callback as a vertical bar. ITF-14 draws horizontal bearer bars
  through the same callback, and counting one would corrupt the module span the entire millimetre calibration
  is measured against.
- `UPC_A_HRI` documented that its type size was "deliberately not defaulted" and then defaulted it, with no
  way for a caller to override. Renamed `UPC_A_HRI_DEFAULT`, still defaulted because a label needs digits,
  but now overridable and honest that the size is legible rather than regulated.
- `GUARD_BAR_EXTENSION_MODULES` shipped without a citation — the only constant in that file without one. It
  comes from the bwip-js reference rendering, which measures an implementation rather than reading a
  specification. Recorded as unverified, and no rule may judge against it until a source is confirmed.
- `TextPrimitive.fontSizeMm` was documented as cap-to-baseline but emitted as SVG `font-size`, which is the
  em. Roughly a third apart, and 21 CFR 101.7(i) sets the net-quantity minimum by the height of a lowercase
  "o" — so a rule comparing the two directly would have passed type well under the legal minimum.
- `"No verified metrics for EAN-8"` sent you to the wrong table when the metrics existed and the structure
  entry did not. The two are now reported separately.
- The symbol was encoded twice per layout, once to measure and once to place. Every figure needed for the
  footprint is already tabulated, so the measuring pass cost an encode and told us nothing.
- Duplicate `### Added` and `### Fixed` headings under one `## [Unreleased]`, created by an earlier insert.

- `isNetQuantityZoneRequired` and `NET_QUANTITY_ZONE_EXEMPT_MAX_SQ_INCHES` were added during the phase 1
  review but never re-exported from `geometry/index.ts`, so they were unreachable from
  `@packwright/label-core`. Their tests imported from `./pdp` directly, which is why nothing failed. The same
  class as the missing `./symbology` export, and now caught by a test rather than by a manual scan.
- `totalSymbolWidthMm`'s test passed `37.29` as the bar-pattern width. That figure is GenSpec's 113-module
  total *including* both quiet zones, so the test added quiet zones a second time and asserted a symbol
  43.23 mm wide. It passed only because it was tautological. The bar pattern is 95 modules — 31.35 mm — and
  the layout engine was about to consume the wrong number.
- `docs/DESIGN.md` claimed bwip-js offers "both SVG and PDFKit output". It does not; there is no PDFKit
  export. What it ships is a pluggable `DrawingContext` and a reference PDFKit implementation in its examples,
  which suits this architecture better than the built-in would have.

Findings from the phase 1 review, each confirmed against a primary source rather than inferred.

- **AIs 410 and 414 were marked variable-length, corrupting every element string containing a GLN.** The
  predefined-length table is keyed on the AI's first two digits and the `41` prefix is in it, so a GLN takes no
  separator. `encodeElementString` was emitting `4109506000134352<GS>…`; a conformant decoder has already
  consumed exactly 13 digits by then and reads the FNC1 as the start of the next AI. Source: the `*` flag
  ("pre-defined length AI not requiring FNC1 separator") on both AIs in the GS1 Barcode Syntax Dictionary.
- **The quiet-zone fallback understated three of the four GS1 symbologies that relied on it.** EAN-13 requires
  11X on the left, ITF-14 and GS1-128 10X on both sides; all three were getting the general 7X floor. Because
  the fallback was *less* strict than the real requirement, it produced a confident pass on a label that will
  not scan — the exact failure the fallback was reasoned to prevent. All four are now recorded with citations
  (GenSpec 25.0 figure 5.2.3.4-1, §5.3.2.2, §5.4.6.3), and the floor is documented as a floor.
- **Digital Link URIs were built with convenience alphas by default, which are no longer part of the
  standard.** They were deprecated in Digital Link URI Syntax 1.2.0 and removed in 1.3.0 — `gtin` cannot be
  used in place of `01`. Numeric AIs are now the default; the alphas remain behind an opt-in flag, marked
  deprecated, for reading URIs generated before the removal.
- **A Digital Link would accept a GTIN of any length.** Left-padding with zeros cannot change a check digit,
  since the 3/1 weighting is anchored to the right and a leading zero contributes nothing at either weight — so
  a five-digit key widened into a well-formed GTIN-14 and the check-digit guard had nothing to catch.
  `{ai: '01', value: '12348'}` resolved to `/01/00000000012348`. Length is now checked against the key as
  printed, before widening, and non-GTIN primary keys are validated against their AI spec.
- **`parseHumanReadable` accepted anything before the first AI.** The pattern is unanchored and only trailing
  data was checked, so `junk(01)09506000134352` consumed to the end of the input and returned a clean
  single-element list. Each match must now begin where the previous one ended.
- **Alphanumeric AI values were never checked against a character set.** Only the numeric branch validated
  characters, so a lot number could carry a space, `#`, `$`, `@`, or — the dangerous case — a literal
  separator, which encoded without complaint and truncated the field at the decoder. GS1 character set 82 is
  now enforced, transcribed from GenSpec 25.0 figure 7.11-1.
- **Digital Link qualifiers and attributes bypassed validation entirely.** An empty lot produced a dangling
  `/10/` segment, `17=not-a-date` reached the query string, and a repeated AI produced `/10/A/10/B` — which
  names two lots at once and resolves by sort stability. All three are rejected; the same values were already
  rejected on the element-string path.
- **`PORT` and `NODE_ENV` still crashed on a declared-but-blank value.** The blank-as-absent preprocessing was
  applied to the two secrets but not to these, so `PORT=""` coerced to 0 and failed `.positive()` — the same
  ECS crash-loop, in the same file that documents it. `PORT` also gained an upper bound: `PORT=80800` used to
  pass validation and fail later inside `listen`, where the error no longer names the config that caused it.
- **`dotenv` was a declared dependency that nothing imported**, so a local `.env` was silently ignored and
  every optional secret read as absent. Now loaded in `server.ts` before anything reads `process.env`.
- `exports` omitted `./symbology`, making `@packwright/label-core/symbology` a hard resolution error while
  every sibling subpath resolved.
- The net-quantity placement helper cited nothing, and sat under a file header citing 21 CFR 101.1 next to a
  function citing 101.7(i). The rule is 21 CFR 101.7(**f**). Its exemption for panels of 5 square inches or
  less is now modelled as `isNetQuantityZoneRequired` — without it a rule reports a violation against a small
  package that is fully compliant.
- `pdpAreaSqMm` applied the 40 percent rule to every otherwise-shaped container, dropping 21 CFR 101.1(c)'s
  exception: where the container presents an obvious principal display panel — the regulation's example is the
  top of a circular package of cheese — the area is the entire top surface. Understating the panel understates
  every type-size minimum keyed off it.
- Severity was cited to ANSI Z535.1 in both `types/index.ts` and `CLAUDE.md`. Z535.1 is the safety *colour*
  standard; the signal words that make up the scale are defined in **Z535.4**. Both now name the right one.
- **No element string ever verified a check digit, so an invalid GTIN encoded into a symbol.** This was first
  logged as a narrow gap in GLN handling; it was not narrow. `validateAiValue` checked charset and length
  only, so `09506000134353` — fourteen numeric digits, wrong final digit — passed every rule and encoded
  cleanly. The resulting symbol prints, scans, and decodes to an identifier that does not exist, which is the
  precise failure the check digit exists to prevent. All five AIs the GS1 Barcode Syntax Dictionary marks
  `csum` (00, 01, 02, 410, 414) are now verified via the existing `isValidCheckDigit`, and a test pins the
  flagged set so a new AI cannot be added without one.
- `CLAUDE.md` still required Node ≥ 22 after the project retargeted to 24.
- Phase 1's "no UI exists yet" gate in `docs/DESIGN.md` was unsatisfiable as written — a workspace scaffold
  needs a bootable app to prove it boots. Reworded to what was actually meant: no *product* UI, with the one
  scaffold screen scoped to proving the wiring.
- Digital Link qualifier validation ran inside the `sort` comparator, which JavaScript never invokes for a
  zero- or one-element array — a single invalid qualifier passed through silently and was only rejected once a
  second one appeared. Validation now runs in its own pass.
- An environment variable that is **declared but blank** crashed startup. `.optional()` means absent, and `''`
  is present, so `ANTHROPIC_API_KEY=""` failed the non-empty check and took the process down. An ECS task
  definition with an empty value produces exactly this, so the container would have crash-looped on a config
  that looks correct in the console. Blank now reads as absent.
- Removed `baseUrl` from the web tsconfig — deprecated in TypeScript 6 and an error under `vue-tsc`.

### Notes

Phase 5 research, 2026-09-12 — recorded because two of these are decisions rather than findings, and a later
session would otherwise redo the search.

- **FDA's front-of-package "Nutrition Info box" is still proposed.** 90 FR 5426 (16 Jan 2025), comment period
  extended by 90 FR 19664 (9 May 2025), no final rule twenty months on. `DESIGN.md` said to build it behind a
  forward-looking flag; it is now deferred outright instead. A proposed rule changes before it is finalised,
  so a UI built against this one is work that will need redoing, and the deferral reverses the day it lands.
- **Corrected 2026-09-12, same day:** the entry below concluded the bar weights were stated nowhere. They are
  stated, in FDA's own illustrations — [Examples of Different Label
  Formats](https://www.fda.gov/media/99151/download): "All labels enclosed by ½ point box rule within 3 point
  of text measure", "7 pt rule", "3 pt rule", "¼ pt rule centered between nutrients (2 pt leading above and
  below)". That PDF was fetched while reaching the original conclusion and came back as unreadable binary, and
  **"I could not read it" was written down as "it does not say it"**. The figures are transcribed into
  `fda/nutritionPanel.ts` with the quotation beside each. Nothing else changes: the document is guidance, so
  the renderer follows it and no rule judges a bar weight.
- **The Nutrition Facts bar weights are not stated numerically in any *binding* source**, and four were
  checked:
  21 CFR 101.9 defers to the graphic fifteen times; Appendix B to Part 101 — the "graphic specifications" 101.9
  points at — is two images and 55 words of boilerplate; the 292,000-word preamble to the 2016 final rule
  (81 FR 33742) mentions "hairline" once and defines it as "a thin line"; and the 2018 technical amendment
  (83 FR 65493) gives type sizes only. 101.9 also says FDA "strongly recommends" Appendix B, which is a
  recommendation and not a requirement. So the renderer will follow the recommended geometry as a documented
  house default, the way `GHS_TYPE_DEFAULT` and `UPC_A_HRI_DEFAULT` already are, and no rule will judge a bar
  weight. The type *scale* is a different matter and is binding — 101.9 states it in points.
- **21 U.S.C. 343(w) carries a type-size requirement**, which was not expected: a "Contains" statement must be
  "in a type size no smaller than the type size used in the list of ingredients". Measurable with the glyph
  metrics stage 1 added. 343(w)(2) also requires the specific type of tree nut or species of fish or
  Crustacean shellfish, not the category.
- Out of scope but current law, so worth not rediscovering: the "healthy" nutrient content claim definition
  was finalised at 89 FR 106064 (27 Dec 2024).

- Requires npm ≥ 11. npm 10.9.2 fails to resolve this dependency graph, crashing in arborist with
  `Cannot read properties of null (reading 'edgesOut')` while walking Vitest 4's peer set.
- The phase 1 review resolved most of the outstanding `TODO(verify)` markers against General Specifications
  25.0. Confirmed correct as written and now cited in place: the EAN/UPC nominal X-dimension (§5.2.3.1,
  0.330 mm), the 0.8–2.0 magnification bounds (figure 5.12.3.1-1, X from 0.264 to 0.660 mm), the UPC-A and
  UPC-E quiet zones, the GTIN qualifier sequence `22,10,21`, the Pharmacode range 3–131070, and all three
  check-digit vectors — each recomputed by hand from §7.9.1 rather than by running the implementation.
- Quiet zones for CODE128, CODE39, MSI and PHARMACODE remain unencoded. They are not GS1-governed, their
  requirements come from their own ISO/IEC symbology specifications, and none has been confirmed against a
  source document — so they fall back to the general floor and report `hasVerifiedQuietZone === false`. Any
  rule that reports a pass/fail must gate on that flag rather than consuming the floor blind.
- Every finding from the phase 1 review is now closed, including check-digit verification, which was
  initially deferred as a design call and turned out to be the most serious item of the lot.
