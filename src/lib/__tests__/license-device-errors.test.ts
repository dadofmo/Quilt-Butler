import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEVICE_ERROR_MESSAGES, deviceErrorMessage, deviceErrorReason, safeDiagnostic } from "../license-errors";
import { listLicenseDevices, swapLicenseDevice } from "../license";
import devices from "../../../api/license-devices";
import deactivate from "../../../api/license-deactivate";
import activate from "../../../api/license-activate";

const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const request = { method: "POST", body: { licenseKey: "test-license", installId: "old-device", uid: "test-current-device" } };
function serverResponse() {
  const res: any = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn(), end: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}
beforeEach(() => {
  vi.stubEnv("FREEMIUS_API_TOKEN", "test-server-token");
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("device error causes", () => {
  it.each([500, 502, 503, 408, 429])("treats HTTP %s as temporary, not a device failure", status => {
    expect(deviceErrorReason(status, "deactivate")).toBe("temporary");
  });
  it("suggests a different device for a device-specific failure", () => {
    expect(deviceErrorReason(404, "deactivate", "install_not_found")).toBe("device");
    expect(DEVICE_ERROR_MESSAGES.device).toContain("different device");
  });
  it.each(["invalid", "configuration", "support"] as const)("gives support without retry advice for %s", reason => {
    expect(DEVICE_ERROR_MESSAGES[reason]).toContain("QuiltButler@gmail.com");
    expect(DEVICE_ERROR_MESSAGES[reason]).not.toMatch(/try again|in a minute|different device/i);
  });
  it("recognizes invalid license errors before HTTP auth errors", () => {
    expect(deviceErrorReason(403, "reactivate", "invalid_license_key")).toBe("invalid");
  });
  it("recognizes missing configuration before temporary HTTP errors", () => {
    expect(deviceErrorReason(500, "env")).toBe("configuration");
  });
});

describe("device-management client", () => {
  it.each(["swap"] as const)("never exposes legacy debug or provider text in %s errors", async operation => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ ok: false, error: "[debug: secret provider failure]", debug: { body: "private detail" } }, 500)));
    const result = await swapLicenseDevice("test-license", "old-device");
    expect(result).toEqual({ ok: false, error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it.each(["swap"] as const)("hides network exceptions in %s", async operation => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("private network detail")));
    const result = await swapLicenseDevice("test-license", "old-device");
    expect(result).toEqual({ ok: false, error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it.each(["temporary", "device", "invalid", "configuration", "reactivation", "support"] as const)("uses curated %s message", reason => {
    expect(deviceErrorMessage(500, { reason, error: "private text" }, "swap")).toBe(DEVICE_ERROR_MESSAGES[reason]);
  });
  it("keeps successful swaps unlocking the current device", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ ok: true })));
    expect(await swapLicenseDevice("test-license", "old-device")).toEqual({ ok: true });
    expect(JSON.parse(localStorage.getItem("qb_license_v1")!).unlocked).toBe(true);
  });
});

describe("device-release server", () => {
  function mockLookup() {
    return vi.fn().mockResolvedValueOnce(response({ licenses: [{ id: 1, secret_key: "test-license" }] }));
  }
  it("logs configuration diagnostics without returning debug", async () => {
    vi.stubEnv("FREEMIUS_API_TOKEN", "");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "configuration", error: DEVICE_ERROR_MESSAGES.configuration });
    expect(console.error).toHaveBeenCalledWith("[license-deactivate]", expect.objectContaining({ stage: "env", detail: "FREEMIUS_API_TOKEN missing" }));
    expect(fetch).not.toHaveBeenCalled();
  });
  it("invalid license lookup asks for support without attempting deletion", async () => {
    const fetch = vi.fn().mockResolvedValue(response({ licenses: [] })); vi.stubGlobal("fetch", fetch);
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "invalid", error: DEVICE_ERROR_MESSAGES.invalid });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each([[503, "temporary"], [404, "device"], [401, "configuration"], [200, "device"]] as const)("classifies release HTTP %s as %s", async (status, reason) => {
    const fetch = mockLookup().mockResolvedValueOnce(response({ error: { code: "install_unavailable", message: "private provider message" } }, status)); vi.stubGlobal("fetch", fetch);
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason, error: DEVICE_ERROR_MESSAGES[reason] });
    expect(console.error).toHaveBeenCalledWith("[license-deactivate]", expect.objectContaining({ stage: "deactivate", code: "install_unavailable" }));
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("connection drops give the temporary message", async () => {
    vi.stubGlobal("fetch", mockLookup().mockRejectedValueOnce(new TypeError("private network failure")));
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "temporary", error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it("invalid license during reactivation asks for support", async () => {
    vi.stubGlobal("fetch", mockLookup().mockResolvedValueOnce(response({})).mockResolvedValueOnce(response({ error: { code: "invalid_license_key", message: "private text" } }, 403)));
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "invalid", error: DEVICE_ERROR_MESSAGES.invalid });
  });
  it("successful swap retains success metadata", async () => {
    vi.stubGlobal("fetch", mockLookup().mockResolvedValueOnce(response({})).mockResolvedValueOnce(response({ install_id: "current-device" })));
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, install_id: "current-device" }));
  });
});

it("preserves the activation server request and success response", async () => {
  const fetch = vi.fn().mockResolvedValue(response({ install_id: "current-device", license_plan_name: "Lifetime", user: { email: "test@example.invalid" } }));
  vi.stubGlobal("fetch", fetch);
  const res = serverResponse(); await activate(request, res);
  expect(fetch).toHaveBeenCalledWith("https://api.freemius.com/v1/products/30617/licenses/activate.json", expect.objectContaining({ method: "POST", body: JSON.stringify({ license_key: "test-license", uid: "test-current-device", title: "Quilt Butler (Web)" }) }));
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true, install_id: "current-device", plan_name: "Lifetime" }));
});

describe("reactivation failure after the old device was released", () => {
  it("asks for the license key again first and support second", () => {
    const text = DEVICE_ERROR_MESSAGES.reactivation;
    expect(text).toMatch(/enter your license key again/i);
    expect(text.indexOf("license key again")).toBeLessThan(text.indexOf("QuiltButler@gmail.com"));
    expect(text).not.toMatch(/try again in a minute|different device/i);
  });
  it.each([400, 401, 403, 408, 429, 500, 502, 503, 504])("never suggests retrying the swap for HTTP %s", status => {
    expect(deviceErrorReason(status, "reactivate")).toBe("reactivation");
  });
  it("keeps an invalid license at this stage support-only", () => {
    expect(deviceErrorReason(500, "reactivate", "invalid_license_key")).toBe("invalid");
    expect(DEVICE_ERROR_MESSAGES.invalid).not.toMatch(/license key again|try again/i);
  });
  const released = () => vi.fn()
    .mockResolvedValueOnce(response({ licenses: [{ id: 1, secret_key: "test-license" }] }))
    .mockResolvedValueOnce(response({}));
  it("a provider outage while activating sends the customer back to key entry", async () => {
    const fetch = released().mockResolvedValueOnce(response({ error: { code: "internal", message: "private text" } }, 503)); vi.stubGlobal("fetch", fetch);
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "reactivation", error: DEVICE_ERROR_MESSAGES.reactivation });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it("a dropped connection while activating sends the customer back to key entry", async () => {
    vi.stubGlobal("fetch", released().mockRejectedValueOnce(new TypeError("fetch failed for test-license")));
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "reactivation", error: DEVICE_ERROR_MESSAGES.reactivation });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("test-license");
  });
  it("a dropped connection before the release is still temporary", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("fetch failed")));
    const res = serverResponse(); await deactivate(request, res);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: "temporary", error: DEVICE_ERROR_MESSAGES.temporary });
  });
});

describe("device-list server", () => {
  const listRequest = { method: "POST", body: { licenseKey: "test-license" } };
  const lookupOk = () => vi.fn().mockResolvedValueOnce(response({ licenses: [{ id: 1, user_id: 7, secret_key: "test-license" }] }));
  const sent = (res: any) => res.json.mock.calls[0][0];
  const logged = () => JSON.stringify(vi.mocked(console.error).mock.calls);
  it("returns the same device list on success", async () => {
    const fetch = lookupOk().mockResolvedValueOnce(response({ installs: [
      { id: 11, license_id: 1, title: "Phone", last_seen_at: "2026-12-01" },
      { id: 12, license_id: 2, title: "Other license" },
    ] })); vi.stubGlobal("fetch", fetch);
    const res = serverResponse(); await devices(listRequest, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(sent(res)).toEqual({ ok: true, devices: [{ install_id: "11", title: "Phone", last_seen: "2026-12-01" }] });
    expect(fetch.mock.calls.map(c => c[0])).toEqual([
      "https://api.freemius.com/v1/products/30617/licenses.json?search=test-license&enriched=true&count=10",
      "https://api.freemius.com/v1/products/30617/users/7/installs.json?count=50",
    ]);
    expect(console.error).not.toHaveBeenCalled();
  });
  it("missing configuration asks for support and logs the cause", async () => {
    vi.stubEnv("FREEMIUS_API_TOKEN", "");
    const res = serverResponse(); await devices(listRequest, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(sent(res)).toEqual({ ok: false, reason: "configuration", error: DEVICE_ERROR_MESSAGES.configuration });
    expect(console.error).toHaveBeenCalledWith("[license-devices]", expect.objectContaining({ stage: "env", detail: "FREEMIUS_API_TOKEN missing" }));
  });
  it.each([[503, "temporary"], [429, "temporary"], [401, "configuration"], [400, "support"]] as const)("classifies a license lookup HTTP %s as %s", async (status, reason) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ error: { message: "provider text test-license test-server-token", secret_key: "sk_other" } }, status)));
    const res = serverResponse(); await devices(listRequest, res);
    expect(res.status).toHaveBeenCalledWith(status);
    expect(sent(res)).toEqual({ ok: false, reason, error: DEVICE_ERROR_MESSAGES[reason] });
    expect(logged()).toContain("provider text");
    expect(logged()).not.toMatch(/test-license|test-server-token|sk_other/);
  });
  it("an unknown license key asks for support", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ licenses: [] })));
    const res = serverResponse(); await devices(listRequest, res);
    expect(sent(res)).toEqual({ ok: false, reason: "invalid", error: DEVICE_ERROR_MESSAGES.invalid });
  });
  it("a provider outage while listing installs is temporary", async () => {
    vi.stubGlobal("fetch", lookupOk().mockResolvedValueOnce(response({ error: { message: "down" } }, 502)));
    const res = serverResponse(); await devices(listRequest, res);
    expect(sent(res)).toEqual({ ok: false, reason: "temporary", error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it("a license with no owner asks for support, not a retry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ licenses: [{ id: 1, secret_key: "test-license" }] })));
    const res = serverResponse(); await devices(listRequest, res);
    expect(sent(res)).toEqual({ ok: false, reason: "support", error: DEVICE_ERROR_MESSAGES.support });
  });
  it("a crash sends no stack or debug text to the browser and logs it redacted", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed for test-license with test-server-token")));
    const res = serverResponse(); await devices(listRequest, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(sent(res)).toEqual({ ok: false, reason: "temporary", error: DEVICE_ERROR_MESSAGES.temporary });
    expect(logged()).toContain("TypeError: fetch failed");
    expect(logged()).not.toMatch(/test-license|test-server-token/);
  });
});

describe("device-list client", () => {
  it("hides legacy debug and provider text", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ ok: false, error: "provider text", debug: { status: 500, body: "private detail | stack", where: "catch" } }, 500)));
    expect(await listLicenseDevices("test-license")).toEqual({ ok: false, error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it("hides network exceptions", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("private network detail")));
    expect(await listLicenseDevices("test-license")).toEqual({ ok: false, error: DEVICE_ERROR_MESSAGES.temporary });
  });
  it.each(["temporary", "invalid", "configuration", "support"] as const)("shows the curated %s message", async reason => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ ok: false, reason, error: "ignored" }, 500)));
    expect(await listLicenseDevices("test-license")).toEqual({ ok: false, error: DEVICE_ERROR_MESSAGES[reason] });
  });
  it("keeps the request and the successful list unchanged", async () => {
    const list = [{ install_id: "11", title: "Phone", last_seen: null }];
    const fetch = vi.fn().mockResolvedValue(response({ ok: true, devices: list })); vi.stubGlobal("fetch", fetch);
    expect(await listLicenseDevices(" test-license ")).toEqual({ ok: true, devices: list });
    expect(fetch).toHaveBeenCalledWith("/api/license-devices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ licenseKey: "test-license" }) });
  });
});

it("safeDiagnostic ignores empty secrets and redacts secret fields", () => {
  expect(safeDiagnostic('{"secret_key":"abc","x":"key-1"}', "", "key-1")).toBe('{"secret_key":"[redacted]","x":"[redacted]"}');
});
