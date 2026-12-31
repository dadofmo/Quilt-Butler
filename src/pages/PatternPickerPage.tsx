import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { StepShell } from "@/components/StepShell";
import { PatternThumb } from "@/components/PatternThumb";
import { PATTERNS, CUSTOM_BLOCK_ID, getPattern } from "@/lib/patterns";
import { setPlanner } from "@/lib/planner-store";
import { UnlockModal } from "@/components/UnlockModal";
import { isUnlocked } from "@/lib/license";
import { Lock } from "lucide-react";
import { PatternFilterBar } from "@/components/PatternFilterBar";
import {
  EMPTY_FILTERS,
  decodeFilters,
  encodeFilters,
  filterPatterns,
  type FilterState,
} from "@/lib/pattern-filters";

import quiltButlerLogo from "@/assets/quilt-butler-logo.webp";
import jellyRollBadge from "@/assets/jelly-roll-badge.webp";
import fatQuarterBadge from "@/assets/fat-quarter-badge.webp";
import blockLabImage from "@/assets/block-lab.webp";
import stashMatchImage from "@/assets/stash-match.webp";

const THUMB_PX = 110;
const BADGE_PX = 70; // 50% bigger than the prior ~46px badge



export default function PatternPicker() {
  return (
    <>
      <Helmet>
        <title>QuiltButler — Free Quilt Planner & Fabric Calculator</title>
        <meta name="description" content="Plan quilts with QuiltButler: explore 100+ patterns, visualize fabrics, design your own block, use cutting guides, and calculate fabric needs. Nine Patch is free; upgrade to unlock all other patterns and tools." />
        <link rel="canonical" href="https://quiltbutler.com/" />
        <link rel="preload" as="image" href={quiltButlerLogo} fetchPriority="high" />
        <meta property="og:title" content="QuiltButler — Free Quilt Planner & Fabric Calculator" />
        <meta property="og:description" content="Plan quilts with QuiltButler: explore 100+ patterns, visualize fabrics, design your own block, use cutting guides, and calculate fabric needs. Nine Patch is free; upgrade to unlock all other patterns and tools." />
        <meta property="og:url" content="https://quiltbutler.com/" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "QuiltButler",
          "url": "https://quiltbutler.com/",
          "description": "Plan quilts with QuiltButler: explore 100+ patterns, visualize fabrics, design your own block, use cutting guides, and calculate fabric needs. Nine Patch is free; upgrade to unlock all other patterns and tools.",
          "applicationCategory": "DesignApplication",
          "operatingSystem": "Any",
          "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
        })}</script>
      </Helmet>

      <PatternPickerInner />
    </>
  );
}

function PatternPickerInner() {
  const navigate = useNavigate();
  const [pendingPattern, setPendingPattern] = useState<import("@/lib/planner-store").PatternId | null>(null);

  // Filter state lives in the URL so a filtered view is shareable and survives
  // navigating back from Step 2.
  const [searchParams, setSearchParams] = useSearchParams();
  // The typed text is held here and copied to the address afterwards. Reading
  // the search box straight back from the address lags a keystroke behind, which
  // dropped letters and spaces when typing quickly.
  const [filters, setLocalFilters] = useState<FilterState>(() => decodeFilters(searchParams));
  const written = useRef<Set<string>>(new Set([encodeFilters(decodeFilters(searchParams)).toString()]));
  const setFilters = (next: FilterState) => {
    setLocalFilters(next);
    const encoded = encodeFilters(next);
    written.current.add(encoded.toString());
    setSearchParams(encoded, { replace: true });
  };
  // Only an address change we did not make ourselves (back button, pasted
  // link) replaces what is on screen.
  useEffect(() => {
    const current = encodeFilters(decodeFilters(searchParams)).toString();
    if (written.current.has(current)) return;
    written.current = new Set([current]);
    setLocalFilters(decodeFilters(searchParams));
  }, [searchParams]);
  const visible = useMemo(() => filterPatterns(PATTERNS, filters), [filters]);


  const choose = (id: import("@/lib/planner-store").PatternId) => {
    const pattern = getPattern(id);
    if (!pattern) return;
    const assignments: Record<string, import("@/lib/planner-store").FabricKey> = {};
    // Seed every section EXCEPT the border. The border default is resolved
    // dynamically (getEffectiveBorderDefault) so it always matches the
    // accent swatch shown on FabricsPage — and stays consistent if the user
    // toggles sashing on/off later.
    pattern.sections.forEach((s) => {
      if (s.id === "border") return;
      assignments[s.id] = s.defaultFabric;
    });
    setPlanner({ pattern: id, assignments, blockLayout: "straight", stash: null, ...(id === "kansas-star" || id === "farmers-daughter" ? { sashingWidth: 0, borderWidth: 0, alternateBlocks: false } : {}) });
    // The custom block is drawn first, then sized — everything else starts
    // with the quilt size.
    navigate(id === CUSTOM_BLOCK_ID ? "/design" : "/size");
  };

  const handleTileClick = (id: import("@/lib/planner-store").PatternId) => {
    if (isUnlocked(id)) {
      choose(id);
    } else {
      setPendingPattern(id);
    }
  };


  return (
    <StepShell step={1} title="">
      <div className="-mt-2 mb-4 flex justify-center sm:-mt-4">
        <img
          src={quiltButlerLogo}
          alt="QuiltButler quilt planner and fabric calculator logo"
          width={384}
          height={384}
          fetchPriority="high"
          loading="eager"
          decoding="async"
          className="h-64 w-auto sm:h-80"
        />
      </div>
      <h1 className="text-foreground text-2xl font-semibold sm:text-3xl">Start your quilt</h1>
      <p className="text-muted-foreground mt-2 text-base">Pick one of {PATTERNS.length} patterns below, design your own block, or see what your fabric can make.</p>

      {/* Design-your-own entry point — deliberately outside the grid and the
          filters: it isn't a fixed pattern, it's the block editor. */}
      <button
        onClick={() => handleTileClick(CUSTOM_BLOCK_ID)}
        className="border-primary/60 bg-primary/5 hover:border-primary relative mt-6 flex w-full items-center gap-4 rounded-xl border-2 border-dashed p-4 text-left transition-colors"
      >
        <img
          src={blockLabImage}
          alt="Block Lab"
          width={384}
          height={384}
          loading="eager"
          decoding="async"
          className="h-28 w-28 shrink-0 object-contain sm:h-32 sm:w-32"
        />
        <span className="min-w-0">
          <span className="text-foreground block text-base font-semibold">
            Design your own block
          </span>
          <span className="text-muted-foreground block text-sm leading-snug">
            Draw your own block on a 2×2 to 8×8 grid using seven piece shapes —
            squares, half-square triangles, quarter-square triangles, snipped
            corners, squares on point, long triangles and split halves. Turn,
            mirror and alternate blocks, then get the exact yardage, cutting
            list and sewing steps.
          </span>
        </span>
        {!isUnlocked(CUSTOM_BLOCK_ID) && (
          <span
            aria-hidden
            className="pointer-events-none absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md"
          >
            <Lock className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {/* Reverse check — start from the fabric already owned. Also outside
          the grid, so Nine Patch stays the first tile. */}
      <Link
        to="/stash"
        className="border-primary/60 bg-primary/5 hover:border-primary relative mt-3 flex w-full items-center gap-4 rounded-xl border-2 border-dashed p-4 text-left transition-colors"
      >
        <img
          src={stashMatchImage}
          alt="Stash Match"
          width={384}
          height={384}
          loading="eager"
          decoding="async"
          className="h-28 w-28 shrink-0 object-contain sm:h-32 sm:w-32"
        />
        <span className="min-w-0">
          <span className="text-foreground block text-base font-semibold">
            What can I make with my fabric?
          </span>
          <span className="text-muted-foreground block text-sm leading-snug">
            Already have fabric? Enter the pieces you own and see which quilts
            you can finish, the largest size that fits, and what you are short
            for the next size up.
          </span>
        </span>
      </Link>

      <PatternFilterBar
        state={filters}
        onChange={setFilters}
        shown={visible.length}
        total={PATTERNS.length}
      />

      {visible.length === 0 ? (
        <div className="border-border bg-card mt-6 rounded-xl border-2 border-dashed p-8 text-center">
          <p className="text-foreground text-base font-semibold">No patterns match those filters</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Try removing a filter or searching for a different block name.
          </p>
          <button
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-primary mt-4 text-sm font-semibold underline underline-offset-2"
          >
            Clear filters
          </button>
        </div>
      ) : (
      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4">
        {visible.map((p) => {
          const ready = p.hasMath;
          const locked = ready && !isUnlocked(p.id);
          return (
            <div key={p.id} className="flex flex-col items-center">
              <button
                onClick={() => ready && handleTileClick(p.id)}
                disabled={!ready}
                aria-disabled={!ready}
                aria-label={locked ? `${p.name} (locked)` : p.name}
                className={
                  "group relative flex w-full flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-4 text-center transition-all focus:outline-none focus:ring-2 focus:ring-ring " +
                  (ready
                    ? "hover:border-primary hover:-translate-y-0.5 hover:shadow-md"
                    : "cursor-not-allowed")
                }
              >
                <div
                  className={
                    "relative flex aspect-square w-full items-center justify-center rounded-lg bg-muted/50 p-3 " +
                    (ready ? "" : "opacity-40 grayscale")
                  }
                >
                  <PatternThumb pattern={p.id} size={THUMB_PX} />
                  {p.precut && (
                    <img
                      src={p.precut === "jelly-roll" ? jellyRollBadge : fatQuarterBadge}
                      alt={p.precut === "jelly-roll" ? "Jelly Roll Friendly" : "Fat Quarter Friendly"}
                      width={BADGE_PX}
                      height={BADGE_PX}
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute -translate-x-1/2 translate-y-1/2"
                      style={{
                        width: BADGE_PX,
                        height: BADGE_PX,
                        left: `calc((100% - ${THUMB_PX}px) / 4)`,
                        bottom: `calc((100% - ${THUMB_PX}px) / 4)`,
                      }}
                    />
                  )}
                </div>

                <span
                  className={
                    "text-sm font-semibold leading-tight sm:text-base " +
                    (ready ? "text-foreground" : "text-muted-foreground")
                  }
                >
                  {p.name}
                </span>
                {!ready && (
                  <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-md border-2 border-primary bg-background/95 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary shadow-md">
                    Coming soon
                  </span>
                )}
                {locked && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md"
                  >
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                )}
                {p.id === "nine-patch" && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-2 top-2 flex h-7 items-center justify-center rounded-full bg-fabric-b px-2 text-xs font-bold text-foreground shadow-md"
                  >
                    Free
                  </span>
                )}
                {(p.id === "butlers-trellis" || p.id === "x-marks-the-chain" || p.id === "whirlwind-waltz" || p.id === "pinwheel-parlor") && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-2 top-2 flex h-6 items-center justify-center rounded-full bg-foreground px-2 text-[10px] font-bold uppercase tracking-wide text-background shadow-md"
                  >
                    Studio Pick
                  </span>
                )}
              </button>
            </div>
          );
        })}

      </div>
      )}
      <section className="mx-auto mt-16 max-w-2xl px-4 py-10 text-center sm:mt-20 sm:py-12">
        <p className="text-xs leading-relaxed text-muted-foreground/70 sm:text-sm">
          QuiltButler is an online quilt planning tool built for quilters of every skill level. Start free with the beginner-friendly Nine Patch, then unlock the full pattern library — Half Square Triangles, Snowball, Friendship Star, Bear Paw and more — with a single one-time purchase. Enter your quilt size and fabric choices to instantly receive exact yardage requirements, visual cutting diagrams, and a printable shopping list. Use the Quilt Visualizer to see how your fabric choices will look before you buy a single yard, estimate your total project cost with the built-in cost calculator, and get helpful quilting tips along the way. No login required — just open QuiltButler and get your complete quilt plan. Happy Quilting!
        </p>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground/70 sm:text-sm">
          Whatever you do, work at it with all of your heart
          <br />
          Colossians 3:23
        </p>
      </section>
      <UnlockModal
        open={pendingPattern !== null}
        onOpenChange={(o) => { if (!o) setPendingPattern(null); }}
        onUnlocked={() => {
          const id = pendingPattern;
          setPendingPattern(null);
          if (id) choose(id);
        }}
      />
    </StepShell>

  );
}
