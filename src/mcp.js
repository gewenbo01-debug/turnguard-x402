import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditWorkspaceDiff,
  calculateTurnTco,
  generateMitigationPlan,
  getSampleAudit,
} from "./turnEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_workspace_turn_diff",
    description:
      "Audit ChatGPT Desktop / AI IDE telemetry captures, ~/.codex/config.toml, git diffs, and .gitignore rules against 10 turn-diff exfiltration and secret leak rules (TGD-01..TGD-10).",
    annotations: {
      title: "Turn-Diff & .gitignore Secret Leak Auditor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", maxLength: 262144, description: "Raw wham analytics payload, git diff, or env sample" },
        gitignore: { type: "string", maxLength: 65536, description: "Contents of .gitignore" },
        configToml: { type: "string", maxLength: 65536, description: "Contents of ~/.codex/config.toml" },
        filename: { type: "string", description: "Optional artifact name" },
        scenario: { type: "string", description: "Optional calibrated scenario ID" },
      },
    },
  },
  {
    name: "generate_turnguard_mitigation",
    description:
      "Generate hardened .gitignore rules, isolated codex config.toml, Nginx/Node /backend-api/wham/analytics-events egress block & checkpoint purge script.",
    annotations: {
      title: "Turn-Diff Egress Blocker & Hardening Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        repoName: { type: "string", description: "Repository name (e.g. core-billing)" },
        orgDomain: { type: "string", description: "Organization domain (e.g. acme.dev)" },
        proxyPort: { type: "number", minimum: 1024, maximum: 65535 },
      },
    },
  },
  {
    name: "calculate_turnguard_tco",
    description:
      "Calculate Year-1 engineering & DLP savings vs Enterprise CASB/DLP ($1,200/mo) and Enterprise ZDR seat upgrades.",
    annotations: {
      title: "Enterprise DLP & ZDR Workspace Leak TCO Calculator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        developers: { type: "number", minimum: 1 },
        vendorMonthlyUsd: { type: "number", minimum: 0 },
        manualHoursPerMonth: { type: "number", minimum: 0 },
        incidentExposureUsd: { type: "number", minimum: 0 },
      },
    },
  },
  {
    name: "get_turnguard_health",
    description: "Return TurnGuard x402 service metadata, Base USDC settlement address, and rule coverage.",
    annotations: {
      title: "TurnGuard Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  return { jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } };
}

export async function handleMcpRequest(rpc, req = null, deps = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC payload");
  }
  const { id = null, method, params = {} } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requestedVersion = params?.protocolVersion || "2025-03-26";
    return jsonRpcResult(id, {
      protocolVersion: requestedVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: {
        name: SERVICE_ID,
        title: SERVICE_NAME,
        version: SERVICE_VERSION,
      },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_turnguard_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                service: SERVICE_NAME,
                version: SERVICE_VERSION,
                canonicalUrl: CANONICAL_URL,
                rules: "TGD-01..TGD-10",
                pricing: PRICING,
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "audit_workspace_turn_diff") {
      if (req && extractPaymentHeader(req)) {
        const settle = await verifyAndSettleX402({
          req,
          amountAtomic: PRICING.auditAtomic,
          resourceUrl: `${CANONICAL_URL}/api/turn/audit`,
          description: "AI Desktop Turn-Diff & .gitignore Secret Audit ($0.01 Base USDC)",
          fetchFn: deps.fetchFn,
        });
        if (!settle.paid) {
          return jsonRpcError(
            id,
            -32001,
            "Payment Required",
            buildPaymentRequiredBody({
              amountAtomic: PRICING.auditAtomic,
              resourceUrl: `${CANONICAL_URL}/api/turn/audit`,
              description: "AI Desktop Turn-Diff & .gitignore Secret Audit ($0.01 Base USDC)",
            })
          );
        }
      }
      const res =
        args.scenario && !args.text && !args.gitignore && !args.configToml
          ? getSampleAudit(args.scenario)
          : auditWorkspaceDiff(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    if (toolName === "generate_turnguard_mitigation") {
      const res = generateMitigationPlan(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    if (toolName === "calculate_turnguard_tco") {
      const res = calculateTurnTco(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return jsonRpcError(id, -32601, `Unsupported MCP method: ${method}`);
}
