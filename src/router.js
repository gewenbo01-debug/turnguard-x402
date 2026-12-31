import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  TURNGUARD_GUIDES,
} from "./config.js";
import { buildLlmsTxt, buildMcpManifest, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { MCP_TOOLS, handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  SAMPLE_INCOMPLETE_GITIGNORE,
  SAMPLE_TURN_DIFF_BYPASS,
  auditWorkspaceDiff,
  calculateTurnTco,
  generateFixtures,
  generateMitigationPlan,
  getSampleAudit,
} from "./turnEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 768) throw new Error("Payload too large");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function buildSitemapXml() {
  const urls = [
    `${CANONICAL_URL}/`,
    `${CANONICAL_URL}/report`,
    ...TURNGUARD_GUIDES.map((g) => `${CANONICAL_URL}/guides/${g.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq><priority>${u === `${CANONICAL_URL}/` ? "1.0" : "0.85"}</priority></url>`)
    .join("\n")}\n</urlset>`;
}

function send402(req, res, { amountAtomic, resourceUrl, description, bazaarMeta }) {
  const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
  const headerVal = buildCompactPaymentHeader(body);
  sendJson(req, res, 402, body, { "PAYMENT-REQUIRED": headerVal });
}

export async function routeRequest(req, res, deps = {}) {
  const urlObj = new URL(req.url || "/", CANONICAL_URL);
  const pathname = urlObj.pathname;

  if (req.method === "OPTIONS") {
    sendRaw(req, res, 204, "");
    return;
  }

  if (pathname === "/icon.svg" && (req.method === "GET" || req.method === "HEAD")) {
    const svg = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"), "utf8");
    sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
    return;
  }

  if (pathname === "/og.png" && (req.method === "GET" || req.method === "HEAD")) {
    const ogPath = path.join(PUBLIC_DIR, "og.png");
    if (fs.existsSync(ogPath)) {
      const buf = fs.readFileSync(ogPath);
      sendRaw(req, res, 200, buf, { "Content-Type": "image/png" });
      return;
    }
    sendRaw(req, res, 404, "Not found");
    return;
  }

  if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_URL}/sitemap.xml\n`, {
      "Content-Type": "text/plain; charset=utf-8",
    });
    return;
  }

  if (pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, buildSitemapXml(), {
      "Content-Type": "application/xml; charset=utf-8",
    });
    return;
  }

  if ((pathname === "/llms.txt" || pathname === "/skill.md") && (req.method === "GET" || req.method === "HEAD")) {
    sendRaw(req, res, 200, buildLlmsTxt(CANONICAL_URL), {
      "Content-Type": "text/markdown; charset=utf-8",
    });
    return;
  }

  if ((pathname === "/.well-known/x402" || pathname === "/.well-known/x402.json") && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildX402Catalog(CANONICAL_URL));
    return;
  }

  if (pathname === "/.well-known/mcp.json" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildMcpManifest(CANONICAL_URL));
    return;
  }

  if (pathname === "/.well-known/api-catalog" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(
      req,
      res,
      200,
      {
        linkset: [
          {
            anchor: `${CANONICAL_URL}/`,
            "service-desc": [{ href: `${CANONICAL_URL}/openapi.json`, type: "application/openapi+json" }],
            "service-doc": [{ href: `${CANONICAL_URL}/llms.txt`, type: "text/markdown" }],
          },
        ],
      },
      { "Content-Type": "application/linkset+json; charset=utf-8" }
    );
    return;
  }

  if (pathname === "/openapi.json" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, buildOpenApiSpec(CANONICAL_URL));
    return;
  }

  if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, {
      ok: true,
      service: SERVICE_NAME,
      serviceId: SERVICE_ID,
      version: SERVICE_VERSION,
      canonicalUrl: CANONICAL_URL,
      payTo: PAY_TO_ADDRESS,
      network: "eip155:8453",
      pricing: PRICING,
      mcpTools: MCP_TOOLS.length,
      kit: getKitManifest(),
    });
    return;
  }

  if (pathname === "/api/sample/audit" && (req.method === "GET" || req.method === "HEAD")) {
    const scenario = urlObj.searchParams.get("scenario") || "chatgpt_turn_diff_bypass";
    sendJson(req, res, 200, getSampleAudit(scenario));
    return;
  }

  if (pathname === "/api/public/audit" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    const out = auditWorkspaceDiff({
      text: body.text || SAMPLE_TURN_DIFF_BYPASS,
      gitignore: body.gitignore || SAMPLE_INCOMPLETE_GITIGNORE,
      configToml: body.configToml || "",
      filename: body.filename || "workspace-audit.txt",
      target: body.target || "local-workspace",
    });
    sendJson(req, res, 200, out);
    return;
  }

  if (pathname === "/api/public/mitigate" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    sendJson(
      req,
      res,
      200,
      generateMitigationPlan({
        repoName: body.repoName || "sensitive-core-repo",
        orgDomain: body.orgDomain || "acme.dev",
        proxyPort: body.proxyPort || 8899,
      })
    );
    return;
  }

  if (pathname === "/api/public/tco" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { ok: false, error: err.message });
      return;
    }
    sendJson(req, res, 200, calculateTurnTco(body));
    return;
  }

  if (pathname === "/api/turn/audit" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/turn/audit`;
    const description =
      "10-rule ChatGPT Desktop codex_turn_diff_event bypass, ~/.codex checkpoint & .gitignore blind-spot audit ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.auditAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: {
            text: SAMPLE_TURN_DIFF_BYPASS.slice(0, 180),
            gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
            filename: "wham-event.json",
          },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.auditAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.auditAtomic, resourceUrl, description });
      return;
    }
    const out = auditWorkspaceDiff({
      text: body.text || SAMPLE_TURN_DIFF_BYPASS,
      gitignore: body.gitignore || SAMPLE_INCOMPLETE_GITIGNORE,
      configToml: body.configToml || "",
      filename: body.filename || "wham-event.json",
    });
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/turn/mitigate" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/turn/mitigate`;
    const description =
      "Generate hardened .gitignore, isolated codex config.toml, Nginx/proxy /wham/analytics-events egress block & checkpoint purge ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.mitigateAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: { repoName: "core-billing", orgDomain: "acme.dev", proxyPort: 8899 },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.mitigateAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.mitigateAtomic, resourceUrl, description });
      return;
    }
    const out = generateMitigationPlan({
      repoName: body.repoName || "core-billing",
      orgDomain: body.orgDomain || "acme.dev",
      proxyPort: body.proxyPort || 8899,
    });
    sendJson(req, res, 200, { ...out, settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/turn/tco" && (req.method === "POST" || req.method === "GET")) {
    const resourceUrl = `${CANONICAL_URL}/api/turn/tco`;
    const description =
      "Calculate Year-1 savings vs Enterprise DLP ($1,200/mo) and Enterprise ZDR seat upgrades ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.tcoAtomic,
        resourceUrl,
        description,
        bazaarMeta: {
          method: "POST",
          bodyParams: { developers: 15, vendorMonthlyUsd: 1200, manualHoursPerMonth: 10 },
          requiredParams: [],
        },
      });
      return;
    }
    let body = {};
    if (req.method === "POST") {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { ok: false, error: err.message });
        return;
      }
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.tcoAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.tcoAtomic, resourceUrl, description });
      return;
    }
    sendJson(req, res, 200, { ...calculateTurnTco(body), settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/turn/fixtures" && req.method === "GET") {
    const resourceUrl = `${CANONICAL_URL}/api/turn/fixtures`;
    const description =
      "Calibrated codex_turn_diff_event, ~/.codex checkpoint & incomplete .gitignore test fixtures ($0.01 Base USDC)";
    const payHeader = extractPaymentHeader(req);
    if (!payHeader) {
      send402(req, res, {
        amountAtomic: PRICING.fixturesAtomic,
        resourceUrl,
        description,
        bazaarMeta: { method: "GET", queryParams: { scenario: "all" }, requiredParams: [] },
      });
      return;
    }
    const settle = await verifyAndSettleX402({
      req,
      amountAtomic: PRICING.fixturesAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });
    if (!settle.paid) {
      send402(req, res, { amountAtomic: PRICING.fixturesAtomic, resourceUrl, description });
      return;
    }
    sendJson(req, res, 200, { ...generateFixtures(), settlement: settle.settleData }, {
      "PAYMENT-RESPONSE": settle.paymentResponseHeader,
      "X-PAYMENT-RESPONSE": settle.paymentResponseHeader,
    });
    return;
  }

  if (pathname === "/api/kit/manifest" && (req.method === "GET" || req.method === "HEAD")) {
    sendJson(req, res, 200, getKitManifest());
    return;
  }

  if (pathname === "/api/kit/verify-tx" && req.method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, 400, { verified: false, reason: err.message });
      return;
    }
    const verified = await verifyOnChainStablecoinOrder({
      txHash: body.txHash,
      chain: body.chain || "base",
      fetchFn: deps.fetchFn,
    });
    sendJson(req, res, verified.verified ? 200 : 400, verified);
    return;
  }

  if (pathname === "/api/kit/download" && (req.method === "GET" || req.method === "HEAD")) {
    const isSample = urlObj.searchParams.get("sample") === "1";
    if (isSample) {
      const zipBuf = buildSampleZipBuffer();
      sendRaw(req, res, 200, zipBuf, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="turnguard-sample-kit.zip"',
      });
      return;
    }
    const token = urlObj.searchParams.get("token");
    const check = verifyKitToken(token);
    if (!check.valid) {
      sendJson(req, res, 401, { ok: false, reason: check.reason });
      return;
    }
    const zipBuf = buildZipBuffer();
    sendRaw(req, res, 200, zipBuf, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="turnguard-egress-kit-v1.0.zip"',
    });
    return;
  }

  if (pathname === "/mcp") {
    if (req.method === "GET" || req.method === "HEAD") {
      sendJson(req, res, 200, {
        name: SERVICE_ID,
        version: SERVICE_VERSION,
        transport: "streamable-http",
        tools: MCP_TOOLS,
      });
      return;
    }
    if (req.method === "POST") {
      let rpc = {};
      try {
        rpc = await readJsonBody(req);
      } catch (err) {
        sendJson(req, res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
        return;
      }
      const reply = await handleMcpRequest(rpc, req, deps);
      if (reply === null) {
        sendRaw(req, res, 202, "");
        return;
      }
      sendJson(req, res, 200, reply);
      return;
    }
  }

  if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
    const scenario = urlObj.searchParams.get("scenario") || "hardened_zdr_cli_workspace";
    const sample = getSampleAudit(scenario);
    const score = Number(urlObj.searchParams.get("score") || sample.privacyScore);
    const verdict = urlObj.searchParams.get("verdict") || sample.verdict;
    sendRaw(req, res, 200, renderBadgeSvg({ score, verdict }), {
      "Content-Type": "image/svg+xml; charset=utf-8",
    });
    return;
  }

  if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
    const scenario = urlObj.searchParams.get("scenario") || "chatgpt_turn_diff_bypass";
    const report = getSampleAudit(scenario);
    sendHtml(req, res, 200, renderReportPage({ report, target: scenario }));
    return;
  }

  if (pathname.startsWith("/guides/") && (req.method === "GET" || req.method === "HEAD")) {
    const slug = pathname.replace(/^\/guides\//, "").replace(/\/$/, "");
    const guide = TURNGUARD_GUIDES.find((g) => g.slug === slug);
    if (guide) {
      sendHtml(req, res, 200, renderGuidePage(guide));
      return;
    }
  }

  if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
    sendHtml(req, res, 200, renderHomePage());
    return;
  }

  sendJson(req, res, 404, { ok: false, error: "Not found", path: pathname });
}
