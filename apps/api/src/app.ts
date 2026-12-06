import compression from 'compression'
import express, { type Express, type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { join } from 'node:path'
import {
  createAuditRouter,
  type AuditLimits,
  type AuditSpend,
  type AuditVisitors,
} from './audit/routes'
import type { VerifyTurnstile } from './audit/turnstile'
import { loadClientPages, matchesClientPage } from './clientPages'
import { createLabelDocumentRouter, type LabelWriteLimits } from './labels/labelDocumentRoutes'
import { createLabelRouter, type ExportLimit } from './labels/routes'
import { createMcpRouter, type McpRouterOptions } from './mcp/routes'
import type { ExtractLabel } from './audit/extract'
import type { DatabaseStatus } from './db'

export interface AppOptions {
  /** Suppresses request logging under test, where it is only noise. */
  enableLogging?: boolean
  /**
   * The built client to serve, or nothing to serve JSON alone.
   *
   * Passed in rather than resolved here, so that `createApp()` builds the same
   * application every time it is called. Resolving `apps/web/dist` internally
   * would make every route test depend on whether someone had run a web build —
   * `GET /nope` would 404 as JSON on a clean checkout and return the client's
   * `index.html` after a build, which is a suite that passes or fails on the
   * state of a gitignored directory. `server.ts` decides; tests state it.
   */
  webRoot?: string | undefined
  /**
   * How the database is doing, asked rather than looked up.
   *
   * Injected for the same reason `webRoot` is: `createApp` builds the same
   * application every time it is called, and importing mongoose here would make
   * every route test that asks about a PDF depend on a live connection. Absent
   * means "this app was built without a database", which is what those tests
   * are.
   */
  databaseStatus?: (() => DatabaseStatus) | undefined
  /**
   * How a label photograph is read, or nothing to serve the rest without it.
   *
   * Injected for the reason its two neighbours are, and for one more of its
   * own: constructing an Anthropic client here would make `createApp` need an
   * API key, and every route test in this workspace would then depend on a
   * secret to build an application that never calls out. Absent means the audit
   * endpoint answers 503 and nothing else changes — which is the behaviour
   * `ANTHROPIC_API_KEY` staying optional in `env.ts` is there to allow.
   */
  extract?: ExtractLabel | undefined
  /**
   * The shared secret the audit route requires, or nothing to require none: the
   * owner's path, exclusive with `auditTurnstile`.
   *
   * Injected for the reason `extract` is: reading it here would make every
   * route test in this workspace depend on the environment to build an
   * application that checks nothing.
   */
  auditApiKey?: string | undefined
  /**
   * The public path's bot check and the site key the status hands the browser, or
   * nothing. `server.ts` passes Cloudflare's `siteverify` when `AUDIT_PUBLIC` is true;
   * a route test passes a fake.
   */
  auditTurnstile?: { siteKey: string; verify: VerifyTurnstile } | undefined
  /**
   * The audit route's quotas, or `false` to enforce none.
   *
   * Stated rather than defaulted from `NODE_ENV`, because this factory builds
   * the same application every time it is called and an application that
   * quietly drops its own spending limits under one environment variable is not
   * the same application. `server.ts` passes the defaults; a test that is not
   * about the quotas passes `false`. Required with `auditTurnstile`, whose
   * visitors are counted against them: the audit router refuses to be built
   * with a Turnstile check and no limits.
   */
  auditLimits?: AuditLimits | false | undefined
  /**
   * Where the public path counts each visitor's reads, and the key their network is
   * hashed under. Required with `auditTurnstile`; `server.ts` passes the database's
   * (`audit/visitorAllowance.ts`) in public mode only, and key mode gets none (decision 1).
   */
  auditVisitors?: AuditVisitors | undefined
  /**
   * The spend ledger every live read reserves against. Required with `extract`: the
   * audit router refuses to be built with an extractor and no ledger.
   *
   * Injected for the reason `extract` is. `server.ts` passes the database's whenever it has an
   * extractor; a route test passes a ledger in memory, a roomy one when it is not about money.
   */
  auditSpend?: AuditSpend | undefined
  /**
   * What one client may export in an hour, or `false` for no limit.
   *
   * Stated rather than defaulted for the reason `auditLimits` is: this factory
   * builds the same application every time it is called, and a test that renders
   * a dozen PDFs is not making a statement about production quotas.
   */
  exportLimit?: ExportLimit | false | undefined
  /**
   * What one client may write to saved labels in an hour, or `false` for no
   * limit. Stated rather than defaulted for the reason `exportLimit` is.
   */
  labelWriteLimits?: LabelWriteLimits | false | undefined
  /**
   * How many proxies sit in front of this server. See `TRUST_PROXY_HOPS`.
   *
   * Nothing means none, which is the safe reading: the per-client quota then
   * keys on the socket address, and behind an unconfigured proxy that is one
   * shared bucket rather than a forgeable one.
   */
  trustProxyHops?: number | undefined
  /**
   * `/mcp` and how it is guarded, or nothing to leave it unmounted.
   *
   * Absent means off, for the reason `extract` is injected: `createApp` builds
   * the same application every time it is called, and a test about PDFs has no
   * business serving a protocol endpoint. `server.ts` mounts it unless
   * `MCP_ENABLED` says otherwise.
   */
  mcp?: McpRouterOptions | undefined
}

/**
 * Paths the client must never be allowed to answer for.
 *
 * The history fallback below turns an unknown path into the client's entry
 * point, which is right for `/rules` and wrong for `/api/labels/nope`: an API
 * caller that mistypes a route needs its JSON 404, not a page of HTML with a 200
 * on it. `/api/` is the entry that does that work — `/api/labels` is a mounted
 * router, but nothing else under `/api/` is, so without this those paths reach
 * the fallback and come back as a page.
 *
 * `/mcp` is listed for when it is switched off: a client probing it then needs
 * the JSON 404, not the editor's page with a 200 on it.
 *
 * `/health` is listed and is **currently unreachable** for `/health` and
 * `/health/live`, because both are registered as routes above and answered before
 * the fallback is consulted. It is here against a reordering rather than against
 * a request: `/health/live` is the load balancer's liveness probe, and a target
 * group reading `index.html` as healthy would hold a broken task in service.
 *
 * Matched by path segment rather than by string prefix, which this got wrong in
 * both directions at once. `startsWith('/api/')` missed bare `/api` — no
 * trailing slash, no match — so the one path most likely to be typed by hand
 * came back as the client with a 200 on it. And `startsWith('/health')` would
 * have swallowed any future client route beginning with those letters, 404ing
 * `/health-report` instead of serving the page.
 */
const RESERVED_FOR_THE_SERVER = ['/api', '/health', '/mcp']

const isReservedForTheServer = (path: string): boolean =>
  RESERVED_FOR_THE_SERVER.some((base) => path === base || path.startsWith(`${base}/`))

/**
 * The client errors a library can hand this server, in this server's own words.
 *
 * A map rather than a status range, because a range needs a sentence for every
 * status in it and there is only one honest sentence per status. An earlier
 * version answered any 4xx and worded all of them "Bad request", so a
 * body-parser 415 — an unsupported `Content-Encoding`, which is a real thing a
 * client can send — came back with a status about the encoding and a sentence
 * about the body. Anything not listed here is an error this server has not
 * accounted for and stays a 500 with its detail in the log.
 *
 * These are the three `body-parser` raises: `entity.parse.failed`,
 * `entity.too.large` and `encoding.unsupported`.
 */
const CLIENT_ERRORS: Readonly<Record<number, string>> = {
  400: 'Bad request',
  413: 'The request body is too large',
  415: 'The request encoding is not supported',
}

/** What a label document may weigh as JSON. See the note where these are mounted. */
const BODY_LIMIT = '256kb'

const PERMISSIONS_POLICY_HEADER = 'Permissions-Policy'
/**
 * A structured-field dictionary, in which `()` is an empty allowlist (nobody) and `(self)` this
 * origin alone (W3C Permissions Policy, Working Draft of 26 October 2026, §§ 2, 5.2 and 6.1, read
 * from w3.org on 2026-12-05).
 */
export const PERMISSIONS_POLICY = 'camera=(self), microphone=(), geolocation=()'

/**
 * A client-error status an upstream library has already worked out, or nothing.
 *
 * Express and body-parser both set `status`; some libraries set `statusCode`
 * instead. Read as `unknown` and checked rather than cast, because this runs on
 * the error path and a wrong assumption here turns one failure into two.
 */
function statusOf(error: Error): number | undefined {
  const carried = error as { status?: unknown; statusCode?: unknown }
  const status = typeof carried.status === 'number' ? carried.status : carried.statusCode
  if (typeof status !== 'number') return undefined
  return Object.hasOwn(CLIENT_ERRORS, status) ? status : undefined
}

/**
 * Builds the Express application without starting a listener.
 *
 * Split from `server.ts` on purpose: Supertest can exercise the app directly,
 * so route tests need neither a port nor a running process.
 */
export function createApp(options: AppOptions = {}): Express {
  const {
    enableLogging = true,
    webRoot,
    databaseStatus,
    extract,
    auditApiKey,
    auditTurnstile,
    auditLimits,
    auditVisitors,
    auditSpend,
    exportLimit,
    labelWriteLimits,
    trustProxyHops,
    mcp,
  } = options
  const app = express()

  /**
   * Who to believe about a client's address, and why the default is nobody.
   *
   * Express trusts no proxy unless told to, so `request.ip` is the socket's
   * peer — the load balancer, in a deployment that has one. The audit route's
   * per-client quota then treats the world as one caller, which is blunt but
   * refuses rather than admits. Setting `trust proxy` to `true` instead would
   * make Express believe whatever `X-Forwarded-For` says, and a caller who can
   * write that header can mint a fresh quota for every request. A hop count is
   * the only form of this setting that is safe to hold: it reads exactly that
   * many addresses from the right, which are the ones a proxy it is behind
   * appended.
   */
  if (trustProxyHops !== undefined) app.set('trust proxy', trustProxyHops)

  /**
   * helmet's defaults, with one directive widened and the reason recorded.
   *
   * `script-src 'self'` forbids `WebAssembly.instantiate`, and the barcode
   * scanner is zxing compiled to WebAssembly — the engine most people who ever
   * scan with this will run, since `BarcodeDetector` is Chromium-only and every
   * browser on iOS is WebKit. Without this the camera opens, the module fails to
   * instantiate, and nothing reads.
   *
   * **`'wasm-unsafe-eval'` and not `'unsafe-eval'`.** They look interchangeable
   * and are not: the second re-enables `eval` and `new Function` for the entire
   * application, which is the grant this policy exists to withhold. The first
   * permits WebAssembly compilation and nothing else.
   *
   * **The second widening: Cloudflare's bot check.** The public photo audit puts a
   * Turnstile widget in front of every read. Its script loads from
   * `https://challenges.cloudflare.com` (`script-src`) and it draws its challenge
   * in an iframe from the same origin (`frame-src`, which the defaults do not set,
   * so it would otherwise fall back to `default-src 'self'` and refuse it). Each
   * grant names that one origin and no wildcard, and neither `'unsafe-inline'` nor
   * `'unsafe-eval'` is added; a test pins both.
   *
   * Everything else is left alone deliberately. The client was confirmed to run
   * clean under the untouched defaults when it was first served from this server,
   * so each directive still carries its weight and any further widening should
   * have to argue for itself the way this one did.
   */
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': ["'self'", "'wasm-unsafe-eval'", 'https://challenges.cloudflare.com'],
          'frame-src': ["'self'", 'https://challenges.cloudflare.com'],
        },
      },
    }),
  )

  /**
   * Which powerful browser features this origin may use: the camera, for itself only, and no
   * microphone or location for anyone.
   *
   * The scan-back and the photo audit open the camera with `getUserMedia`, video only
   * (`apps/web/src/scanner/useBarcodeScanner.ts`, `apps/web/src/audit/useLabelPhoto.ts`). Helmet
   * sets no `Permissions-Policy`, so without this any frame the page embeds (the Turnstile widget
   * is one) could ask for the camera too, and the page itself for the microphone. Added by the
   * portfolio review of 2026-12-05.
   */
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader(PERMISSIONS_POLICY_HEADER, PERMISSIONS_POLICY)
    next()
  })

  /**
   * There is deliberately no CORS middleware here, and re-adding one would be a
   * regression rather than a convenience.
   *
   * Nothing in this application makes a cross-origin request. In development
   * Vite proxies `/api` and `/health` to this server, so the browser sees one
   * origin; in production this server *is* the origin, because it serves the
   * client itself. `cors()` was mounted at its defaults, which answers every
   * request with `Access-Control-Allow-Origin: *` — an invitation to any page on
   * the internet to call this API from a visitor's browser, issued to solve a
   * problem neither mode has.
   *
   * It cost little while the API was stateless: a wildcard on an endpoint that
   * takes JSON and returns a PDF is an open service rather than an exposure. It
   * stops being cheap at the two things next on the roadmap — saved labels, which
   * put user data behind these routes, and the vision endpoint, which spends
   * money per call behind a key. Closing it now is one line; closing it after
   * either of those is a migration.
   *
   * If some future client genuinely does live on another origin, the answer is an
   * explicit allowlist of that origin, never the default.
   */

  /**
   * Compressed on the way out, except where it would be work for nothing.
   *
   * The client is served from this process, and its largest asset is about
   * 934 KB of barcode encoder that gzip takes to roughly a quarter of that. The
   * default `filter` already skips anything already-compressed by content type,
   * and a PDF is deflated internally by PDFKit before it ever reaches here — so
   * the exports, which are the biggest responses this API produces, are excluded
   * rather than spending CPU to grow by a percent.
   *
   * Mounted before every route, because a response passes back out through the
   * middleware it came in past. After `helmet`, which only sets headers.
   */
  app.use(
    compression({
      filter: (request, response) => {
        const type = response.getHeader('Content-Type')
        if (typeof type === 'string' && type.includes('application/pdf')) return false
        return compression.filter(request, response)
      },
    }),
  )

  // Before the body parsers, so a request one of them refuses is logged too.
  if (enableLogging) app.use(morgan('combined'))

  /**
   * The audit route, ahead of the body parser every other route shares.
   *
   * It reads its own body, up to six megabytes because it carries a photograph,
   * and only after its limiter and its key or its bot check have let the request
   * through (`audit/routes.ts`). It used to be parsed here, at the top, so a request the
   * guards were about to refuse had been read in full first
   * (`docs/security-review-2026-10-18.md`, finding 2). Mounted first so the
   * parser below never sees one of its requests: Express hands the request to
   * this router by its own matching, and the router answers every request it
   * has a route for, or passes its parser's refusal to the error handler below.
   * A photograph past 256 KB reaching it is tested (`audit/routes.test.ts`).
   */
  app.use(
    '/api/audit',
    createAuditRouter({
      extract,
      apiKey: auditApiKey,
      turnstile: auditTurnstile,
      limits: auditLimits,
      visitors: auditVisitors,
      spend: auditSpend,
    }),
  )

  /**
   * A twenty-fourth of the audit route's six megabytes, for everything else.
   *
   * The generous figure used to be global (ten megabytes then), which meant every
   * route on this server would buffer and parse that much before anything looked at it, including
   * the ones that take a label document, which is a few kilobytes of JSON. A label
   * document that genuinely needs more than 256 KB of JSON does not exist (the
   * largest field is an ingredient list, bounded in `INPUT_BOUNDS`), and a request
   * that claims to is one worth refusing before it is read.
   */
  app.use(express.json({ limit: BODY_LIMIT }))

  /**
   * Liveness: the process is up and answering. The load balancer's target group
   * and the container's `HEALTHCHECK` read this, and it asks nothing of the
   * database on purpose. A Mongo outage is not something replacing the task would
   * fix, and a probe that failed on one would have the platform kill and restart
   * every task at once, in a loop, for as long as the outage lasted.
   */
  app.get('/health/live', (_req: Request, res: Response) => {
    res.json({ status: 'ok' })
  })

  /**
   * Readiness, for smoke tests and for people: whether this task can serve a save,
   * which is the database too. `verify:build`, `verify:image` and the browser
   * suite wait on it. The load balancer and the container check use
   * `/health/live`, above, for the reason given there.
   */
  app.get('/health', (_req: Request, res: Response) => {
    const database = databaseStatus?.()
    // A probe that answers 200 without a database holds a broken task in
    // service, which is the one thing this endpoint exists to prevent. With
    // MONGODB_URI required a booted server has a connection; one lost afterwards
    // is the state worth reporting.
    const healthy = database === undefined || database === 'connected'
    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      ...(database === undefined ? {} : { database }),
      uptimeSeconds: Math.round(process.uptime()),
      environment: process.env.NODE_ENV ?? 'development',
      timestamp: new Date().toISOString(),
    })
  })

  // The saved-label routes first: their paths are the shorter ones, and nothing
  // about either mount shadows the other.
  app.use('/api/labels', createLabelDocumentRouter({ limits: labelWriteLimits }))
  app.use('/api/labels', createLabelRouter({ limit: exportLimit }))
  if (mcp !== undefined) app.use('/mcp', createMcpRouter(mcp))

  /**
   * The built client, served from the same origin as the API it calls.
   *
   * Mounted *after* the routes above and *before* the 404 below, which is the
   * only position that works: ahead of the routes it would shadow them, behind
   * the 404 it would never be reached.
   */
  if (webRoot !== undefined) {
    // Read once, at construction: a build without its page list refuses to start
    // rather than answer every address one way or the other. See `clientPages.ts`.
    const pages = loadClientPages(webRoot)

    // Vite fingerprints everything under `assets/`, so the filename changes
    // whenever the bytes do and the old name is never requested again. That is
    // what makes a year-long immutable cache safe, and serving them at the
    // default `max-age=0` instead spends a revalidation round trip per asset on
    // every load to be told nothing changed — which throws away the only thing
    // content hashing is for.
    app.use(
      '/assets',
      express.static(join(webRoot, 'assets'), { index: false, immutable: true, maxAge: '1y' }),
    )

    // `index: false` because the fallback below serves the entry point. Left on,
    // `express.static` answers `/` itself and the two would disagree about which
    // one owns the route. The entry point is deliberately *not* cached long: it
    // is the file that names the current hashed bundles, so a stale copy pins a
    // browser to a deployment that no longer exists.
    app.use(express.static(webRoot, { index: false }))

    app.use((request: Request, response: Response, next: NextFunction) => {
      // `createWebHistory` means a deep link is a real navigation: the browser
      // asks this server for `/rules`, not for `/#/rules`, so without a fallback
      // every route but `/` 404s on refresh.
      if (request.method !== 'GET' && request.method !== 'HEAD') return next()
      if (isReservedForTheServer(request.path)) return next()

      // A path whose last segment has a dot is asking for a file, and
      // `express.static` has already declined it — so the file is missing.
      // Answering that with `index.html` and a 200 turns a broken asset
      // reference into a page that half-loads and reports nothing, which is the
      // hardest kind of deploy fault to see. Let it fall through to the 404.
      const lastSegment = request.path.slice(request.path.lastIndexOf('/') + 1)
      if (lastSegment.includes('.')) return next()

      // A page answers 200. Any other address gets the client too — so the browser
      // shows its own "page not found", inside the shell — but with a 404, so
      // whatever reads the status rather than the page is told the truth.
      response
        .status(matchesClientPage(request.path, pages) ? 200 : 404)
        .sendFile(join(webRoot, 'index.html'))
    })
  }

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' })
  })

  app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
    // A body-parser failure is the client's, and it already knows its own
    // status. Flattening it to 500 told a caller the server had broken when
    // what had happened was that they sent 11 MB — verified by posting exactly
    // that and getting `Internal server error` back, with
    // `type: 'entity.too.large'` underneath it. No route had posted anything
    // large enough to reach this before; `/api/audit` will, from every phone.
    //
    // Only 4xx is honoured. A library reporting a 5xx of its own is still an
    // error this server has not accounted for, and the message stays in the log
    // where it cannot leak.
    //
    // Not logged, either. `morgan` already records the request, and a stack
    // trace for every oversized upload turns the one signal this log carries —
    // that something here is broken — into noise.
    const status = statusOf(error)
    if (status !== undefined) {
      res.status(status).json({ error: CLIENT_ERRORS[status] })
      return
    }

    // Never leak an internal message to the client; the detail goes to the logs,
    // which in production means CloudWatch.
    console.error(error)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
