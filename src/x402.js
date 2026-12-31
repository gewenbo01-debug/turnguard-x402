import {
  BASE_USDC_ADDRESS,
  FACILITATOR_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
} from "./config.js";
import { getSampleAudit } from "./turnEngine.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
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
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  bazaarMeta = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const method = bazaarMeta?.method || "POST";
  const queryParams = bazaarMeta?.queryParams || { scenario: "all" };
  const bodyParams = bazaarMeta?.bodyParams || {
    text: "codex_turn_diff_event authMethod=chatgpt is_zdr=false training_allowed=false",
    filename: "wham-event.json",
  };
  const requiredParams = bazaarMeta?.requiredParams || [];
  const sample = getSampleAudit("chatgpt_turn_diff_bypass");
  const outputExample = bazaarMeta?.outputExample || {
    ok: true,
    verdict: sample.verdict,
    privacyScore: sample.privacyScore,
    findingsCount: sample.findingsCount,
  };

  const inputInfo =
    method === "GET"
      ? { type: "http", method, queryParams }
      : { type: "http", method, bodyType: "json", body: bodyParams };

  const inputSchemaProps =
    method === "GET"
      ? {
          queryParams: {
            type: "object",
            properties: Object.fromEntries(Object.keys(queryParams).map((k) => [k, { type: "string" }])),
            required: requiredParams,
          },
        }
      : {
          bodyType: { type: "string", const: "json" },
          body: {
            type: "object",
            properties: Object.fromEntries(
              Object.entries(bodyParams).map(([k, v]) => [
                k,
                {
                  type: Array.isArray(v)
                    ? "array"
                    : typeof v === "boolean"
                    ? "boolean"
                    : typeof v === "number"
                    ? "number"
                    : typeof v === "object" && v !== null
                    ? "object"
                    : "string",
                },
              ])
            ),
            required: requiredParams,
          },
        };

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: bazaarMeta?.name || SERVICE_NAME,
        description,
        info: {
          input: inputInfo,
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: inputSchemaProps,
              required: method === "GET" ? ["queryParams"] : ["bodyType", "body"],
            },
          },
        },
      },
    },
    paymentPortal: PAYMENT_PORTAL,
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function buildCompactPaymentHeader(paymentRequiredBody) {
  return encodeBase64Json({
    x402Version: paymentRequiredBody.x402Version,
    resource: paymentRequiredBody.resource,
    accepts: paymentRequiredBody.accepts,
  });
}

export function extractPaymentHeader(req) {
  const headers = req?.headers || {};
  const sig = headers["payment-signature"] || headers["PAYMENT-SIGNATURE"];
  if (sig) return { headerName: "PAYMENT-SIGNATURE", raw: String(sig).trim() };
  const xpay = headers["x-payment"] || headers["X-PAYMENT"];
  if (xpay) return { headerName: "X-PAYMENT", raw: String(xpay).trim() };
  return null;
}

function normalizePaymentPayload(decoded) {
  if (!decoded || typeof decoded !== "object") return decoded;
  if (decoded.x402Version === 2 && decoded.accepted) return decoded;
  if (decoded.accepted && !decoded.x402Version) {
    return { x402Version: 2, ...decoded };
  }
  return decoded;
}

export async function verifyAndSettleX402({
  req,
  amountAtomic,
  resourceUrl,
  description,
  preVerifyFn = null,
  fetchFn = globalThis.fetch,
}) {
  const header = extractPaymentHeader(req);
  if (!header) {
    return { paid: false, reason: "Missing payment header" };
  }

  let decoded;
  try {
    decoded = JSON.parse(Buffer.from(header.raw, "base64").toString("utf8"));
  } catch {
    return { paid: false, reason: "Invalid base64 payment signature" };
  }

  if (typeof preVerifyFn === "function") {
    const pre = await preVerifyFn();
    if (!pre?.ok) {
      return { paid: false, precheckError: pre?.error || "Pre-settlement validation failed" };
    }
  }

  const paymentPayload = normalizePaymentPayload(decoded);
  const paymentRequirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });

  try {
    const verifyRes = await fetchFn(`${FACILITATOR_URL}/verify`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentPayload, paymentRequirements }),
    });
    const verifyJson = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyJson?.isValid) {
      return { paid: false, reason: verifyJson?.invalidReason || "Facilitator verification failed" };
    }

    const settleRes = await fetchFn(`${FACILITATOR_URL}/settle`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentPayload, paymentRequirements }),
    });
    const settleJson = await settleRes.json().catch(() => ({}));
    if (!settleRes.ok || !settleJson?.success) {
      return { paid: false, reason: settleJson?.errorReason || "Settlement failed" };
    }

    return {
      paid: true,
      settleData: settleJson,
      paymentResponseHeader: encodeBase64Json(settleJson),
    };
  } catch (err) {
    return { paid: false, reason: err?.message || "Facilitator unreachable" };
  }
}
