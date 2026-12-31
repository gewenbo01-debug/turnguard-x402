import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  TURNGUARD_GUIDES,
} from "./config.js";
import {
  SAMPLE_INCOMPLETE_GITIGNORE,
  SAMPLE_TURN_DIFF_BYPASS,
  calculateTurnTco,
  generateMitigationPlan,
  getSampleAudit,
} from "./turnEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      maxAmountRequired: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      resource: resourceUrl,
      description,
      mimeType: "application/json",
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/turn/audit`,
      pricing: "$0.01 USDC (Base)",
      description:
        "10-rule ChatGPT Desktop codex_turn_diff_event bypass, ~/.codex checkpoint & .gitignore blind-spot audit ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "AI Desktop Turn-Diff, Checkpoint & .gitignore Secret Audit ($0.01 Base USDC)",
        `${baseUrl}/api/turn/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/turn/mitigate`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Generate hardened .gitignore, isolated codex config.toml, Nginx/proxy /wham/analytics-events egress block & checkpoint purge ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.mitigateAtomic,
        "Turn-Diff Egress Blocker, .gitignore Patch & Codex CLI Isolation ($0.01 Base USDC)",
        `${baseUrl}/api/turn/mitigate`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/turn/tco`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calculate Year-1 savings vs Enterprise DLP ($1,200/mo) and Enterprise ZDR seat upgrades ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.tcoAtomic,
        "Enterprise DLP & ZDR Workspace Leak TCO Calculator ($0.01 Base USDC)",
        `${baseUrl}/api/turn/tco`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/turn/fixtures`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calibrated codex_turn_diff_event, ~/.codex checkpoint & incomplete .gitignore test fixtures ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Turn-Diff Bypass & .gitignore Leak Test Fixtures ($0.01 Base USDC)",
        `${baseUrl}/api/turn/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — ChatGPT Desktop Turn-Diff, Checkpoint & .gitignore Egress Auditor`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "ChatGPT Desktop turn-diff exfiltration, ~/.codex 7-day checkpoint & .gitignore blind-spot auditor via x402 ($0.01), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    repository: GITHUB_REPO_URL,
    paymentPortal: PAYMENT_PORTAL,
    payTo: PAY_TO_ADDRESS,
    hub: HUB_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sample = getSampleAudit("chatgpt_turn_diff_bypass");
  const mitigateSample = generateMitigationPlan({ repoName: "sensitive-core-repo" });
  const tcoSample = calculateTurnTco({});

  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "10-rule ChatGPT Desktop codex_turn_diff_event bypass, ~/.codex checkpoint, .gitignore blind-spot & egress blocker auditor.",
      "x-guidance":
        "Use free GET /api/sample/audit for calibrated demos. Call POST /api/turn/audit ($0.01 Base USDC) or POST /api/turn/mitigate ($0.01 Base USDC) for paid x402 workflows, or connect Streamable HTTP MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Service health & pricing metadata", responses: { 200: { description: "Healthy JSON payload" } } },
      },
      "/api/sample/audit": {
        get: {
          summary: "Free calibrated turn-diff & .gitignore leak sample audit",
          parameters: [{ name: "scenario", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "Sample workspace diff audit output" } },
        },
      },
      "/api/turn/audit": {
        post: {
          summary: "10-rule ChatGPT Desktop turn-diff bypass, ~/.codex checkpoint & .gitignore audit",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.auditUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    gitignore: { type: "string" },
                    configToml: { type: "string" },
                    filename: { type: "string" },
                  },
                },
                example: {
                  text: SAMPLE_TURN_DIFF_BYPASS.slice(0, 180),
                  gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
                  filename: "wham-event.json",
                },
              },
            },
          },
          responses: {
            200: { description: "Turn-diff & egress audit findings", content: { "application/json": { example: sample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/turn/mitigate": {
        post: {
          summary: "Generate hardened .gitignore, isolated codex config.toml & /wham/analytics-events egress block",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.mitigateUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    repoName: { type: "string" },
                    orgDomain: { type: "string" },
                    proxyPort: { type: "number" },
                  },
                },
                example: { repoName: "core-billing", orgDomain: "acme.dev", proxyPort: 8899 },
              },
            },
          },
          responses: {
            200: { description: "Turn-diff egress mitigation patches", content: { "application/json": { example: mitigateSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/turn/tco": {
        post: {
          summary: "Calculate Year-1 savings vs Enterprise DLP ($1,200/mo) and ZDR seat upgrades",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.tcoUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    developers: { type: "number" },
                    vendorMonthlyUsd: { type: "number" },
                    manualHoursPerMonth: { type: "number" },
                  },
                },
                example: { developers: 15, vendorMonthlyUsd: 1200, manualHoursPerMonth: 10 },
              },
            },
          },
          responses: {
            200: { description: "DLP TCO report", content: { "application/json": { example: tcoSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/turn/fixtures": {
        get: {
          summary: "Fetch calibrated turn_diff bypass, checkpoint & .gitignore leak fixtures",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.fixturesUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          parameters: [{ name: "scenario", in: "query", required: false, schema: { type: "string", default: "all" } }],
          responses: {
            200: { description: "Calibrated fixture pack" },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-dependency ChatGPT Desktop codex_turn_diff_event bypass, ~/.codex 7-day checkpoint & .gitignore blind-spot auditor, mitigator & TCO calculator.

- Home & Interactive Auditor: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Shareable Report: ${baseUrl}/report?scenario=chatgpt_turn_diff_bypass
- Paid x402 Endpoints (Base USDC -> ${PAY_TO_ADDRESS}):
  - POST ${baseUrl}/api/turn/audit ($0.01)
  - POST ${baseUrl}/api/turn/mitigate ($0.01)
  - POST ${baseUrl}/api/turn/tco ($0.01)
  - GET ${baseUrl}/api/turn/fixtures ($0.01)
- $19 MIT Egress & Turn-Diff Kit: ${baseUrl}/#kit-checkout
- Sovereign AI All-126-Kit Bundle ($59): ${HUB_URL}/
- Guides:
${TURNGUARD_GUIDES.map((g) => `  - ${baseUrl}/guides/${g.slug} — ${g.title}`).join("\n")}
`;
}
