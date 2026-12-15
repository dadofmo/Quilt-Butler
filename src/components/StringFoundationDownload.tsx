import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { STRING_PAGE, clipSegment, stringFoundationPages, stringFoundationTemplate, type Segment } from "@/lib/string-block";

/** Actual-size foundation for one String block, tiled across Letter pages when
 * the foundation is larger than one printable area. */
export function StringFoundationDownload({ blockSize, assignments }: { blockSize: number; assignments: SectionAssignments }) {
  const download = async () => {
    const { jsPDF } = await import("jspdf");
    const pattern = getPattern("string-block");
    const letter = (role: string) => assignments[role] ?? pattern?.sections.find(s => s.id === role)?.defaultFabric ?? "?";
    const t = stringFoundationTemplate(blockSize), layout = stringFoundationPages(blockSize), p = STRING_PAGE;
    const doc = new jsPDF({ unit: "in", format: "letter" });
    const square = (x: number, y: number, size: number): Segment[] => [
      { x1: x, y1: y, x2: x + size, y2: y }, { x1: x + size, y1: y, x2: x + size, y2: y + size },
      { x1: x + size, y1: y + size, x2: x, y2: y + size }, { x1: x, y1: y + size, x2: x, y2: y },
    ];
    layout.pages.forEach((page, i) => {
      if (i) doc.addPage("letter");
      const px = (x: number) => p.drawX + x - page.x, py = (y: number) => p.drawY + y - page.y;
      const draw = (s: Segment) => {
        const c = clipSegment(s, page.x, page.y, page.w, page.h);
        if (c) doc.line(px(c.x1), py(c.y1), px(c.x2), py(c.y2));
      };
      const inTile = (x: number, y: number) => x >= page.x + 0.15 && x <= page.x + page.w - 0.15 && y >= page.y + 0.15 && y <= page.y + page.h - 0.15;
      // Header: title, scale warning, page key and the 1" test square.
      doc.setTextColor(0); doc.setDrawColor(0); doc.setLineDashPattern([], 0);
      doc.setFontSize(14);
      doc.text(`String foundation: ${blockSize}" finished block`, 0.5, 0.6);
      doc.setFontSize(9);
      doc.text("Print at 100% / Actual size. Do not fit to page. The square at right must measure exactly 1 inch.", 0.5, 0.85);
      doc.text(`Outer line = cut the foundation (${t.foundation}"). Dashed = trim line (${t.trim.size}"). Inner square = finished block.`, 0.5, 1.05);
      doc.text(layout.tiled
        ? `Page ${page.number} of ${layout.pages.length}: row ${page.row + 1} of ${layout.rows}, column ${page.col + 1} of ${layout.cols}. Lay matching grey dashed lines on top of each other and tape.`
        : "Sew on the numbered lines in order, fabric on the blank side.", 0.5, 1.25);
      doc.setLineWidth(0.012);
      doc.rect(7, 0.35, t.testSquare, t.testSquare);
      doc.setFontSize(7); doc.text("1 inch", 7.33, 0.9);
      if (layout.tiled) {
        const cell = 0.16;
        for (let r = 0; r < layout.rows; r++) for (let c = 0; c < layout.cols; c++) {
          const here = r === page.row && c === page.col;
          const shade = here ? 60 : 255;
          doc.setFillColor(shade, shade, shade);
          doc.rect(6.9 - (layout.cols - c) * cell, 0.4 + r * cell, cell, cell, here ? "FD" : "S");
        }
      }
      // Foundation outline, trim line, finished square.
      doc.setLineWidth(0.01);
      square(0, 0, t.foundation).forEach(draw);
      doc.setLineDashPattern([0.08, 0.05], 0);
      square(t.trim.x, t.trim.y, t.trim.size).forEach(draw);
      doc.setLineDashPattern([], 0);
      square(t.finished.x, t.finished.y, t.finished.size).forEach(draw);
      // Sewing lines with their sewing order.
      doc.setLineWidth(0.015);
      doc.setFontSize(10);
      t.lines.forEach(line => {
        draw(line);
        const mx = (line.x1 + line.x2) / 2 + 0.08, my = (line.y1 + line.y2) / 2 - 0.08;
        if (inTile(mx, my)) doc.text(String(line.order), px(mx), py(my));
      });
      // Fabric letters.
      doc.setFontSize(12);
      t.zones.forEach(zone => {
        if (inTile(zone.x, zone.y)) doc.text(`Fabric ${letter(zone.role)}`, px(zone.x), py(zone.y), { align: "center" });
      });
      // Overlap marks.
      doc.setDrawColor(140); doc.setLineWidth(0.008); doc.setLineDashPattern([0.04, 0.06], 0);
      page.joinsX.forEach(x => doc.line(px(x), py(page.y), px(x), py(page.y + page.h)));
      page.joinsY.forEach(y => doc.line(px(page.x), py(y), px(page.x + page.w), py(y)));
    });
    doc.save(`string-foundation-${blockSize}-inch.pdf`);
  };
  return <Button variant="outline" className="mt-3" onClick={download}>
    <Download className="mr-2 h-4 w-4" /> Download full-size foundation
  </Button>;
}
