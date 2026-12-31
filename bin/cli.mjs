#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  auditWorkspaceDiff,
  calculateTurnTco,
  generateMitigationPlan,
  getSampleAudit,
  scanLocalDirectory,
} from "../src/turnEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const dirPath = path.resolve(getArg("--scan-dir", "."));
  const res = scanLocalDirectory(dirPath);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--scan-codex")) {
  const codexRoot = path.join(os.homedir(), ".codex");
  const configPath = path.join(codexRoot, "config.toml");
  const cpDir = path.join(codexRoot, "turn-diff-snapshots", "checkpoints");
  const configToml = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : "";
  const checkpointEntries = fs.existsSync(cpDir) ? fs.readdirSync(cpDir) : [];
  const res = auditWorkspaceDiff({
    text: checkpointEntries.length ? `turn-diff-snapshots checkpoints=${checkpointEntries.length}` : "",
    configToml,
    filename: "~/.codex",
    target: codexRoot,
  });
  console.log(JSON.stringify({ ...res, checkpointCount: checkpointEntries.length }, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--audit")) {
  const scenario = getArg("--scenario", "chatgpt_turn_diff_bypass");
  const res = getSampleAudit(scenario);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--mitigate")) {
  const repoName = getArg("--repo", "sensitive-core-repo");
  console.log(JSON.stringify(generateMitigationPlan({ repoName }), null, 2));
} else if (args.includes("--tco")) {
  const devs = Number(getArg("--devs", "15"));
  console.log(JSON.stringify(calculateTurnTco({ developers: devs }), null, 2));
} else {
  console.log(
    JSON.stringify(
      {
        name: "turnguard-x402",
        usage: [
          "turnguard-x402 --stdio",
          "turnguard-x402 --scan-dir .",
          "turnguard-x402 --scan-codex",
          "turnguard-x402 --audit --scenario chatgpt_turn_diff_bypass",
          "turnguard-x402 --mitigate --repo sensitive-core-repo",
          "turnguard-x402 --tco --devs 15",
        ],
      },
      null,
      2
    )
  );
}
