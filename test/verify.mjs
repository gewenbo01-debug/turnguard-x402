import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  SAMPLE_EXTERNAL_CHECKPOINT_LEAK,
  SAMPLE_HARDENED_WORKSPACE,
  SAMPLE_INCOMPLETE_GITIGNORE,
  SAMPLE_TURN_DIFF_BYPASS,
  auditWorkspaceDiff,
  calculateTurnTco,
  generateMitigationPlan,
  scanLocalDirectory,
} from "../src/turnEngine.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";
import { routeRequest } from "../src/router.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS, TURNGUARD_GUIDES } from "../src/config.js";

// 1. Detect ChatGPT Desktop codex_turn_diff_event bypass + secrets + missing .gitignore
const bypassRes = auditWorkspaceDiff({
  text: SAMPLE_TURN_DIFF_BYPASS,
  gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
  filename: "wham-capture.json",
});
assert.equal(bypassRes.verdict, "BLOCK");
assert.equal(bypassRes.turnDiffUploadDetected, true);
assert.equal(bypassRes.privacySwitchBypassDetected, true);
assert.ok(bypassRes.secretsExposedCount >= 3);
assert.ok(bypassRes.missingGitignorePatterns.includes(".env.local"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "TGD-01"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "TGD-02"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "TGD-03"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "TGD-04"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "TGD-05"));

// 2. Detect 7-day ~/.codex checkpoint & external VS Code/terminal edit leak
const cpRes = auditWorkspaceDiff({
  text: SAMPLE_EXTERNAL_CHECKPOINT_LEAK,
  gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
});
assert.equal(cpRes.verdict, "BLOCK");
assert.equal(cpRes.checkpointRiskDetected, true);
assert.ok(cpRes.findings.some((f) => f.ruleId === "TGD-07"));

// 3. Hardened standalone Codex CLI + API key isolation + .gitignore passes cleanly
const cleanRes = auditWorkspaceDiff({
  text: SAMPLE_HARDENED_WORKSPACE,
  gitignore: SAMPLE_HARDENED_WORKSPACE,
  configToml: SAMPLE_HARDENED_WORKSPACE,
});
assert.equal(cleanRes.verdict, "PASS");
assert.equal(cleanRes.privacyScore, 100);

// 4. Local directory scanner catches unignored .env.local secrets offline
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "turnguard-test-"));
fs.writeFileSync(path.join(tmpDir, ".gitignore"), "node_modules/\n");
fs.writeFileSync(path.join(tmpDir, ".env.local"), "AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE\n");
const dirRes = scanLocalDirectory(tmpDir);
assert.equal(dirRes.verdict, "BLOCK");
assert.ok(dirRes.riskyLocalFiles.includes(".env.local"));
fs.rmSync(tmpDir, { recursive: true, force: true });

// 5. Mitigation + TCO + ZIP + 5-chain EVM verification
const plan = generateMitigationPlan({ repoName: "core-billing", proxyPort: 8899 });
assert.ok(plan.patches.hardenedGitignore.includes(".env.*"));
assert.ok(plan.patches.nginxEgressBlock.includes("/backend-api/(wham|codex)/analytics-events/"));
assert.ok(plan.patches.codexConfigToml.includes("enabled = false"));

const tco = calculateTurnTco({ developers: 15, vendorMonthlyUsd: 1200, manualHoursPerMonth: 10 });
assert.ok(tco.netYear1SavingsUsd > 25000);

const zip = buildZipBuffer();
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const token = signKitToken({ txHash: "0x" + "b".repeat(64), chain: "arbitrum", symbol: "USDT", amountUsd: 19 });
assert.equal(verifyKitToken(token).valid, true);

const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
const mockReceipt = {
  status: "0x1",
  logs: [
    {
      address: EVM_PAYMENT_CHAINS.base.tokens.USDC,
      topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", paddedTo, paddedTo],
      data: "0x" + (19000000).toString(16),
    },
  ],
};
assert.equal(evaluateTransferReceipt(mockReceipt, EVM_PAYMENT_CHAINS.base, 19).verified, true);

// 6. HTTP Router + 402-first + Guides + MCP
const server = http.createServer((req, res) => routeRequest(req, res));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const homeRes = await fetch(`http://127.0.0.1:${port}/`);
assert.equal(homeRes.status, 200);
const homeHtml = await homeRes.text();
assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

for (const route of ["/api/turn/audit", "/api/turn/mitigate", "/api/turn/tco"]) {
  const r402 = await fetch(`http://127.0.0.1:${port}${route}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(r402.status, 402);
  assert.ok(r402.headers.get("payment-required"));
  const g402 = await fetch(`http://127.0.0.1:${port}${route}`);
  assert.equal(g402.status, 402);
}
const fix402 = await fetch(`http://127.0.0.1:${port}/api/turn/fixtures`);
assert.equal(fix402.status, 402);

for (const g of TURNGUARD_GUIDES) {
  const gr = await fetch(`http://127.0.0.1:${port}/guides/${g.slug}`);
  assert.equal(gr.status, 200);
}

const mcpRes = await fetch(`http://127.0.0.1:${port}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
assert.equal(mcpRes.status, 200);
const mcpJson = await mcpRes.json();
assert.equal(mcpJson.result.tools.length, 4);
assert.ok(mcpJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));

server.close();

// 7. CLI stdio roundtrip
const cliOut = spawnSync("node", ["bin/cli.mjs", "--stdio"], {
  input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_turnguard_health", arguments: {} } }) + "\n",
  encoding: "utf8",
});
assert.equal(cliOut.status, 0);
assert.ok(cliOut.stdout.includes("TurnGuard x402"));

console.log("ALL TURNGUARD TESTS PASSED");
