# Plan: "What can I make?" — the reverse fabric check

Nothing is changed until this plan is approved.

## What the quilter gets

A new screen where the quilter lists the fabric they own and sees which quilts they can finish.

1. **Fabric boxes.** Two empty boxes (Fabric A, Fabric B), a "+ Add fabric" button, and a remove button on each. Each box has usable length and width in inches, and a "Take a picture" button that opens the phone camera (on a computer it opens the file chooser).
2. **Results list.** One card per pattern: the largest standard size that fits, and the next size up as "almost" with exactly what is short, for example "Twin almost: 9" (¼ yd) short of Fabric B". Patterns needing more colours than the quilter has fabrics are left out, with a count of how many were left out and why.
3. **Swap.** Each card shows which fabric fills which colour and lets the quilter swap them; that card recalculates.
4. **Sashing and border toggle.** Off to start. Turning one on adds it at the starting width, with a choice of which fabric to use, and the list updates.
5. **Open in the planner.** Tapping a result opens the existing planner with the pattern, size, block size, sashing/border and fabric assignment filled in.
6. **Note on every result:** binding and backing are not included.

## Where it lives and how quilters reach it

- A new page at `/stash`, titled "What can I make with my fabric?".
- Reached from a card on the pattern picker, placed beside the existing "Design your own block" card, above the pattern grid, so Nine Patch stays first in the grid.
- A link in the site footer, and a "Back to patterns" link on the new page.
- Fabric sizes are remembered on the device. Photos are held only for the current visit.

## What I found in the app today (checked, not assumed)

- The calculator takes one fabric width for the whole quilt and subtracts 1.5" for selvage itself. 
- There is **no per-pattern default block size** today: block size starts blank and the quilter types it. The same is true for a "usual" sashing or border width (sashing starts at 2", border at none, for every pattern).
- Border strips are already counted as full-width strips joined end to end.
- When a piece is longer than the fabric is wide, the calculator does not complain; it quietly assumes one piece per strip. The new check has to catch this itself.
- The planner saves fabric photos on the device today.
- The planner's Results and Print pages describe every fabric as cut from one bolt width.
- Only Nine Patch is free; the other patterns open the unlock window from the picker.
- Farmer's Daughter is the only pattern whose yardage ties two fabrics together in one cut (its strip sets).
- Speed, measured: 1,500 full calculations (100 patterns × 5 sizes × 3 widths) took about 0.1 second.

## Decisions I need from you

My recommendation is built into the plan; say if you want the other option.

1. **Default block size per pattern.** Since none exists, I will add one table: 12" for most patterns, and the nearest ruler-friendly size where 12" gives awkward cuts (for example 10" for five-by-five blocks such as Georgia and Farmer's Daughter). I will list the full table for your review before it is used.
2. **Starting widths for the toggle.** 2" sashing (today's starting value) and 3" border, for every pattern. Patterns that cannot take sashing do not show that toggle.
3. **After "Open in the planner".** Recommended: the planner carries the stash sizes, so Results and Print show each fabric cut from its own piece ("from your 18" × 21" piece") instead of bolt yardage. Alternative: fill in only pattern, size and assignment, and the planner shows ordinary bolt yardage, which would not match the stash check. The recommended option is the larger piece of work.
4. **Photos in the planner.** Recommended: a photo taken on the stash screen is not saved by the stash screen, but once a result is opened it is handed to the planner, which keeps it on the device as it does today. Alternative: never save it anywhere, so the planner loses it on refresh too.
5. **Locked patterns.** Recommended: the stash check is free to use and lists every pattern; opening a locked one shows the existing unlock window.
6. **Opening a result replaces the quilt currently in the planner.** I will add a short confirmation when a quilt is already in progress.

## How the math works

- **One engine.** Every number comes from the existing `calculateYardage`. No pattern is rewritten.
- **Each fabric at its own width.** For each stash fabric, the engine is run with that fabric's width and only that fabric's line is read from the result. Because the engine subtracts 1.5" itself, the entered usable width is passed in as "usable + 1.5", so the stash figure is used exactly as typed. The safety buffer is off.
- **Both directions.** Each piece is tried with its width across and with its length across; the better fit is kept and the card says which way to cut.
- **Exact inches.** The fabric's length is compared with the engine's exact `totalInches`, never rounded yards.
- **Too narrow.** Using the engine's own strip records, any piece longer than the fabric is wide rules that fabric out for that colour, with a plain message such as "Fabric B is too narrow for the 12½" strips this colour needs". Border strips are the exception: they are joined end to end, and the card says so.
- **Fabrics sewn together as strips.** For Farmer's Daughter's strip sets, the two fabrics involved are checked at the narrower of their two widths, so the count is never optimistic. I will re-check every pattern for the same situation during the build.

## How assignments and sizes are searched

- **Colours.** A pattern's colours are its distinct default block fabrics; parts that share a fabric by default stay together.
- **First try.** Largest fabric goes to the colour that needs the most, and so on down.
- **If that fails.** An exact search over the remaining pairings, so a quilt is never reported as "doesn't fit" when a different pairing would work.
- **Sizes.** Baby, Throw, Twin, Queen and King, at the pattern's default block size, using the planner's own whole-block fitting. The card shows the real finished size.
- **Almost.** For the next size up, the pairing with the smallest total shortfall is shown, with the shortfall per fabric in inches and nearest quarter yard.
- **Final confirmation.** Every result shown is confirmed with one more engine run using the real assignment, including any sashing or border fabric that doubles as a block colour.

## Performance

- At about 0.07 ms per calculation, eight fabrics across 100 patterns and five sizes is under a second.
- Results are remembered per pattern, size and width, recalculated shortly after typing stops, and worked through in small batches so typing stays smooth.

## Build order

1. Default block size table (for review) and starting widths.
2. The stash fit module: per-fabric width, both directions, narrow-piece check, pairing search, sizes, "almost".
3. The stash screen: fabric boxes, camera, saved sizes, results list, swap, toggles, notes.
4. Entry points: picker card, footer link, page title and description.
5. Open in the planner, including stash sizes in Results and Print (decision 3).
6. Tests, math audit cases, verification checklist, project notes.

## Tests I will add

- **Fit rules:** exact-inch comparison (fits at the exact length, fails ⅛" short); both directions; usable width used with no selvage trim; too-narrow piece rejected with its message; border joined end to end.
- **Agreement with the planner:** for every pattern and standard size, a stash with standard-width fabrics of exactly the required length fits, and gives the same inches as the planner.
- **Pairing:** largest-to-hungriest first; a case where the first try fails and another pairing succeeds; patterns with more colours than fabrics left out; swap recalculates.
- **Sizes:** largest fitting size and "almost" with the exact shortfall, from hand-calculated Nine Patch and Farmer's Daughter cases.
- **Sashing and border:** off by default; starting widths; chosen fabric; a fabric doubling as block colour and border.
- **Farmer's Daughter strip sets** at two different fabric widths.
- **Screen:** starts with two boxes; add and remove; sizes survive a reload and photos do not; the binding and backing note; opening a result fills the planner.
- **Math audit:** a new stash section placed above the pass/fail report.

## Verification checklist (run and reported before I finish)

1. Full test suite with the exact passing count (currently 2,611; this project's suite runs with `bun run test`).
2. `bun audit:math` with zero discrepancies.
3. Typecheck and production build.
4. Browser walkthrough at phone and desktop widths: the new screen (two fat quarters; a mixed stash; a too-narrow fabric; an "almost"; swap; sashing and border toggles; camera photo; refresh), then a result opened and followed through Picker, Size, Fabrics, Results and Print, plus an ordinary Nine Patch quilt to confirm the existing flow is unchanged.
5. A report of what was double-checked, what was not, and the exact test count.

## Not in this version

- Binding and backing from stash.
- Several separate pieces of the same fabric.
- Precuts (jelly rolls) and the design-your-own block.
- Block sizes other than each pattern's default.

## Technical details

- New files: `src/lib/stash-fit.ts` (pure logic), `src/lib/stash-store.ts` (sizes in `localStorage`, photos in memory), `src/lib/default-block-sizes.ts`, `src/pages/StashPage.tsx`, route `/stash` in `App.tsx`.
- `stash-fit.ts` calls `calculateYardage` with `fabricWidth = usable + SELVAGE_TRIM`, `safetyBuffer: false`, `fabricSource: "yardage"`, and reads `FabricRequirement.totalInches`, `strips` and `pieces`. It uses `usableFabricWidth` and `SELVAGE_TRIM` from `@/lib/yardage`; nothing is reimplemented.
- Camera: a file input with `accept="image/*"` and `capture="environment"`, passed through the existing `prepareFabricPhoto`.
- Stash Fabric A, B, C… map straight onto the planner's fabric letters, so assignments and photos carry over without translation.
- Decision 3 adds an optional per-fabric size map to `PlannerState`; when present, Results builds each fabric's cutting guide from a run at that fabric's width. With the map absent, the planner behaves exactly as today.
- `yardage.ts` pattern branches are not edited, apart from exporting what the stash module needs.
