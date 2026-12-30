import { describe, it, expect, beforeEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import ResultsPage from "@/pages/ResultsPage";
import SizePage from "@/pages/SizePage";
import { DEFAULT_PLANNER_STATE, resetPlanner, setPlanner, usePlanner, type PlannerState } from "@/lib/planner-store";
import { HelmetProvider } from "react-helmet-async";
import StashPage, { STASH_NOT_INCLUDED_NOTE } from "@/pages/StashPage";
import { STASH_STORAGE_KEY, reloadStash, updateStashFabric, useStash } from "@/lib/stash-store";

const open = () => render(<HelmetProvider><MemoryRouter><StashPage /></MemoryRouter></HelmetProvider>);
const size = (key: string, side: "length" | "width", value: string) =>
  fireEvent.change(screen.getByLabelText(`Fabric ${key} usable ${side} in inches`), { target: { value } });

beforeEach(() => { window.localStorage.clear(); reloadStash(); resetPlanner(); });

let planner: PlannerState = DEFAULT_PLANNER_STATE;
let path = "";
function Watch() { planner = usePlanner(); path = useLocation().pathname; return null; }
const openWithRoutes = () => render(
  <HelmetProvider>
    <MemoryRouter initialEntries={["/stash"]}>
      <Watch />
      <Routes>
        <Route path="/stash" element={<StashPage />} />
        <Route path="/size" element={<p>Size page</p>} />
      </Routes>
    </MemoryRouter>
  </HelmetProvider>,
);
const twinStash = () => {
  size("A", "length", "108"); size("A", "width", "42.5");
  size("B", "length", "85.25"); size("B", "width", "42.5");
};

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
    act(() => reloadStash()); // what a page refresh does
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
  it("remembers custom sashing and border widths with the stash settings", () => {
    open();
    fireEvent.click(screen.getByRole("switch", { name: "Add sashing" }));
    fireEvent.click(screen.getByRole("switch", { name: "Add a border" }));
    fireEvent.change(screen.getByLabelText("Sashing width in inches"), { target: { value: "1.5" } });
    fireEvent.change(screen.getByLabelText("Border width in inches"), { target: { value: "4.25" } });
    act(() => reloadStash());
    let after: ReturnType<typeof useStash> | null = null;
    function After() { after = useStash(); return null; }
    render(<After />);
    expect(after!).toMatchObject({ sashingOn: true, sashingWidth: "1.5", borderOn: true, borderWidth: "4.25" });
  });
});

describe("Opening a stash result in the planner", () => {
  it("opens the planner with the pattern, size and piece sizes filled in", () => {
    openWithRoutes();
    twinStash();
    fireEvent.click(screen.getByRole("button", { name: "Plan Nine Patch in Twin size" }));
    expect(path).toBe("/size");
    expect(planner).toMatchObject({
      pattern: "nine-patch", sizePreset: "twin", blockSize: 12, sashingWidth: 0, borderWidth: 0,
      stash: { A: { width: 42.5, length: 108 }, B: { width: 42.5, length: 85.25 } },
    });
  });

  it("offers smaller fitting sizes and opens the selected one", () => {
    openWithRoutes();
    twinStash();
    const card = within(screen.getByTestId("stash-result-nine-patch"));
    fireEvent.click(card.getByRole("button", { name: "Choose Throw size for Nine Patch" }));
    expect(card.getByText("Fits: Throw")).toBeTruthy();
    expect(card.getByText("Largest size that fits: Twin.")).toBeTruthy();
    expect(card.queryByText("This is the largest standard size.")).toBeNull();
    fireEvent.click(card.getByRole("button", { name: "Plan Nine Patch in Throw size" }));
    expect(path).toBe("/size");
    expect(planner).toMatchObject({
      pattern: "nine-patch", sizePreset: "throw", quiltWidth: 50, quiltHeight: 65, blockSize: 12,
      stash: { A: { width: 42.5, length: 108 }, B: { width: 42.5, length: 85.25 } },
    });
  });

  it("opens the planner with the custom sashing and border widths", () => {
    openWithRoutes();
    size("A", "length", "400"); size("A", "width", "42.5");
    size("B", "length", "400"); size("B", "width", "42.5");
    fireEvent.click(screen.getByRole("switch", { name: "Add sashing" }));
    fireEvent.click(screen.getByRole("switch", { name: "Add a border" }));
    fireEvent.change(screen.getByLabelText("Sashing width in inches"), { target: { value: "1.5" } });
    fireEvent.change(screen.getByLabelText("Border width in inches"), { target: { value: "4.25" } });
    expect(screen.getByTestId("stash-result-nine-patch").textContent).toContain('1 1/2" sashing, 4 1/4" border');
    fireEvent.click(screen.getByRole("button", { name: /^Plan Nine Patch in / }));
    expect(path).toBe("/size");
    expect(planner).toMatchObject({ sashingWidth: 1.5, borderWidth: 4.25 });
  });

  it("asks before replacing a quilt already in the planner", () => {
    setPlanner({ pattern: "nine-patch", blockSize: 9, sizePreset: "baby" });
    openWithRoutes();
    twinStash();
    fireEvent.click(screen.getByRole("button", { name: "Plan Nine Patch in Twin size" }));
    expect(screen.getByText("Replace the quilt you have open?")).toBeTruthy();
    expect(path).toBe("/stash");
    fireEvent.click(screen.getByRole("button", { name: "Keep my quilt" }));
    expect(planner).toMatchObject({ blockSize: 9, sizePreset: "baby" });
    expect(planner.stash ?? null).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Plan Nine Patch in Twin size" }));
    fireEvent.click(screen.getByRole("button", { name: "Replace it" }));
    expect(path).toBe("/size");
    expect(planner).toMatchObject({ blockSize: 12, sizePreset: "twin" });
  });

  it("shows the unlock window for a locked pattern and leaves the planner alone", () => {
    openWithRoutes();
    size("A", "length", "400"); size("A", "width", "42.5");
    size("B", "length", "400"); size("B", "width", "42.5");
    const locked = screen.getAllByTestId(/^stash-result-/).find((c) => c.textContent!.includes("Locked pattern"))!;
    fireEvent.click(within(locked).getByRole("button", { name: /^Plan / }));
    expect(screen.getByText("Unlock everything in QuiltButler")).toBeTruthy();
    expect(path).toBe("/stash");
    expect(planner.pattern).toBeNull();
  });
});

describe("Results for a quilt opened from the stash check", () => {
  const results = () => render(<HelmetProvider><MemoryRouter><ResultsPage /></MemoryRouter></HelmetProvider>);

  it("cuts each fabric from its own piece instead of bolt yardage", () => {
    openWithRoutes();
    twinStash();
    fireEvent.click(screen.getByRole("button", { name: "Plan Nine Patch in Twin size" }));
    const { container } = results();
    expect(screen.getByTestId("stash-plan-note")).toBeTruthy();
    expect(screen.getByTestId("stash-summary-A").textContent).toContain('76 1/2"');
    expect(screen.getByTestId("stash-summary-A").textContent).toContain('from your 42 1/2" × 108" piece');
    expect(screen.getByTestId("stash-summary-B").textContent).toContain('from your 42 1/2" × 85 1/4" piece');
    expect(screen.getByTestId("shopping-owned-A").textContent).toContain("Nothing to buy");
    expect(screen.getByTestId("shopping-owned-B").textContent).toContain("Nothing to buy");
    expect(container.textContent).not.toContain('" bolt minus');
    expect(container.textContent).not.toContain("Trim off both selvages first");
    expect(container.textContent).toContain('Total length used: 76 1/2" of your 108"');
  });

  it("is unchanged for an ordinary quilt", () => {
    setPlanner({
      pattern: "nine-patch", sizePreset: "twin", quiltWidth: 60, quiltHeight: 80, blockSize: 12, fabricWidth: 44,
      sashingWidth: 0, borderWidth: 0, assignments: { "main-squares": "A", "alt-squares": "B" },
    });
    const { container } = results();
    expect(screen.queryByTestId("stash-plan-note")).toBeNull();
    expect(screen.queryByTestId("stash-summary-A")).toBeNull();
    expect(container.textContent).toContain('yd from 44" bolt');
    expect(container.textContent).toContain("Trim off both selvages first");
    expect(container.textContent).not.toContain("Nothing to buy");
  });
});

describe("Size step for a quilt opened from the stash check", () => {
  const sizePage = () => render(<HelmetProvider><MemoryRouter><SizePage /></MemoryRouter></HelmetProvider>);
  const base = {
    pattern: "nine-patch" as const, sizePreset: "twin", quiltWidth: 60, quiltHeight: 80, blockSize: 12,
    fabricWidth: 44, sashingWidth: 0, borderWidth: 0,
  };

  it("shows 0 for a stash quilt without a border, so the quilter can continue", () => {
    setPlanner({ ...base, stash: { A: { width: 42.5, length: 108 }, B: { width: 42.5, length: 85.25 } } });
    sizePage();
    expect((screen.getByPlaceholderText("e.g. 3 (or 0 for no border)") as HTMLInputElement).value).toBe("0");
    expect((screen.getByRole("button", { name: "Assign fabrics →" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("still leaves the border box blank for an ordinary quilt", () => {
    setPlanner(base);
    sizePage();
    expect((screen.getByPlaceholderText("e.g. 3 (or 0 for no border)") as HTMLInputElement).value).toBe("");
    expect((screen.getByRole("button", { name: "Assign fabrics →" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
