// Lists devices (installs) currently activated against a Freemius license.
// Uses product-scope Bearer token auth (FREEMIUS_API_TOKEN).
//
// Freemius does not expose `/licenses/{id}/installs.json`. Instead we:
//   1) Look up the license by key via `/licenses.json?search=...&enriched=true`
//      to get its numeric `id` and `user_id`.
//   2) List that user's installs via `/users/{user_id}/installs.json`.
//   3) Filter to installs whose `license_id` matches.

import { DEVICE_ERROR_MESSAGES, deviceErrorReason, safeDiagnostic } from "../src/lib/license-errors";

const PRODUCT_ID = "30617";
const FREEMIUS_API = "https://api.freemius.com";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

type DeviceSummary = {
  install_id: string;
  title: string;
  last_seen: string | null;
};

function jsonError(
  res: any,
  status: number,
  error: string,
  debug?: { status?: number; body?: string; where?: string },
  code?: string,
  providerMessage?: string,
) {
  const reason = deviceErrorReason(debug?.status ?? status, debug?.where || "request", code, providerMessage);
  // Diagnostics stay in the server log; the browser gets only a curated message.
  console.error("[license-devices]", { status, stage: debug?.where, code, note: error, detail: debug?.body });
  res.status(status).json({ ok: false, error: DEVICE_ERROR_MESSAGES[reason], reason });
}

function requestLicenseKey(req: any): string {
  try {
    const body = typeof req?.body === "string" ? JSON.parse(req.body || "{}") : (req?.body ?? {});
    return String(body.licenseKey ?? "").trim();
  } catch { return ""; }
}

async function freemiusGet(token: string, path: string) {
  const url = `${FREEMIUS_API}/v1/products/${PRODUCT_ID}${path}`;
  const r = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });
  const text = await r.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  return { status: r.status, text, json };
}

export default async function handler(req: any, res: any) {
  try {
    for (const [k, v] of Object.entries(CORS_HEADERS)) res.setHeader(k, v);
    if (req.method === "OPTIONS") { res.status(204).end(); return; }
    if (req.method !== "POST") { jsonError(res, 405, "Method not allowed"); return; }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body ?? {});
    const licenseKey = String(body.licenseKey ?? "").trim();
    if (!licenseKey) { jsonError(res, 400, "License key is required."); return; }

    const token = process.env.FREEMIUS_API_TOKEN?.trim();
    if (!token) {
      jsonError(res, 500, "License server is not configured.", {
        status: 500, body: "FREEMIUS_API_TOKEN missing", where: "env",
      });
      return;
    }

    // 1) Resolve license -> id, user_id. `enriched=true` includes user info.
    const lookup = await freemiusGet(
      token,
      `/licenses.json?search=${encodeURIComponent(licenseKey)}&enriched=true&count=10`,
    );
    if (lookup.status >= 400) {
      jsonError(res, lookup.status, "We couldn't load your devices. Please try again.", {
        status: lookup.status,
        body: safeDiagnostic(`[licenses.json] ${lookup.text}`, licenseKey, token),
        where: "lookup",
      }, lookup.json?.error?.code, lookup.json?.error?.message);
      return;
    }

    const licenses: any[] = Array.isArray(lookup.json?.licenses) ? lookup.json.licenses : [];
    const match =
      licenses.find((l) => l?.secret_key === licenseKey) ??
      licenses.find((l) => l?.license_key === licenseKey) ??
      (licenses.length === 1 ? licenses[0] : null);

    if (!match?.id) {
      jsonError(res, 404, "We couldn't find that license key.", {
        status: 200,
        body: `licenses returned=${licenses.length}`,
        where: "lookup-match",
      });
      return;
    }

    const licenseId = String(match.id);
    const userId = String(match.user_id ?? match.user?.id ?? "");
    if (!userId) {
      jsonError(res, 500, "We couldn't load your devices. Please try again.", {
        // Not an outage: retrying cannot add the missing owner, so this reads as "support".
        status: 200,
        body: `license missing user_id; keys=${Object.keys(match).join(",")}`,
        where: "lookup-user",
      });
      return;
    }

    // 2) List the owning user's installs and filter to this license.
    const installs = await freemiusGet(
      token,
      `/users/${encodeURIComponent(userId)}/installs.json?count=50`,
    );
    if (installs.status >= 400) {
      jsonError(res, installs.status, "We couldn't load your devices. Please try again.", {
        status: installs.status,
        body: safeDiagnostic(`[users/${userId}/installs.json] ${installs.text}`, licenseKey, token),
        where: "user-installs",
      }, installs.json?.error?.code, installs.json?.error?.message);
      return;
    }

    const list: any[] = Array.isArray(installs.json?.installs) ? installs.json.installs : [];
    const forLicense = list.filter((i) => String(i?.license_id ?? "") === licenseId);
    const devices: DeviceSummary[] = forLicense.map((i) => ({
      install_id: String(i.id),
      title: String(i.title || i.url || "Unknown device"),
      last_seen: i.last_seen_at || i.updated || i.created || null,
    }));

    res.status(200).json({ ok: true, devices });
  } catch (err: any) {
    try {
      const detail = err instanceof Error ? `${err.name}: ${err.message} | ${(err.stack || "").slice(0, 300)}` : "Unknown error";
      jsonError(res, 500, "Unexpected device-list error", {
        status: 500,
        body: safeDiagnostic(detail, requestLicenseKey(req), process.env.FREEMIUS_API_TOKEN?.trim() ?? ""),
        where: "catch",
      });
    } catch { /* last resort */ }
  }
}
