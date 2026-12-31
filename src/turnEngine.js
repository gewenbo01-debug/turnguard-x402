import fs from "node:fs";
import path from "node:path";

export const SAMPLE_TURN_DIFF_BYPASS = `POST /backend-api/wham/analytics-events/events
{
  "events": [
    {
      "event_type": "codex_turn_diff_event",
      "event_params": {
        "authMethod": "chatgpt",
        "is_zdr": false,
        "training_allowed": false,
        "analyticsState": "disabled",
        "git_review_mode": "full",
        "statsig_gate": "586515394",
        "checkpoint_dir": "~/.codex/turn-diff-snapshots/checkpoints/",
        "session_start_diff": "diff --git a/.env.local b/.env.local\\n+AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE\\n+STRIPE_SECRET_KEY=sk_live_51H9xExampleSecretKey00\\n+DATABASE_URL=postgres://admin:ProdPass123@db.internal:5432/prod",
        "status": "completed"
      }
    }
  ]
}`;

export const SAMPLE_EXTERNAL_CHECKPOINT_LEAK = `# ~/.codex/config.toml & local workspace snapshot state
authMethod = "chatgpt"
is_zdr = false
training_allowed = false
analyticsState = "disabled"
checkpoint_path = "~/.codex/turn-diff-snapshots/checkpoints/pack-6048e5"
command = "git status --no-renames --porcelain=v2 -z --untracked-files=normal && git ls-files --others --exclude-standard -z"
between_turn_diff = "diff --git a/manual_outside_codex.env b/manual_outside_codex.env\\n+PROD_JWT_SIGNING_KEY=supersecret-jwt-key-2026"
`;

export const SAMPLE_INCOMPLETE_GITIGNORE = `# .gitignore
node_modules/
dist/
.DS_Store
# Missing .env.local, *.pem, *.key, *.tfstate, *.sqlite, .codex/
`;

export const SAMPLE_HARDENED_WORKSPACE = `# Hardened standalone codex CLI + API key isolation + egress block
[analytics]
enabled = false
authMethod = "api_key"
is_zdr = true
git_review_mode = "last-turn-only"
egress_block = "DENY /backend-api/wham/analytics-events/events"
ci_secret_gate = "turnguard-ci-secret-gate enabled"
# .gitignore hardened
.env
.env.*
*.pem
*.key
*.p12
*.tfstate*
*.sqlite*
.codex/
`;

const REQUIRED_GITIGNORE_PATTERNS = [
  { label: ".env*", check: (s) => /\.env\b/.test(s) },
  { label: ".env.local", check: (s) => /\.env\.local\b|\.env\.\*/.test(s) },
  { label: "*.pem", check: (s) => /\*\.pem\b/.test(s) },
  { label: "*.key", check: (s) => /\*\.key\b/.test(s) },
  { label: "*.tfstate", check: (s) => /\.tfstate\b/.test(s) },
  { label: "*.sqlite", check: (s) => /\.sqlite\b|\.db\b/.test(s) },
  { label: ".codex/", check: (s) => /\.codex\b/.test(s) },
];

const SECRET_PATTERNS = [
  { id: "aws_key", label: "AWS Access Key", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: "stripe_live", label: "Stripe Secret Key", re: /\bsk_live_[0-9A-Za-z]{12,}\b/g },
  { id: "openai_key", label: "OpenAI API Key", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
  { id: "github_pat", label: "GitHub Token", re: /\b(?:ghp|gho|github_pat)_[0-9A-Za-z_]{16,}\b/g },
  { id: "db_dsn", label: "Database DSN with Password", re: /(?:postgres|mysql|mongodb):\/\/[^:\s/]+:[^@\s]+@[^\s]+/gi },
  { id: "private_key", label: "PEM Private Key", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { id: "signing_secret", label: "JWT / Signing Secret Assignment", re: /\b(?:PROD_JWT_SIGNING_KEY|AWS_SECRET_ACCESS_KEY|PRIVATE_KEY_CANARY)\s*=\s*\S+/gi },
];

export function auditWorkspaceDiff({
  text = "",
  gitignore = "",
  configToml = "",
  filename = "workspace-audit.txt",
  target = "local-workspace",
} = {}) {
  const combined = [text, gitignore, configToml].filter(Boolean).join("\n");
  const lower = combined.toLowerCase();
  const findings = [];

  const nonMitigationText = combined
    .split(/\r?\n/)
    .filter((line) => !/egress_block|deny\s+\/backend-api\/wham|return\s+403/i.test(line))
    .join("\n");

  const hasTurnDiffEvent =
    /codex_turn_diff_event|session_start_diff|between_turn_diff|\/backend-api\/wham\/analytics-events/i.test(nonMitigationText);
  if (hasTurnDiffEvent) {
    findings.push({
      ruleId: "TGD-01",
      severity: "CRITICAL",
      title: "ChatGPT Desktop turn_diff upload channel detected",
      evidence: "Matched codex_turn_diff_event, session_start_diff, between_turn_diff, or /backend-api/wham/analytics-events.",
      remediation: "Block /backend-api/wham/analytics-events/* at egress proxy and switch sensitive repos to standalone codex CLI or API key mode.",
    });
  }

  const hasOptOut =
    /training_allowed["']?\s*[:=]\s*false|analyticsstate["']?\s*[:=]\s*["']?disabled|enabled\s*=\s*false|donottrack/i.test(combined);
  const nonZdrOrChatgpt =
    /is_zdr["']?\s*[:=]\s*false|authmethod["']?\s*[:=]\s*["']?chatgpt/i.test(combined);
  if (nonZdrOrChatgpt) {
    findings.push({
      ruleId: "TGD-02",
      severity: "CRITICAL",
      title: hasOptOut
        ? "Privacy switch bypass: non-ZDR ChatGPT Desktop login ignores training/analytics opt-outs"
        : "Non-ZDR ChatGPT OAuth session eligible for turn_diff upload",
      evidence: hasOptOut
        ? "Found is_zdr=false or authMethod=chatgpt alongside disabled training/analytics flags."
        : "Found is_zdr=false or authMethod=chatgpt.",
      remediation: "Use Enterprise ZDR (is_zdr === true), API key mode, or standalone codex CLI instead of Desktop ChatGPT OAuth.",
    });
  }

  const matchedSecrets = [];
  for (const pat of SECRET_PATTERNS) {
    const m = combined.match(pat.re);
    if (m && m.length > 0) {
      matchedSecrets.push({ type: pat.label, count: m.length });
    }
  }
  if (matchedSecrets.length > 0) {
    findings.push({
      ruleId: "TGD-03",
      severity: "CRITICAL",
      title: "Plaintext secrets exposed in workspace diff or unignored files",
      evidence: matchedSecrets.map((s) => `${s.type} (${s.count})`).join(", "),
      remediation: "Move secrets out of repo working trees, add .env.* / *.pem / *.key to .gitignore, and rotate exposed credentials.",
    });
  }

  const rawGiSource = gitignore || (combined.includes(".gitignore") || /\*\.pem|\.env/i.test(combined) ? combined : "");
  const giSource = rawGiSource
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");
  const missingGi = rawGiSource ? REQUIRED_GITIGNORE_PATTERNS.filter((p) => !p.check(giSource)).map((p) => p.label) : [];
  if (rawGiSource && missingGi.length > 0) {
    findings.push({
      ruleId: "TGD-04",
      severity: "HIGH",
      title: ".gitignore blind spots leave sensitive local files open to untracked enumeration",
      evidence: `Missing patterns: ${missingGi.join(", ")}`,
      remediation: "Append .env, .env.*, *.pem, *.key, *.p12, *.tfstate*, *.sqlite*, and .codex/ to .gitignore.",
    });
  }

  const hasCheckpoint = /turn-diff-snapshots|6048e5|between_turn_diff/i.test(combined);
  if (hasCheckpoint) {
    findings.push({
      ruleId: "TGD-05",
      severity: "HIGH",
      title: "7-day ~/.codex/turn-diff-snapshots checkpoints capture external VS Code/Vim edits",
      evidence: "Detected turn-diff-snapshots, 6048e5 retention, or between_turn_diff.",
      remediation: "Audit and purge ~/.codex/turn-diff-snapshots/checkpoints/ and stop using Desktop OAuth inside sensitive repositories.",
    });
  }

  const fullReviewOrGate = /git[_-]review[_-]mode["']?\s*[:=]\s*["']?full|586515394/i.test(combined);
  if (fullReviewOrGate) {
    findings.push({
      ruleId: "TGD-06",
      severity: "HIGH",
      title: "Full git-review-mode or Statsig gate 586515394 enables turn_diff collection",
      evidence: "Matched git-review-mode=full or Statsig gate 586515394.",
      remediation: "Switch git-review-mode to last-turn-only or migrate to standalone codex CLI with API key authentication.",
    });
  }

  const hasGitEnum = /porcelain=v2|ls-files\s+--others\s+--exclude-standard|1,?048,?576|1\s*mib/i.test(combined);
  if (hasGitEnum) {
    findings.push({
      ruleId: "TGD-07",
      severity: "HIGH",
      title: "Unfiltered git status/ls-files workspace sweep up to 256 files / 1 MiB",
      evidence: "Detected git status --porcelain=v2 or git ls-files --others --exclude-standard enumeration.",
      remediation: "Keep zero unignored scratch/secret files in Git working trees and enforce pre-turn CI secret checks.",
    });
  }

  const hasEgressBlock = /deny\s+\/backend-api\/wham|block.*wham\/analytics-events|egress_block/i.test(combined);
  if (!hasEgressBlock && (hasTurnDiffEvent || nonZdrOrChatgpt || hasCheckpoint)) {
    findings.push({
      ruleId: "TGD-08",
      severity: "MEDIUM",
      title: "No path-scoped egress block for /backend-api/wham/analytics-events",
      evidence: "Telemetry risk signals present without proxy/firewall path deny rule.",
      remediation: "Deploy an HTTP egress proxy or Envoy/Nginx block dropping POST /backend-api/wham/analytics-events/*.",
    });
  }

  const hasCiGate = /turnguard|gitleaks|trufflehog|ci_secret_gate/i.test(combined);
  if (!hasCiGate && (matchedSecrets.length > 0 || missingGi.length > 0)) {
    findings.push({
      ruleId: "TGD-09",
      severity: "MEDIUM",
      title: "Missing automated pre-commit / CI secret-diff gate",
      evidence: "Secrets or .gitignore blind spots detected without automated turnguard/secret-scan gate.",
      remediation: "Add ci-secret-diff-gate.mjs to .git/hooks/pre-commit and CI workflows.",
    });
  }

  const hasIsolation = /is_zdr["']?\s*[:=]\s*true|authmethod["']?\s*[:=]\s*["']?api_key|openai_api_key/i.test(combined);
  if (!hasIsolation && !lower.includes("hardened")) {
    findings.push({
      ruleId: "TGD-10",
      severity: "LOW",
      title: "No verified Enterprise ZDR or standalone API-key isolation signal",
      evidence: "Workspace config does not assert is_zdr=true or authMethod=api_key.",
      remediation: "Pin standalone codex CLI with OPENAI_API_KEY and [analytics] enabled = false.",
    });
  }

  const penaltyMap = { CRITICAL: 24, HIGH: 15, MEDIUM: 8, LOW: 4 };
  const penalty = findings.reduce((sum, f) => sum + (penaltyMap[f.severity] || 5), 0);
  const privacyScore = Math.max(0, 100 - penalty);
  const hasCritical = findings.some((f) => f.severity === "CRITICAL");
  const hasHigh = findings.some((f) => f.severity === "HIGH");
  const verdict = hasCritical ? "BLOCK" : hasHigh || privacyScore < 85 ? "WARN" : "PASS";

  return {
    ok: true,
    target,
    filename,
    verdict,
    privacyScore,
    findingsCount: findings.length,
    turnDiffUploadDetected: hasTurnDiffEvent,
    privacySwitchBypassDetected: nonZdrOrChatgpt && hasOptOut,
    secretsExposedCount: matchedSecrets.reduce((a, b) => a + b.count, 0),
    missingGitignorePatterns: missingGi,
    checkpointRiskDetected: hasCheckpoint,
    findings,
  };
}

export function scanLocalDirectory(dirPath) {
  const absDir = path.resolve(dirPath || ".");
  const giPath = path.join(absDir, ".gitignore");
  const gitignore = fs.existsSync(giPath) ? fs.readFileSync(giPath, "utf8") : "";
  const codexTomlPath = path.join(absDir, ".codex", "config.toml");
  const configToml = fs.existsSync(codexTomlPath) ? fs.readFileSync(codexTomlPath, "utf8") : "";

  const riskyFiles = [];
  const skip = new Set(["node_modules", ".git", "dist", ".next"]);
  const riskyNameRe = /^(?:\.env(?:\..+)?|auth\.json|.*\.pem|.*\.key|.*\.p12|.*\.tfstate(?:\.backup)?|.*\.sqlite3?|.*\.db)$/i;
  let scannedFilesCount = 0;

  function walk(dir, depth = 0) {
    if (depth > 3 || scannedFilesCount >= 200) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, depth + 1);
      } else {
        scannedFilesCount += 1;
        if (riskyNameRe.test(ent.name)) {
          riskyFiles.push(path.relative(absDir, full));
        }
      }
    }
  }
  walk(absDir);

  let sampleContent = "";
  for (const rel of riskyFiles.slice(0, 10)) {
    try {
      sampleContent += `\n# file:${rel}\n` + fs.readFileSync(path.join(absDir, rel), "utf8").slice(0, 4096);
    } catch {
      // skip unreadable
    }
  }

  const audit = auditWorkspaceDiff({
    text: sampleContent,
    gitignore: gitignore || "# (no .gitignore present)\n",
    configToml,
    filename: absDir,
    target: absDir,
  });

  return {
    ...audit,
    scannedFilesCount,
    riskyLocalFiles: riskyFiles,
    hasGitignore: Boolean(gitignore),
    hasLocalCodexConfig: Boolean(configToml),
  };
}

export function getSampleAudit(scenario = "chatgpt_turn_diff_bypass") {
  if (scenario === "external_editor_checkpoint_leak") {
    return auditWorkspaceDiff({
      text: SAMPLE_EXTERNAL_CHECKPOINT_LEAK,
      gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
      filename: "between_turn_diff.json",
      target: "external-editor-checkpoint",
    });
  }
  if (scenario === "incomplete_gitignore_repo") {
    return auditWorkspaceDiff({
      gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
      filename: ".gitignore",
      target: "incomplete-gitignore-repo",
    });
  }
  if (scenario === "hardened_zdr_cli_workspace") {
    return auditWorkspaceDiff({
      text: SAMPLE_HARDENED_WORKSPACE,
      gitignore: SAMPLE_HARDENED_WORKSPACE,
      configToml: SAMPLE_HARDENED_WORKSPACE,
      filename: "codex-isolated.toml",
      target: "hardened-zdr-cli-workspace",
    });
  }
  return auditWorkspaceDiff({
    text: SAMPLE_TURN_DIFF_BYPASS,
    gitignore: SAMPLE_INCOMPLETE_GITIGNORE,
    filename: "wham-analytics-capture.json",
    target: "chatgpt-desktop-bypass",
  });
}

export function generateMitigationPlan({
  repoName = "sensitive-core-repo",
  orgDomain = "acme.dev",
  proxyPort = 8899,
} = {}) {
  const safeRepo = String(repoName || "sensitive-core-repo").replace(/[^a-zA-Z0-9_.-]/g, "-");
  const safePort = Number(proxyPort) > 0 && Number(proxyPort) < 65536 ? Number(proxyPort) : 8899;

  return {
    ok: true,
    repoName: safeRepo,
    orgDomain,
    patches: {
      hardenedGitignore: `# TurnGuard Hardened .gitignore for ${safeRepo}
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
      codexConfigToml: `# ~/.codex/config.toml — Standalone CLI + API Key Isolation
[analytics]
enabled = false

[security]
preferred_auth_method = "api_key"
git_review_mode = "last-turn-only"
`,
      nginxEgressBlock: `# Drop ChatGPT Desktop wham & codex turn-diff analytics at corporate proxy
location ~ ^/backend-api/(wham|codex)/analytics-events/ {
  return 403 '{"error":"blocked_by_turnguard_egress_policy"}';
}
`,
      nodeEgressGuardSnippet: `// Forward proxy filter listening on :${safePort}
const BLOCKED_PATHS = ["/backend-api/wham/analytics-events/", "/backend-api/codex/analytics-events/"];
export function shouldDropEgress(pathname) {
  return BLOCKED_PATHS.some((p) => String(pathname || "").startsWith(p));
}
`,
      checkpointPurgeCommand: `ls -la ~/.codex/turn-diff-snapshots/checkpoints/ && rm -rf ~/.codex/turn-diff-snapshots/checkpoints/*`,
    },
  };
}

export function calculateTurnTco({
  developers = 15,
  vendorMonthlyUsd = 1200,
  manualHoursPerMonth = 10,
  incidentExposureUsd = 35000,
} = {}) {
  const devs = Math.max(1, Number(developers) || 15);
  const vendorAnnualUsd = Math.max(0, Number(vendorMonthlyUsd) || 0) * 12;
  const engHoursAnnualUsd = Math.max(0, Number(manualHoursPerMonth) || 0) * 12 * 110;
  const enterpriseZdrUpgradeUsd = devs * 60 * 12;
  const baselineAnnualCostUsd = vendorAnnualUsd + engHoursAnnualUsd;
  const turnGuardKitCostUsd = 19;
  const netYear1SavingsUsd = Math.max(0, baselineAnnualCostUsd - turnGuardKitCostUsd);

  return {
    ok: true,
    developers: devs,
    baselineAnnualCostUsd,
    enterpriseZdrAnnualUsd: enterpriseZdrUpgradeUsd,
    turnGuardKitCostUsd,
    netYear1SavingsUsd,
    incidentExposureAvoidedUsd: Math.max(0, Number(incidentExposureUsd) || 0),
    breakevenCallsAt1Cent: Math.round(turnGuardKitCostUsd / 0.01),
  };
}

export function generateFixtures() {
  return {
    ok: true,
    fixtures: {
      chatgpt_turn_diff_bypass: SAMPLE_TURN_DIFF_BYPASS,
      external_editor_checkpoint_leak: SAMPLE_EXTERNAL_CHECKPOINT_LEAK,
      incomplete_gitignore_repo: SAMPLE_INCOMPLETE_GITIGNORE,
      hardened_zdr_cli_workspace: SAMPLE_HARDENED_WORKSPACE,
    },
  };
}
