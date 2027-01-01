import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { UnlockModal } from "@/components/UnlockModal";
import { openCheckout } from "@/lib/checkout";
vi.mock("@/lib/checkout", () => ({ openCheckout: vi.fn(), restoreCheckoutPageState: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); });
it("preserves successful purchase callback and closes the unlock popup", async () => {
  const onUnlocked = vi.fn(), onOpenChange = vi.fn();
  vi.mocked(openCheckout).mockImplementation(async ({ onSuccess }) => { onSuccess(); });
  render(<UnlockModal open onUnlocked={onUnlocked} onOpenChange={onOpenChange} />);
  fireEvent.click(screen.getByRole("button", { name: /^Unlock everything$/ }));
  await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1));
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(JSON.parse(localStorage.getItem("qb_license_v1")!)).toMatchObject({ unlocked: true, source: "purchase" });
});
it("preserves cancellation without granting a license", async () => {
  const onUnlocked = vi.fn(), onOpenChange = vi.fn();
  vi.mocked(openCheckout).mockImplementation(async ({ onCancel }) => { onCancel?.(); });
  render(<UnlockModal open onUnlocked={onUnlocked} onOpenChange={onOpenChange} />);
  fireEvent.click(screen.getByRole("button", { name: /^Unlock everything$/ }));
  await waitFor(() => expect(openCheckout).toHaveBeenCalledTimes(1));
  expect(onUnlocked).not.toHaveBeenCalled();
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(localStorage.getItem("qb_license_v1")).toBeNull();
});
