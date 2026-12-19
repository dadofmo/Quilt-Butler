import { useId } from "react";
import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { FARMERS_DAUGHTER_CELLS, FARMERS_DAUGHTER_PRESSING, farmersDaughterDimensions, farmersDaughterMerge, farmersDaughterPolygons, farmersDaughterSideDiagram } from "@/lib/farmers-daughter";

/** Instruction overlays only: all fabric boundaries come from the shared module. */
export function FarmersDaughterGuide({ blockSize, assignments, plans, sashed }: {
  blockSize: number; assignments: SectionAssignments; plans: number[][]; sashed: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const pattern = getPattern("farmers-daughter")!;
  const fabric = (role: string) => assignments[role] ?? pattern.sections.find(s => s.id === role)!.defaultFabric;
  const bg = fabric("background"), pts = fabric("points"), acc = fabric("accent");
  const merge = farmersDaughterMerge({ background: bg, points: pts, accent: acc });
  const d = farmersDaughterDimensions(blockSize);
  const fmt = (n: number) => `${+n.toFixed(4)}"`;
  const side = farmersDaughterSideDiagram();
  const arrow = (x: number, y: number, nx: number, ny: number, key: string) => <line key={key} data-pressing-arrow="" x1={x} y1={y} x2={nx} y2={ny} stroke="currentColor" strokeWidth={.035} markerEnd={`url(#${id}-arrow)`} />;
  const marker = <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" /></marker></defs>;
  if (merge === "whole") return <p data-testid="farmers-daughter-guide">All roles share Fabric {bg}: cut one {fmt(d.blockTrim)} square per block. There are no units or pressing plans inside the block.</p>;
  return <div className="mt-6 space-y-5 text-sm text-foreground" data-testid="farmers-daughter-guide">
    <h3 className="font-semibold">Farmer&apos;s Daughter construction diagrams</h3>
    {merge !== "sideUnit" && <div className="print-keep-together">
      <h4 className="font-semibold">Star-point side unit — flip-corner orientation</h4>
      <p className="text-muted-foreground text-xs">Schematic, not actual size. Fabric {bg} squares sit on a Fabric {pts} rectangle. Sew the dashed diagonals; the triangles remain on the inner edge. Arrows show pressing toward the triangles.</p>
      <svg role="img" aria-label="Side-unit diagram: flip squares, sewing lines and pressing arrows" viewBox=".7 -.25 3.6 1.7" className="my-2 w-full max-w-lg">
        {marker}
        <rect {...{ x: side.rectangle.x, y: side.rectangle.y, width: side.rectangle.w, height: side.rectangle.h }} fill={fabricFill(pts)} />
        {side.flipSquares.map((p, i) => <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} fill={fabricFill(bg)} />)}
        {side.sewingLines.map(([p, q], i) => <line data-sewing-line="" key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="currentColor" strokeWidth={.025} strokeDasharray=".06 .035" />)}
        {side.pressingArrows.map(([p, q], i) => arrow(p[0], p[1], q[0], q[1], `side-${i}`))}
        <text x="2.5" y="1.25" fontSize=".13" textAnchor="middle">INNER edge — toward the block centre</text>
      </svg>
      <p>Side-unit trim check: <strong>{fmt(d.cut)} × {fmt(d.barLength)} UNFINISHED</strong>.</p>
    </div>}
    {merge !== "centre" && <div className="print-keep-together">
      <h4 className="font-semibold">Centre nine-patch — strip sets &amp; pressing</h4>
      <p className="text-muted-foreground text-xs">Arrows point toward Fabric {acc}: the centre strip in set 1 and the outer strips in set 2. Opposite pressing makes the seams nest.</p>
      <svg role="img" aria-label="Nine-patch strip-set diagram with pressing arrows" viewBox="-.2 -.4 7.4 2.8" className="my-2 w-full max-w-xl">
        {marker}
        {[0, 1].map((row) => <g key={row} transform={`translate(${row * 4} 0)`}>
          <text x="1.5" y="-.15" fontSize=".19" textAnchor="middle">Strip set {row + 1}</text>
          {FARMERS_DAUGHTER_CELLS[row + 1].slice(1, 4).map((cell, col) => {
            if (cell.kind !== "square") return null;
            return <g key={col}><rect x={col} y={0} width={1} height={2} fill={fabricFill(fabric(cell.role))} /><text x={col + .5} y="1.4" textAnchor="middle" fontSize=".24">{fabric(cell.role)}</text></g>;
          })}
          {row === 0 ? <>{arrow(.7, .6, 1.3, .6, "s1a")}{arrow(2.3, .6, 1.7, .6, "s1b")}</> : <>{arrow(1.3, .6, .7, .6, "s2a")}{arrow(1.7, .6, 2.3, .6, "s2b")}</>}
          <line x1="0" y1="1" x2="3" y2="1" stroke="currentColor" strokeWidth=".025" strokeDasharray=".06 .04" />
          <text x="1.5" y="2.25" textAnchor="middle" fontSize=".16">Cross-cut every {fmt(d.cut)}</text>
        </g>)}
      </svg>
      <p>Nine-patch trim check: <strong>{fmt(d.barLength)} UNFINISHED square</strong>. Join set 1 / set 2 / set 1; press the two row seams toward the centre row.</p>
    </div>}
    <div className="print-keep-together">
      <h4 className="font-semibold">Exploded block — three straight-seam rows</h4>
      <svg role="img" aria-label="Exploded block diagram showing the three rows of three units" viewBox="-.1 -.1 5.8 5.8" className="my-3 w-full max-w-sm">
        {farmersDaughterPolygons(5).map((p, i) => <polygon key={i} data-unit={`${p.unit[0]}-${p.unit[1]}`} transform={`translate(${p.unit[1] * .25} ${p.unit[0] * .25})`} points={p.points.map(pt => pt.join(",")).join(" ")} fill={fabricFill(fabric(p.role))} />)}
      </svg>
      <p>Top &amp; bottom: corner / side / corner. Middle: side / centre / side. Gaps are shown here only to explain assembly. Keep the light triangles toward the centre.</p>
      <p>Block trim check: <strong>{fmt(d.blockTrim)} UNFINISHED</strong>. Outer rows: {fmt(d.blockTrim)} × {fmt(d.cut)}; middle row: {fmt(d.blockTrim)} × {fmt(d.barLength)}.</p>
    </div>
    <div className="print-keep-together">
      <h4 className="font-semibold">Pressing plans</h4>
      <div className="overflow-x-auto"><table className="mt-2 w-full border-collapse text-left text-xs" aria-label="Plan 1 and Plan 2 pressing table">
        <thead><tr><th className="p-2">Seams</th><th className="p-2">Plan 1 — toward the middle</th>{!sashed && <th className="p-2">Plan 2 — toward the corners</th>}</tr></thead>
        <tbody>{([['Top & bottom rows', 'outerRows'], ['Middle row', 'middleRow'], ['Row-joining seams', 'rowJoins'], ['At block edges', 'edge']] as const).map(([name, field]) => <tr key={field} className="border-t border-border"><th className="p-2">{name}</th>{(sashed ? [1] : [1, 2]).map(plan => <td className="p-2" key={plan}>{FARMERS_DAUGHTER_PRESSING[plan as 1 | 2][field]}</td>)}</tr>)}</tbody>
      </table></div>
      {sashed ? <p className="mt-2">With sashing: use Plan 1 for every block, then press toward the sashing.</p> : <>
        <p className="mt-2">Checkerboard pressing map: {plans.flat().filter(p => p === 1).length} blocks with Plan 1; {plans.flat().filter(p => p === 2).length} with Plan 2. Numbers are pressing plans, not block rotations.</p>
        <table className="mt-2 border-collapse text-center text-xs" aria-label="Checkerboard pressing map">
          <tbody>{plans.map((row, r) => <tr key={r}>{row.map((plan, c) => <td key={c} className={`h-7 w-7 border border-border ${plan === 1 ? "bg-muted" : "bg-card"}`} aria-label={`Row ${r + 1}, block ${c + 1}: Plan ${plan}`}>{plan}</td>)}</tr>)}</tbody>
        </table>
      </>}
    </div>
  </div>;
}
