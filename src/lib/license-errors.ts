/** Only these curated messages may reach the device-management screen. */
export const DEVICE_ERROR_MESSAGES = {
  temporary: "Something went wrong on our end. Please try again in a minute. If it keeps happening, contact QuiltButler@gmail.com.",
  device: "We couldn't release that device. Please choose a different device to free up. If none work, contact QuiltButler@gmail.com.",
  invalid: "We couldn't find a valid license key. Please contact QuiltButler@gmail.com for help.",
  configuration: "We can't manage your license right now. Please contact QuiltButler@gmail.com for help.",
  reactivation: "We freed up your old device, but couldn't activate this one. Please contact QuiltButler@gmail.com for help.",
  support: "We couldn't manage your license. Please contact QuiltButler@gmail.com for help.",
} as const;

export type DeviceErrorReason = keyof typeof DEVICE_ERROR_MESSAGES;

export function deviceErrorReason(status: number, stage: string, code = "", message = ""): DeviceErrorReason {
  const c = `${code} ${message}`.toLowerCase();
  if (/invalid[_ ]license|license[_ ]not[_ ]found|license[_ ]expired|license[_ ]cancelled|invalid.*license key/.test(c)) return "invalid";
  if (stage === "env" || status === 401 || status === 403) return "configuration";
  if (status >= 500 || status === 408 || status === 429 || stage === "catch") return "temporary";
  if (stage === "lookup-match") return "invalid";
  if (stage === "deactivate") return "device";
  if (stage === "reactivate") return "reactivation";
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
