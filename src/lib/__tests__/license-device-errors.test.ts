import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEVICE_ERROR_MESSAGES, deviceErrorMessage, deviceErrorReason } from "../license-errors";
import { swapLicenseDevice } from "../license";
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
  it.each(["invalid", "configuration", "reactivation", "support"] as const)("gives support without retry advice for %s", reason => {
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
