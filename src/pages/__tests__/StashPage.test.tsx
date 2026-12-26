import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import StashPage, { STASH_NOT_INCLUDED_NOTE } from "@/pages/StashPage";
import { STASH_STORAGE_KEY, reloadStash, updateStashFabric, useStash } from "@/lib/stash-store";

const open = () => render(<HelmetProvider><MemoryRouter><StashPage /></MemoryRouter></HelmetProvider>);
const size = (key: string, side: "length" | "width", value: string) =>
  fireEvent.change(screen.getByLabelText(`Fabric ${key} usable ${side} in inches`), { target: { value } });

beforeEach(() => { window.localStorage.clear(); reloadStash(); });

describe("What can I make with my fabric?", () => {
  it("starts with two empty fabric boxes, and fabrics can be added and removed", () => {
    open();
    expect(screen.getByRole("heading", { level: 1, name: "What can I make with my fabric?" })).toBeTruthy();
    expect(screen.getByTestId("stash-fabric-A")).toBeTruthy();
    expect(screen.getByTestId("stash-fabric-B")).toBeTruthy();
    expect(screen.queryByTestId("stash-fabric-C")).toBeNull();
    expect((screen.getByLabelText("Fabric A usable length in inches") as HTMLInputElement).value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Add fabric" }));
    expect(screen.getByTestId("stash-fabric-C")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove Fabric C" }));
    expect(screen.queryByTestId("stash-fabric-C")).toBeNull();
    expect(screen.getAllByRole("button", { name: /Take a picture/ })).toHaveLength(2);
  });

  it("remembers sizes on the device but not pictures", () => {
    open();
    size("A", "length", "108"); size("A", "width", "42.5");
    let firstId = 0;
    function Probe() { firstId = useStash().entries[0].id; return null; }
    render(<Probe />);
    updateStashFabric(firstId, { photo: "data:image/jpeg;base64,AAAA" });
    expect(window.localStorage.getItem(STASH_STORAGE_KEY)).not.toContain("data:image");
    reloadStash(); // what a page refresh does
    let after: ReturnType<typeof useStash> | null = null;
    function After() { after = useStash(); return null; }
    render(<After />);
    expect(after!.entries[0]).toMatchObject({ length: "108", width: "42.5" });
    expect(after!.entries[0].photo).toBeUndefined();
  });

  it("lists what fits with the almost size, the binding note, a swap, and the patterns left out", () => {
    open();
    size("A", "length", "108"); size("A", "width", "42.5");
    size("B", "length", "85.25"); size("B", "width", "42.5");
    const card = within(screen.getByTestId("stash-result-nine-patch"));
    expect(card.getByText("Fits: Twin")).toBeTruthy();
    expect(card.getByText('Queen almost: 1/4" (1/4 yd) short of Fabric B')).toBeTruthy();
    expect(card.getByText(STASH_NOT_INCLUDED_NOTE)).toBeTruthy();
    expect(screen.getByTestId("stash-left-out").textContent).toMatch(/left out because they need more\s+colours than the 2 fabrics/);
    fireEvent.click(card.getByRole("button", { name: "Swap fabrics for Nine Patch" }));
    expect(within(screen.getByTestId("stash-result-nine-patch")).getByText('Queen almost: 11 1/2" (1/2 yd) short of Fabric B')).toBeTruthy();
  });

  it("keeps sashing and border off until switched on", () => {
    open();
    size("A", "length", "400"); size("A", "width", "42.5");
    size("B", "length", "400"); size("B", "width", "42.5");
    expect(screen.getByRole("switch", { name: "Add sashing" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("switch", { name: "Add a border" }).getAttribute("aria-checked")).toBe("false");
    const text = () => screen.getByTestId("stash-result-nine-patch").textContent!;
    expect(text()).not.toMatch(/sashing|border/);
    fireEvent.click(screen.getByRole("switch", { name: "Add sashing" }));
    fireEvent.click(screen.getByRole("switch", { name: "Add a border" }));
    expect(text()).toContain('2" sashing, 3" border');
    expect(text()).toContain("Border strips are joined end to end");
  });
});
