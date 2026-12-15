import { TURN_CORNER } from "@/lib/block-layouts";

/** Design-wall map: one cell per block, with an arrow pointing to the named
 * corner fabric and the clockwise turn in degrees. */
export function BlockTurnMap({ turns, cornerFabric }: { turns: number[][]; cornerFabric: string }) {
  const across = turns[0]?.length ?? 0;
  return (
    <div className="mt-4" data-testid="block-turn-map">
      <h4 className="text-foreground text-sm font-semibold">Layout map</h4>
      <p className="text-muted-foreground mt-1 text-xs">
        Each arrow points to that block&apos;s Fabric {cornerFabric} corner. Degrees are clockwise turns from the block as drawn.
      </p>
      <div className="mt-2 overflow-x-auto">
        <table className="border-collapse text-center text-xs" aria-label={`Layout map, ${across} blocks across by ${turns.length} down`}>
          <tbody>
            {turns.map((row, r) => (
              <tr key={r}>
                <th scope="row" className="text-muted-foreground pr-2 text-right font-medium whitespace-nowrap">Row {r + 1}</th>
                {row.map((deg, c) => (
                  <td key={c} className="border-border text-foreground h-11 w-11 border leading-tight" aria-label={`Row ${r + 1}, block ${c + 1}: Fabric ${cornerFabric} ${TURN_CORNER[deg].name}, turned ${deg} degrees`}>
                    <div className="text-base leading-none" aria-hidden="true">{TURN_CORNER[deg].arrow}</div>
                    <div aria-hidden="true">{deg}°</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
