/** Only these curated messages may reach the device-management screen. */
export const DEVICE_ERROR_MESSAGES = {
  temporary: "Something went wrong on our end. Please try again in a minute. If it keeps happening, contact QuiltButler@gmail.com.",
  device: "We couldn't release that device. Please choose a different device to free up. If none work, contact QuiltButler@gmail.com.",
  invalid: "We couldn't find a valid license key. Please contact QuiltButler@gmail.com for help.",
  configuration: "We can't manage your license right now. Please contact QuiltButler@gmail.com for help.",
  reactivation: "We freed up your old device, but couldn't activate this one. Tap Cancel, then enter your license key again. If that doesn't work, contact QuiltButler@gmail.com.",
  support: "We couldn't manage your license. Please contact QuiltButler@gmail.com for help.",
} as const;

export type DeviceErrorReason = keyof typeof DEVICE_ERROR_MESSAGES;

export function deviceErrorReason(status: number, stage: string, code = "", message = ""): DeviceErrorReason {
  const c = `${code} ${message}`.toLowerCase();
  if (/invalid[_ ]license|license[_ ]not[_ ]found|license[_ ]expired|license[_ ]cancelled|invalid.*license key/.test(c)) return "invalid";
  // The old device is already released here, so retrying the swap would fail on it:
  // every non-invalid failure at this stage sends the customer back to key entry.
  if (stage === "reactivate") return "reactivation";
  if (stage === "env" || status === 401 || status === 403) return "configuration";
  if (status >= 500 || status === 408 || status === 429 || stage === "catch") return "temporary";
  if (stage === "lookup-match") return "invalid";
  if (stage === "deactivate") return "device";
  return "support";
}

/** Ignore provider text, including legacy debug payloads, even on older servers. */
export function deviceErrorMessage(status: number, data: { reason?: string; debug?: { where?: string }; error?: string }, operation: "list" | "swap"): string {
  if (data.reason && Object.hasOwn(DEVICE_ERROR_MESSAGES, data.reason)) {
    return DEVICE_ERROR_MESSAGES[data.reason as DeviceErrorReason];
  }
  const stage = data.debug?.where || (status === 404 ? "lookup-match" : operation === "swap" ? "deactivate" : "lookup");
  return DEVICE_ERROR_MESSAGES[deviceErrorReason(status, stage)];
}

/** Provider diagnostics for server logs only: strips the given secrets and known secret fields. */
export function safeDiagnostic(text: string, ...secrets: string[]): string {
  let out = String(text ?? "");
  for (const secret of secrets) if (secret) out = out.split(secret).join("[redacted]");
  return out
    .replace(/("(?:secret_key|license_key|api_token|install_api_token)"\s*:\s*)"[^"\n]*"/g, '$1"[redacted]"')
    .slice(0, 600);
}
