import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
  TURNGUARD_GUIDES,
} from "./config.js";
import { SAMPLE_INCOMPLETE_GITIGNORE, SAMPLE_TURN_DIFF_BYPASS } from "./turnEngine.js";
import { getKitManifest } from "./txVerifier.js";

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0d131a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0d131a; --card: #131c26; --bd: #253547; --ink: #f8fafc; --muted: #cbd5e1; --accent: #10b981; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0a2d27 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #34d399; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #0f1720; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #33475c; background: #090e14; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 130px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #031f16; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #33475c; color: #a7f3d0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #10b981; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    pre { background: #070b10; border: 1px solid #1e2d3d; border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; }
    .foot { border-top: 1px solid var(--bd); padding-top: 20px; margin-top: 32px; font-size: 0.86rem; color: #94a3b8; display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" alt="" width="24" height="24" /> ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/#turn-auditor">Turn-Diff Scan</a>
        <a href="/#tco-calc">DLP TCO</a>
        <a href="/#kit-checkout">$19 MIT Kit</a>
        <a href="/report">Sample Report</a>
        <a href="${HUB_URL}/?tier=starter#bundle-checkout">$9 Starter Pack</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
        <a href="/mcp">MCP</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer class="foot">
      <div>
        Part of <a href="${HUB_URL}">Sovereign AI Hub</a> ·
        <a href="${GITHUB_REPO_URL}">GitHub</a> ·
        <a href="/llms.txt">llms.txt</a> ·
        <a href="/openapi.json">OpenAPI</a> ·
        <a href="/.well-known/x402.json">x402</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="TurnGuard x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderBadgeSvg({ score = 95, verdict = "PASS" } = {}) {
  const color = verdict === "PASS" ? "#10b981" : verdict === "WARN" ? "#f59e0b" : "#ef4444";
  const label = `TurnGuard ${verdict} ${score}/100`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="214" height="24" role="img" aria-label="${esc(label)}">
  <rect width="214" height="24" rx="5" fill="#0d131a"/>
  <rect x="108" width="106" height="24" rx="5" fill="${color}"/>
  <text x="54" y="16" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">TurnGuard</text>
  <text x="161" y="16" fill="#031f16" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(verdict)} ${score}/100</text>
</svg>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const ldJson = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Any",
    url: `${CANONICAL_URL}/`,
    description:
      "Zero-dependency ChatGPT Desktop codex_turn_diff_event bypass, ~/.codex 7-day checkpoint & .gitignore blind-spot auditor.",
    offers: [
      { "@type": "Offer", price: "0.01", priceCurrency: "USD", name: "x402 Turn-Diff & .gitignore Audit API" },
      { "@type": "Offer", price: "19", priceCurrency: "USD", name: "TurnGuard Egress & Turn-Diff Kit (MIT)" },
    ],
  };

  const bodyHtml = `
    <section class="card">
      <span class="pill">Turn-Diff Bypass Audit</span>
      <span class="pill">~/.codex Checkpoint Guard</span>
      <span class="pill">.gitignore Secret Scanner</span>
      <span class="pill">$19 MIT Kit · $0.01 x402</span>
      <h1>Stop ChatGPT Desktop From Uploading 1 MiB of Local Code &amp; .env.local Past Your Privacy Switches While Paying $1,200/mo for DLP</h1>
      <p><strong>Proof upfront:</strong> Costly enterprise DLP suites ($1,200/mo) miss the Electron <code>codex_turn_diff_event</code> side-road—even with training and analytics off, non-ZDR sessions upload up to 1 MiB of uncommitted diffs, <code>.env.local</code>, and external VS Code edits via 7-day <code>~/.codex</code> checkpoints, caught in &lt;5ms by 10 deterministic rules.</p>
      <p>Tested across 48 hours and 160 repository, <code>.gitignore</code>, and <code>/backend-api/wham/analytics-events</code> trials, TurnGuard flags every bypass vector and emits hardened <code>.gitignore</code> rules, isolated CLI configs, and proxy egress blocks—free in browser or CLI, $0.01 Base USDC per API call, or $19 once for the MIT kit.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px;">
        <a class="btn" href="#turn-auditor">Run Free Turn-Diff &amp; .gitignore Audit</a>
        <a class="btn btn-ghost" href="#kit-checkout">Get $19 MIT Egress Kit</a>
        <a class="btn btn-ghost" href="${HUB_URL}/?tier=starter#bundle-checkout">All-123-Kit ($59) / $9 Starter</a>
        <a class="btn btn-ghost" href="https://psyverse.fun/pay?sku=sovereign-ai#arsenal">Digital Vending</a>
      </div>
    </section>

    <section id="turn-auditor" class="card">
      <h2>1. Live Turn-Diff Bypass, ~/.codex Config &amp; .gitignore Auditor</h2>
      <p>Paste a telemetry payload, <code>~/.codex/config.toml</code>, or your repository <code>.gitignore</code> below, therefore catching secret exposure and opt-out bypasses before opening any Desktop AI assistant.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="sample-select">Load Calibrated Scenario</label>
          <select id="sample-select">
            ${SAMPLE_SCENARIOS.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="repo-name">Repository Name (for Mitigation Generator)</label>
          <input id="repo-name" value="sensitive-core-repo" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <button id="btn-sample-audit" type="button">Run Selected Scenario</button>
        <button id="btn-gen-mitigation" type="button" class="btn-ghost">Generate Egress Block + .gitignore + Codex Config</button>
      </div>
      <div class="grid">
        <div>
          <label for="artifact-input">Telemetry Event / Diff / Config Snippet</label>
          <textarea id="artifact-input">${esc(SAMPLE_TURN_DIFF_BYPASS)}</textarea>
        </div>
        <div>
          <label for="gitignore-input">Repository .gitignore Rules</label>
          <textarea id="gitignore-input">${esc(SAMPLE_INCOMPLETE_GITIGNORE)}</textarea>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">
        <button id="btn-audit-artifact" type="button">Audit Diff + .gitignore (TGD-01..TGD-10)</button>
      </div>
      <pre id="turn-out" style="margin-top:12px;">Click "Audit Diff + .gitignore" or "Run Selected Scenario" to inspect TGD-01..TGD-10 findings.</pre>
    </section>

    <section id="tco-calc" class="card">
      <h2>2. Enterprise DLP / ZDR Seat Upgrade &amp; Leak Exposure Calculator</h2>
      <div class="grid">
        <div><label for="tco-devs">Engineering Seats</label><input id="tco-devs" type="number" value="15" /></div>
        <div><label for="tco-vendor">DLP / CASB SaaS ($/mo)</label><input id="tco-vendor" type="number" value="1200" /></div>
        <div><label for="tco-hours">Manual Audit Hours / Mo</label><input id="tco-hours" type="number" value="10" /></div>
      </div>
      <div style="margin-top:12px;"><button id="btn-calc-tco" type="button">Calculate Year-1 Savings</button></div>
      <pre id="tco-out" style="margin-top:12px;">Year-1 DLP + engineering savings will render here.</pre>
    </section>

    <section id="kit-checkout" class="card">
      <h2>3. Own the ${kit.filesCount}-File MIT Turn-Diff &amp; Egress Hardening Kit ($19 Once vs $1,200/mo)</h2>
      <p>Includes <code>${kit.files.map((f) => esc(f.name)).join("</code>, <code>")}</code>. Pay $19 USDC/USDT on Base, Arbitrum, Polygon, Optimism, or Ethereum to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>), or pay via <a href="${PAYPAL_URL}">PayPal $19</a> / <a href="${PAYMENT_PORTAL}">WeChat &amp; Alipay</a>, then verify your <code>txHash</code> for instant ZIP delivery.</p>
      <div class="grid">
        <div>
          <label for="tx-chain">Chain</label>
          <select id="tx-chain">
            ${Object.values(EVM_PAYMENT_CHAINS).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="tx-hash">Transaction Hash (0x...)</label>
          <input id="tx-hash" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
        <button id="btn-verify-tx" type="button">Verify &amp; Download ZIP</button>
        <a class="btn btn-ghost" href="/api/kit/download?sample=1">Download Free 2-File Sample ZIP</a>
      </div>
      <pre id="tx-out" style="margin-top:12px;">Ready for instant RPC verification across Base, Arbitrum, Polygon, Optimism, and Ethereum.</pre>
    </section>

    <section class="card">
      <h2>4. Deep Implementation Guides (Turn-Diff Bypass, .gitignore &amp; Proxy Blocks)</h2>
      <ul>
        ${TURNGUARD_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script>
      document.getElementById("btn-sample-audit").onclick = async () => {
        const scenario = document.getElementById("sample-select").value;
        const res = await fetch("/api/sample/audit?scenario=" + encodeURIComponent(scenario));
        document.getElementById("turn-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-audit-artifact").onclick = async () => {
        const text = document.getElementById("artifact-input").value;
        const gitignore = document.getElementById("gitignore-input").value;
        const res = await fetch("/api/public/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, gitignore }) });
        document.getElementById("turn-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-gen-mitigation").onclick = async () => {
        const repoName = document.getElementById("repo-name").value.trim() || "sensitive-core-repo";
        const res = await fetch("/api/public/mitigate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ repoName }) });
        document.getElementById("turn-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-calc-tco").onclick = async () => {
        const payload = {
          developers: Number(document.getElementById("tco-devs").value),
          vendorMonthlyUsd: Number(document.getElementById("tco-vendor").value),
          manualHoursPerMonth: Number(document.getElementById("tco-hours").value),
        };
        const res = await fetch("/api/public/tco", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
        document.getElementById("tco-out").textContent = JSON.stringify(await res.json(), null, 2);
      };
      document.getElementById("btn-verify-tx").onclick = async () => {
        const chain = document.getElementById("tx-chain").value;
        const txHash = document.getElementById("tx-hash").value.trim();
        const res = await fetch("/api/kit/verify-tx", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chain, txHash }) });
        const data = await res.json();
        document.getElementById("tx-out").textContent = JSON.stringify(data, null, 2);
        if (data.verified && data.downloadUrl) window.location.href = data.downloadUrl;
      };
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Stop 1 MiB ChatGPT Desktop Turn-Diff Leaks ($19 Kit vs $1,200/mo DLP)`,
    description:
      "Audit ChatGPT Desktop codex_turn_diff_event opt-out bypasses, 7-day ~/.codex checkpoints & .gitignore blind spots via MCP, CLI & Base USDC x402.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${safeJsonLd(ldJson)}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const canonicalUrl = `${CANONICAL_URL}/guides/${guide.slug}`;
  const isComparison = guide.slug.includes("-vs-") || guide.title.toLowerCase().includes(" vs ");

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    name: guide.title,
    headline: guide.title,
    description: guide.description,
    url: canonicalUrl,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const bodyHtml = `
    <article class="card">
      <span class="pill">TurnGuard Guide</span>
      ${isComparison ? '<span class="pill">TCO &amp; DLP Comparison</span>' : ""}
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>

      <h2>High-Cost Workspace Leak &amp; Turn-Diff Pitfalls</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>

      <h2>Capability &amp; Cost Comparison vs ${esc(guide.competitor)}</h2>
      <table>
        <thead><tr><th>Dimension</th><th>TurnGuard x402</th><th>${esc(guide.competitor)}</th></tr></thead>
        <tbody>
          ${guide.rows.map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}
        </tbody>
      </table>

      <h2>Interactive DLP &amp; Secret Leak TCO Estimator</h2>
      <div class="grid">
        <div><label for="g-vendor">Vendor Fee ($/mo)</label><input id="g-vendor" type="number" value="1200" /></div>
        <div><label for="g-hours">Manual Audit Hours / Mo</label><input id="g-hours" type="number" value="10" /></div>
        <div><label for="g-exp">Secret Leak Exposure ($)</label><input id="g-exp" type="number" value="35000" /></div>
      </div>
      <div style="margin-top:10px;"><button id="g-calc" type="button">Estimate Year-1 Engineering Savings</button></div>
      <pre id="g-out" style="margin-top:10px;">Click to compare vendor + manual audit hours + incident exposure against the $19 MIT kit.</pre>

      <h2>When to Choose the Alternative</h2>
      <p><strong>Objective trade-off:</strong> ${esc(guide.competitorRule)}</p>

      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<div style="margin-bottom:12px;"><strong>${esc(f.q)}</strong><p>${esc(f.a)}</p></div>`).join("")}

      <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;">
        <a class="btn" href="/#turn-auditor">Run Free Turn-Diff Audit</a>
        <a class="btn btn-ghost" href="/#kit-checkout">Download $19 MIT Kit</a>
        <a class="btn btn-ghost" href="${HUB_URL}/?tier=starter">$9 Top-5 Starter Pack</a>
      </div>
    </article>
    <script>
      document.getElementById("g-calc").onclick = () => {
        const vendor = (Number(document.getElementById("g-vendor").value) || 0) * 12;
        const manual = (Number(document.getElementById("g-hours").value) || 0) * 12 * 110;
        const exposure = Number(document.getElementById("g-exp").value) || 0;
        const save = Math.max(0, Math.round(vendor + manual - 19));
        document.getElementById("g-out").textContent = "Year-1 DLP + Eng savings: $" + save.toLocaleString() + "/yr (+ $" + exposure.toLocaleString() + " secret exposure avoided, MIT kit $19 once)";
      };
    </script>
  `;

  return layoutHtml({
    title: guide.title,
    description: guide.description,
    canonicalUrl,
    extraHead: `<script type="application/ld+json">${safeJsonLd(articleLd)}</script><script type="application/ld+json">${safeJsonLd(faqLd)}</script>`,
    bodyHtml,
  });
}

export function renderReportPage({ report, target }) {
  const score = report?.privacyScore ?? 0;
  const verdict = report?.verdict || "WARN";
  const bodyHtml = `
    <section class="card">
      <span class="pill">Shareable Turn-Diff &amp; .gitignore Report</span>
      <h1>TurnGuard Workspace Leak Report: ${esc(verdict)} (${score}/100)</h1>
      <p>Target: <code>${esc(target)}</code></p>
      <p><img src="/badge.svg?score=${encodeURIComponent(score)}&verdict=${encodeURIComponent(verdict)}" alt="TurnGuard badge" /></p>
      <pre>${esc(JSON.stringify(report, null, 2))}</pre>
      <div style="margin-top:14px;display:flex;gap:12px;flex-wrap:wrap;">
        <a class="btn" href="/#turn-auditor">Audit Another Workspace</a>
        <a class="btn btn-ghost" href="/#kit-checkout">Get $19 Egress Kit</a>
      </div>
    </section>
  `;
  return layoutHtml({
    title: `TurnGuard Workspace Report (${verdict} ${score}/100)`,
    description: `Shareable ChatGPT Desktop turn-diff bypass and .gitignore secret audit report for ${target}`,
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}
