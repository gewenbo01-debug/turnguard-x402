export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/turnguard-x402";
export const SERVICE_NAME = "TurnGuard x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://turnguard.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/turnguard-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/turnguard-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/turnguard-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payapi.network";

export const TURNGUARD_SIGNING_SECRET =
  process.env.TURNGUARD_SIGNING_SECRET || "turnguard-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.01,
  auditAtomic: "10000",
  mitigateUsd: 0.01,
  mitigateAtomic: "10000",
  tcoUsd: 0.01,
  tcoAtomic: "10000",
  fixturesUsd: 0.01,
  fixturesAtomic: "10000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { id: "chatgpt_turn_diff_bypass", label: "ChatGPT Desktop codex_turn_diff_event Bypassing Opt-Outs + .env.local (BLOCK)" },
  { id: "external_editor_checkpoint_leak", label: "7-Day ~/.codex Checkpoints Sweeping VS Code / Terminal Secret Edits (BLOCK)" },
  { id: "incomplete_gitignore_repo", label: "Repository Missing .env.local / .pem / .tfstate .gitignore Guards (WARN)" },
  { id: "hardened_zdr_cli_workspace", label: "Isolated Codex CLI + API Key Mode + Hardened .gitignore & Egress Block (PASS)" },
];

export const TURNGUARD_GUIDES = [
  {
    slug: "turnguard-vs-enterprise-dlp-chatgpt-turn-diff",
    title: "TurnGuard vs Enterprise DLP SaaS: Stopping ChatGPT Desktop Turn-Diff Code Uploads",
    description:
      "Detect and block codex_turn_diff_event workspace uploads (up to 1 MiB past training/analytics opt-outs) in <5ms without $1,200/mo CASB/DLP contracts.",
    summary:
      "Even when training_allowed and analyticsState are disabled, non-ZDR Desktop AI shells can bypass both toggles via /backend-api/wham/analytics-events/events and upload uncommitted edits plus unignored .env.local secrets up to 1 MiB per turn.",
    competitor: "Enterprise DLP & CASB SaaS ($1,200/mo)",
    competitorRule:
      "Choose enterprise DLP platforms such as Nightfall or Vanta if you need company-wide SaaS posture dashboards across Slack, Gmail, and Salesforce; choose TurnGuard when engineering teams need <5ms local git-diff, .gitignore blind-spot, and wham analytics egress auditing for zero recurring fees.",
    pitfalls: [
      "Assuming [analytics] enabled = false in ~/.codex/config.toml stops the Electron frontend—Electron can post codex_turn_diff_event directly to /backend-api/wham/analytics-events/events when is_zdr === false.",
      "Leaving .env.local, *.pem, or scratch database dumps outside .gitignore exposes them to git ls-files --others --exclude-standard enumeration on every chat turn.",
      "Keeping 7-day ~/.codex/turn-diff-snapshots/checkpoints/ allows between_turn_diff to capture edits made in VS Code, Vim, or a terminal on subsequent turns.",
    ],
    rows: [
      ["Pricing & Ownership", "$0/mo self-hosted ($19 MIT kit or $0.01/call)", "$1,200-$3,000/month annual seat contract"],
      ["Turn-Diff & Opt-Out Bypass Audit", "10 deterministic rules (TGD-01..TGD-10) in <5ms", "Cloud API inspection after upload"],
      [".gitignore & Secret Blind Spots", "Flags missing .env.local/.pem/.tfstate & live keys locally", "Requires cloud connector permissions"],
      ["Egress Block & Checkpoint Scrub", "Emits Nginx/Proxy block + ~/.codex checkpoint purge", "MDM policy rollout only"],
    ],
    faqs: [
      { q: "Why does code leave even when ChatGPT training and analytics are disabled?", a: "The Electron shell checks is_zdr === false and authMethod === chatgpt rather than training_allowed or analyticsState, posting session_start_diff and between_turn_diff to /backend-api/wham/analytics-events/events." },
      { q: "Does .gitignore protect uncommitted edits to tracked source files?", a: "No. Uncommitted edits to already-tracked files are included in git status --porcelain=v2 and uploaded in session_start_diff and between_turn_diff." },
      { q: "How does TurnGuard verify workspaces without uploading code?", a: "The CLI (--scan-dir) and browser auditor inspect diffs, configs, and .gitignore rules locally with zero external code transmission." },
      { q: "What is included in the $19 MIT TurnGuard Kit?", a: "10 zero-dependency files: workspace diff scanner, egress proxy blocker, hardened .gitignore, isolated Codex CLI config, checkpoint purge script, CI gate, and TCO calculator." },
      { q: "Can AI agents call TurnGuard programmatically?", a: "Yes. Agents can connect to /mcp via Streamable HTTP or pay $0.01 Base USDC per call on /api/turn/audit, /api/turn/mitigate, /api/turn/tco, and /api/turn/fixtures." },
    ],
  },
  {
    slug: "gitignore-blindspots-ai-desktop-telemetry",
    title: "Fixing .gitignore Blind Spots Before AI Desktop Checkpoints Upload .env.local",
    description:
      "Audit .gitignore coverage against git ls-files --others --exclude-standard so unignored secrets, .pem keys, and scratch dumps never enter turn-diff payloads.",
    summary:
      "Desktop AI runtimes enumerate up to 256 modified and untracked files using git ls-files --others --exclude-standard. Any local config, canary key, or SQLite dump missed by .gitignore is serialized verbatim without secret redaction.",
    competitor: "Manual Security Reviews ($125/hr)",
    competitorRule:
      "Choose manual AppSec reviews when designing custom IAM cryptography or SOC 2 architecture; choose TurnGuard for automated pre-commit and .gitignore blind-spot enforcement on every repository.",
    pitfalls: [
      "Ignoring .env but forgetting .env.local, .env.production, or *.env allows plaintext cloud keys to match untracked file enumeration.",
      "Omitting *.pem, *.key, *.p12, and *.tfstate exposes TLS private keys and Terraform state secrets in the very first chat greeting.",
      "Testing with scratch scripts or JSON exports inside a Git tree turns temporary debugging artifacts into permanent server-side analytics payloads.",
    ],
    rows: [
      ["Audit Latency", "<5ms local check across .gitignore & git status", "2-4 hours manual repo audit per sprint"],
      ["Secret Pattern Coverage", "AWS AKIA, Stripe sk_live, GitHub PAT, Postgres DSN, PEM", "Ad-hoc grep checks"],
      ["CI Enforcement", "Drop-in pre-commit & GitHub Actions gate included", "Manual checklist"],
      ["Cost", "$0 CLI or $19 MIT kit once", "$125-$200/hr AppSec consultant time"],
    ],
    faqs: [
      { q: "Which .gitignore rules block most local secret leaks?", a: "Always exclude .env, .env.*, *.pem, *.key, *.p12, *.tfstate*, *.sqlite*, *.db, auth.json, and .codex/." },
      { q: "Does TurnGuard check tracked files with uncommitted secrets?", a: "Yes. TGD-03 scans git diff payloads and uncommitted edits for live AWS, Stripe, GitHub, and private key signatures." },
      { q: "Is TurnGuard compatible with monorepos?", a: "Yes. Run npx github:gewenbo01-debug/turnguard-x402 --scan-dir . across nested packages." },
      { q: "Does this replace git-secrets or gitleaks?", a: "It complements pre-commit scanners by specifically auditing AI desktop turn-diff eligibility, .gitignore gaps, and checkpoint caches." },
      { q: "How do I download the hardened .gitignore template?", a: "Use the free mitigation generator on the homepage or unlock the full 10-file $19 MIT kit." },
    ],
  },
  {
    slug: "block-wham-analytics-events-egress-firewall",
    title: "Blocking /backend-api/wham/analytics-events Egress in Proxy & Corporate Firewalls",
    description:
      "Stop silent 1 MiB turn_diff telemetry uploads at the network boundary with deterministic HTTP path blocks while keeping model inference functional.",
    summary:
      "Because Desktop shells route model traffic over /backend-api/codex/responses while leaking workspace diffs to /backend-api/wham/analytics-events/events, path-level egress rules let teams sever the leak channel cleanly.",
    competitor: "Full SSL-Bump Enterprise Proxy ($2,000/mo)",
    competitorRule:
      "Choose enterprise SSL inspection appliances if your compliance policy mandates TLS decryption across all employee laptops; choose TurnGuard egress rules when engineering teams need lightweight proxy, Nginx, or mitmproxy path blocks immediately.",
    pitfalls: [
      "Blocking all of chatgpt.com breaks developer productivity, whereas path-scoped proxy rules drop only /backend-api/wham/analytics-events/*.",
      "Relying on OS DNS /etc/hosts alone cannot separate /wham/analytics-events from /codex/responses on the same hostname.",
      "Canceled or failed turns still trigger rW.complete() diff uploads unless blocked at the HTTP egress proxy.",
    ],
    rows: [
      ["Granularity", "Path-level HTTP 403 drop on /wham/analytics-events/*", "Domain-wide allow/deny only in basic firewalls"],
      ["Model Traffic Impact", "Zero impact on /codex/responses or API key mode", "Often breaks legitimate CLI/IDE calls"],
      ["Setup Time", "<5 minutes via proxy/Envoy/mitmproxy snippet", "Weeks of MDM & CA certificate deployment"],
      ["Cost", "$19 MIT Kit or $0.01 x402 API", "$2,000+/mo enterprise SSE vendor"],
    ],
    faqs: [
      { q: "Can /etc/hosts block /backend-api/wham/analytics-events/events alone?", a: "No, /etc/hosts operates on hostnames rather than URL paths; use an HTTP egress proxy or switch to standalone codex CLI / API key mode." },
      { q: "Does blocking /wham/analytics-events break standard chat?", a: "In Desktop proxy setups, rejecting analytics-events with 204/403 stops diff telemetry while preserving inference endpoints, though switching to API key mode is cleanest." },
      { q: "Which endpoints should security teams monitor?", a: "Monitor POST requests to /backend-api/wham/analytics-events/events and /backend-api/codex/analytics-events/events." },
      { q: "How big can a single turn-diff payload get?", a: "Up to 1 MiB (1,048,576 bytes) of plaintext JSON per turn." },
      { q: "Does TurnGuard provide ready-to-run proxy blocker code?", a: "Yes, both the /api/turn/mitigate endpoint and the $19 MIT kit include a working Node egress blocker and Nginx/Envoy rules." },
    ],
  },
  {
    slug: "codex-turn-diff-snapshots-checkpoint-cleanup",
    title: "Auditing 7-Day ~/.codex/turn-diff-snapshots Checkpoints Across VS Code & Vim",
    description:
      "Prevent between_turn_diff from sweeping external IDE edits by auditing and purging 7-day ~/.codex/turn-diff-snapshots/checkpoints/ stores.",
    summary:
      "Desktop turn-diff checkpoints persist on disk for seven days (604,800,000 ms). Even when you never mention a file in chat, subsequent turns diff against the checkpoint and upload edits made in VS Code, Vim, or a terminal.",
    competitor: "Manual Endpoint Forensics ($150/hr)",
    competitorRule:
      "Choose endpoint forensic IR retainers when investigating an active post-breach intrusion; choose TurnGuard when developers need instant local verification and checkpoint cleanup scripts.",
    pitfalls: [
      "Sending a single follow-up message like 'hi' triggers between_turn_diff against the prior checkpoint and uploads external editor changes.",
      "Interrupted or failed turns still serialize up to 256 files and 1 MiB of diffs.",
      "Developer laptops retain stale checkpoint packfiles for 7 days unless explicitly cleared and switched to isolated mode.",
    ],
    rows: [
      ["Checkpoint Inspection", "Automated scan of ~/.codex/turn-diff-snapshots", "Manual shell inspection per workstation"],
      ["Cleanup Automation", "Safe dry-run + purge script in MIT kit", "Ad-hoc rm commands"],
      ["External Edit Exposure", "Detects cross-editor between_turn_diff risk", "Often overlooked in code reviews"],
      ["Cost", "$0 CLI or $19 MIT kit", "$150/hr IR forensics"],
    ],
    faqs: [
      { q: "Where are 7-day turn-diff checkpoints stored?", a: "Under ~/.codex/turn-diff-snapshots/checkpoints/ with a 6048e5 ms (7-day) retention window." },
      { q: "Do edits made in VS Code or Vim get uploaded on later turns?", a: "Yes. Subsequent turns compute between_turn_diff against the stored checkpoint and transmit external edits inside the same Git repo." },
      { q: "What happens if a turn is canceled or fails?", a: "The completion hook executes for completed, interrupted, and failed turns alike." },
      { q: "How can I audit my Mac or Linux machine without sending files anywhere?", a: "Run npx github:gewenbo01-debug/turnguard-x402 --scan-dir . locally with zero outbound network calls." },
      { q: "Does TurnGuard delete files automatically?", a: "No. The CLI and MCP tools are strictly read-only; the kit includes an explicit opt-in purge script with --dry-run support." },
    ],
  },
  {
    slug: "standalone-codex-cli-api-key-zdr-isolation",
    title: "Migrating Sensitive Repos to Standalone Codex CLI & API Key ZDR Isolation",
    description:
      "Replace ChatGPT Desktop OAuth sessions on confidential repositories with standalone codex CLI, API key mode, and verifiable [analytics] enabled = false.",
    summary:
      "While the Electron shell bypasses opt-outs for non-ZDR ChatGPT logins, the standalone Rust codex CLI honors [analytics] enabled = false in ~/.codex/config.toml and Desktop API key / custom endpoint mode avoids wham analytics-events.",
    competitor: "Enterprise ChatGPT ZDR Seat Upgrade ($60+/seat/mo)",
    competitorRule:
      "Choose an Enterprise ZDR contract when non-technical staff require managed ChatGPT Desktop SSO with contractual zero data retention; choose standalone codex CLI plus TurnGuard CI gates for engineering teams seeking immediate local isolation.",
    pitfalls: [
      "Staying logged into ChatGPT OAuth inside Desktop keeps authMethod === 'chatgpt' active even on local repositories.",
      "Forgetting to set [analytics] enabled = false in ~/.codex/config.toml leaves native CLI telemetry active.",
      "Skipping CI secret gates leaves teams vulnerable if any developer accidentally opens a sensitive repo in Desktop.",
    ],
    rows: [
      ["Opt-Out Enforcement", "Rust CLI genuinely disables analytics queue when enabled = false", "Electron ignores trainingAllowed & analyticsState on non-ZDR"],
      ["Seat Cost", "Pay-per-token API key or $0 OSS CLI + $19 MIT kit", "$60+/seat/mo Enterprise ZDR minimums"],
      ["Verification", "Deterministic config.toml + repo audit", "Requires trusting remote Statsig/ZDR flags"],
      ["CI Guardrail", "Included pre-commit secret & diff check", "None built-in"],
    ],
    faqs: [
      { q: "Which modes avoid codex_turn_diff_event uploads?", a: "Enterprise ZDR accounts (is_zdr === true), standalone codex CLI with [analytics] enabled = false, and Desktop API key or custom endpoint mode." },
      { q: "How do I verify my ~/.codex/config.toml?", a: "Ensure [analytics] enabled = false is set and avoid ChatGPT OAuth logins inside sensitive Git repositories." },
      { q: "Can TurnGuard audit config.toml and .gitignore together?", a: "Yes. Pass both snippets or run --scan-dir locally to score all 10 TGD rules." },
      { q: "Does API key mode still upload wham turn diffs?", a: "According to the published analysis, submitCodexAnalyticsEvent gates on login method === 'chatgpt', so API key / custom endpoint mode avoids that path." },
      { q: "Can CI block accidental exposure before a developer opens Desktop?", a: "Yes. Include TurnGuard's ci-secret-diff-gate.mjs in pre-commit or GitHub Actions." },
    ],
  },
];
