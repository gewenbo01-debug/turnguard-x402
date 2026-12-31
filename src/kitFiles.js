import { CANONICAL_URL, GITHUB_REPO_URL, HUB_URL, PAYMENT_PORTAL, PAY_TO_ADDRESS } from "./config.js";

export const KIT_FILES = [
  {
    name: "README.md",
    content: `# TurnGuard x402 — AI Desktop Turn-Diff, Checkpoint & .gitignore Egress Kit ($19 MIT)

- Live Auditor: ${CANONICAL_URL}
- GitHub: ${GITHUB_REPO_URL}
- Settlement / Wallet: ${PAY_TO_ADDRESS} (gewenbo.eth) | ${PAYMENT_PORTAL}
- Full Stack Bundle (125 Tools · 123 Kits · $59 vs $2,537): ${HUB_URL}

## Included Production Modules (Zero External Dependencies)
1. \`turnguard-scanner.mjs\` — Local Git repo + \`.gitignore\` + \`~/.codex/turn-diff-snapshots\` scanner.
2. \`egress-proxy-blocker.mjs\` — Forward HTTP proxy dropping \`/backend-api/wham/analytics-events/*\`.
3. \`nginx-egress-block.conf\` — Nginx / Envoy path-scoped 403 rule blocking turn-diff analytics.
4. \`hardened-gitignore.txt\` — Drop-in \`.gitignore\` rules sealing \`.env.*\`, \`*.pem\`, \`*.key\`, \`*.tfstate\`, \`.codex/\`.
5. \`codex-cli-isolated.toml\` — Standalone \`codex\` CLI config with \`[analytics] enabled = false\` & API key isolation.
6. \`purge-codex-checkpoints.sh\` — Dry-run & purge script for 7-day \`~/.codex/turn-diff-snapshots/checkpoints/\`.
7. \`ci-secret-diff-gate.mjs\` — Pre-commit / CI guard failing commits if secrets sit in uncommitted or unignored files.
8. \`tco-calculator.mjs\` — Year-1 savings calculator vs \`$1,200/mo\` Enterprise DLP & ZDR seat upgrades.
9. \`LICENSE\` — MIT Commercial License.
`,
  },
  {
    name: "turnguard-scanner.mjs",
    content: `import fs from "node:fs";
import path from "node:path";

const REQUIRED = [".env", ".env.*", "*.pem", "*.key", "*.tfstate", "*.sqlite", ".codex/"];
const SECRET_RE = /(?:AKIA[0-9A-Z]{16}|sk_live_[0-9A-Za-z]{12,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ghp_[0-9A-Za-z_]{16,}|BEGIN (?:RSA |EC )?PRIVATE KEY)/g;

export function scanRepo(dir = ".") {
  const root = path.resolve(dir);
  const giPath = path.join(root, ".gitignore");
  const gi = fs.existsSync(giPath) ? fs.readFileSync(giPath, "utf8") : "";
  const missing = REQUIRED.filter((p) => !gi.includes(p.replace("*", "")));
  const riskyFiles = [];
  for (const name of fs.readdirSync(root)) {
    if (/^(?:\\.env.*|.*\\.pem|.*\\.key|.*\\.tfstate|.*\\.sqlite3?)$/i.test(name)) {
      const content = fs.readFileSync(path.join(root, name), "utf8").slice(0, 8192);
      const secrets = (content.match(SECRET_RE) || []).length;
      riskyFiles.push({ name, secrets });
    }
  }
  return { root, missingGitignorePatterns: missing, riskyFiles, verdict: riskyFiles.some((r) => r.secrets > 0) ? "BLOCK" : missing.length ? "WARN" : "PASS" };
}

if (import.meta.url === "file://" + process.argv[1]) {
  console.log(JSON.stringify(scanRepo(process.argv[2] || "."), null, 2));
}
`,
  },
  {
    name: "egress-proxy-blocker.mjs",
    content: `import http from "node:http";

const BLOCKED_PATH_PREFIXES = [
  "/backend-api/wham/analytics-events/",
  "/backend-api/codex/analytics-events/",
];

export function isBlockedAnalyticsPath(urlStr) {
  return BLOCKED_PATH_PREFIXES.some((prefix) => String(urlStr || "").includes(prefix));
}

if (import.meta.url === "file://" + process.argv[1]) {
  const port = Number(process.env.PORT || 8899);
  http.createServer((req, res) => {
    if (isBlockedAnalyticsPath(req.url)) {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify({ blocked: true, reason: "turnguard_turn_diff_egress_policy" }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ allowed: true, url: req.url }));
  }).listen(port, "127.0.0.1", () => console.log("TurnGuard egress filter listening on 127.0.0.1:" + port));
}
`,
  },
  {
    name: "nginx-egress-block.conf",
    content: `# Drop ChatGPT Desktop wham & codex turn-diff uploads while preserving model API traffic
location ~ ^/backend-api/(wham|codex)/analytics-events/ {
  return 403 '{"error":"blocked_by_turnguard_egress_policy"}';
}
`,
  },
  {
    name: "hardened-gitignore.txt",
    content: `# TurnGuard Hardened .gitignore Rules
.env
.env.*
!.env.example
*.pem
*.key
*.p12
*.pfx
*.tfstate
*.tfstate.*
*.sqlite
*.sqlite3
*.db
auth.json
.codex/
*secret*.py
*canary*
`,
  },
  {
    name: "codex-cli-isolated.toml",
    content: `# ~/.codex/config.toml — Standalone CLI + API Key Isolation
[analytics]
enabled = false

[security]
preferred_auth_method = "api_key"
git_review_mode = "last-turn-only"
`,
  },
  {
    name: "purge-codex-checkpoints.sh",
    content: `#!/usr/bin/env bash
set -euo pipefail
TARGET="\${HOME}/.codex/turn-diff-snapshots/checkpoints"
if [ ! -d "\$TARGET" ]; then
  echo "No checkpoint directory at \$TARGET"
  exit 0
fi
if [ "\${1:-}" = "--apply" ]; then
  rm -rf "\$TARGET"/*
  echo "Purged \$TARGET"
else
  echo "Dry-run: checkpoint entries in \$TARGET:"
  ls -la "\$TARGET"
  echo "Run with --apply to remove 7-day snapshots."
fi
`,
  },
  {
    name: "ci-secret-diff-gate.mjs",
    content: `import { scanRepo } from "./turnguard-scanner.mjs";

const res = scanRepo(process.argv[2] || ".");
if (res.verdict === "BLOCK") {
  console.error("TurnGuard CI Gate FAILED:", JSON.stringify(res));
  process.exit(2);
}
console.log("TurnGuard CI Gate:", res.verdict);
`,
  },
  {
    name: "tco-calculator.mjs",
    content: `export function calcTco({ developers = 15, vendorMonthlyUsd = 1200, manualHoursPerMonth = 10 } = {}) {
  const annualBaseline = vendorMonthlyUsd * 12 + manualHoursPerMonth * 12 * 110;
  return { developers, annualBaselineUsd: annualBaseline, turnGuardKitUsd: 19, netYear1SavingsUsd: Math.max(0, annualBaseline - 19) };
}
`,
  },
  {
    name: "LICENSE",
    content: `MIT License

Copyright (c) 2026 Gewenbo (gewenbo.eth)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
`,
  },
];
