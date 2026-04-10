// Export module - layout image, block inventory, yardage, cutting instructions
import { BLOCKS } from './blocks.js';

// Export the quilt canvas as a PNG data URL
export function exportCanvasImage(stage, grid, colorMap) {
  // Temporarily hide selection and UI overlays
  const pixelRatio = 2; // hi-res export
  const cellSize = 60;
  const width = grid.cols * cellSize;
  const height = grid.rows * cellSize;

  return stage.toDataURL({
    pixelRatio,
    x: 0,
    y: 0,
    width,
    height,
  });
}

// Generate block inventory
export function generateBlockInventory(grid) {
  const counts = {};
  for (const cell of grid.cells) {
    if (cell.merged && !cell.mergeOrigin) continue;
    const block = BLOCKS[cell.blockType] || BLOCKS.solid;
    const name = block.name;
    counts[name] = (counts[name] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));
}

// Generate fabric yardage calculations
export function generateYardageCalc(grid, palette) {
  const SEAM_ALLOWANCE = 0.5; // inches per side
  const FABRIC_WIDTH = 44; // standard fabric width in inches

  const blockW = grid.quiltWidth / grid.cols;
  const blockH = grid.quiltHeight / grid.rows;

  // Track total area per color tag
  const colorAreas = {};

  for (const cell of grid.cells) {
    if (cell.merged && !cell.mergeOrigin) continue;

    const block = BLOCKS[cell.blockType] || BLOCKS.solid;
    const spanCols = cell.mergeCols || 1;
    const spanRows = cell.mergeRows || 1;
    const cellW = blockW * spanCols;
    const cellH = blockH * spanRows;
    const cellArea = cellW * cellH;

    // Calculate area per color slot
    const slotAreas = {};
    for (const piece of block.pieces) {
      const area = polygonArea(piece.vertices) * cellArea;
      slotAreas[piece.colorSlot] = (slotAreas[piece.colorSlot] || 0) + area;
    }

    const tags = cell.colorTags || [cell.colorTag || 'A'];
    for (const [slot, area] of Object.entries(slotAreas)) {
      const tag = tags[slot] || tags[0] || 'A';
      colorAreas[tag] = (colorAreas[tag] || 0) + area;
    }
  }

  // Convert area to yardage (with seam allowance added as 15% extra)
  const results = [];
  for (const [tag, area] of Object.entries(colorAreas)) {
    const areaWithSeam = area * 1.15; // 15% extra for seam allowances
    const squareInches = areaWithSeam;
    const squareYards = squareInches / (36 * 36);
    const linearYards = squareInches / FABRIC_WIDTH / 36;

    const color = palette[tag];
    results.push({
      tag,
      colorName: color?.name || tag,
      colorHex: color?.hex || '#ccc',
      areaInches: Math.round(squareInches),
      yards: Math.ceil(linearYards * 8) / 8, // round up to nearest 1/8 yard
    });
  }

  return results.sort((a, b) => b.yards - a.yards);
}

// Calculate area of polygon with vertices in 0-1 range
function polygonArea(vertices) {
  let area = 0;
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i][0] * vertices[j][1];
    area -= vertices[j][0] * vertices[i][1];
  }
  return Math.abs(area) / 2;
}

// Generate cutting instructions
export function generateCuttingInstructions(grid, palette) {
  const blockW = grid.quiltWidth / grid.cols;
  const blockH = grid.quiltHeight / grid.rows;
  const SEAM = 0.5; // seam allowance per side

  // Group pieces by color tag and shape
  const cuts = {};

  for (const cell of grid.cells) {
    if (cell.merged && !cell.mergeOrigin) continue;

    const block = BLOCKS[cell.blockType] || BLOCKS.solid;
    const spanCols = cell.mergeCols || 1;
    const spanRows = cell.mergeRows || 1;
    const cellW = blockW * spanCols;
    const cellH = blockH * spanRows;
    const tags = cell.colorTags || [cell.colorTag || 'A'];

    for (const piece of block.pieces) {
      const tag = tags[piece.colorSlot] || tags[0] || 'A';

      // Calculate bounding box of the piece
      const xs = piece.vertices.map(v => v[0] * cellW);
      const ys = piece.vertices.map(v => v[1] * cellH);
      const pieceW = (Math.max(...xs) - Math.min(...xs) + SEAM * 2).toFixed(2);
      const pieceH = (Math.max(...ys) - Math.min(...ys) + SEAM * 2).toFixed(2);

      // Determine shape type
      const isTriangle = piece.vertices.length === 3;
      const isRect = piece.vertices.length === 4;
      const shape = isTriangle ? 'triangle' : (isRect ? 'rectangle' : 'polygon');

      const key = `${tag}-${shape}-${pieceW}x${pieceH}`;
      if (!cuts[key]) {
        cuts[key] = {
          tag,
          colorName: palette[tag]?.name || tag,
          colorHex: palette[tag]?.hex || '#ccc',
          shape,
          width: parseFloat(pieceW),
          height: parseFloat(pieceH),
          count: 0,
        };
      }
      cuts[key].count++;
    }
  }

  // Sort by color tag then by size
  return Object.values(cuts).sort((a, b) => {
    if (a.tag !== b.tag) return a.tag.localeCompare(b.tag);
    return (b.width * b.height) - (a.width * a.height);
  });
}

// Generate full export as HTML
export function generateExportHTML(grid, palette, imageDataURL) {
  const inventory = generateBlockInventory(grid);
  const yardage = generateYardageCalc(grid, palette);
  const cuts = generateCuttingInstructions(grid, palette);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quilt Plan - Patchwork</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #3D3229; padding: 24px; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    .subtitle { color: #8C7E6F; font-size: 14px; margin-bottom: 24px; }
    h2 { font-size: 18px; margin: 24px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #DDD5CB; }
    .quilt-img { max-width: 100%; border: 1px solid #DDD5CB; border-radius: 8px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #EDE6DD; font-size: 14px; }
    th { font-weight: 600; color: #8C7E6F; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
    .swatch { display: inline-block; width: 16px; height: 16px; border-radius: 3px; vertical-align: middle; margin-right: 6px; border: 1px solid rgba(0,0,0,0.1); }
    .dims { color: #8C7E6F; font-size: 13px; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #DDD5CB; color: #B0A495; font-size: 12px; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>Quilt Plan</h1>
  <p class="subtitle">${grid.quiltWidth}" × ${grid.quiltHeight}" — ${grid.cols} × ${grid.rows} blocks — ${(grid.quiltWidth / grid.cols).toFixed(1)}" × ${(grid.quiltHeight / grid.rows).toFixed(1)}" each</p>

  ${imageDataURL ? `<img src="${imageDataURL}" class="quilt-img" alt="Quilt Layout">` : ''}

  <h2>Block Inventory</h2>
  <table>
    <thead><tr><th>Block</th><th>Count</th></tr></thead>
    <tbody>
      ${inventory.map(b => `<tr><td>${b.name}</td><td>${b.count}</td></tr>`).join('\n      ')}
    </tbody>
  </table>

  <h2>Fabric Yardage</h2>
  <table>
    <thead><tr><th>Color</th><th>Area (sq in)</th><th>Yardage</th></tr></thead>
    <tbody>
      ${yardage.map(y => `<tr>
        <td><span class="swatch" style="background:${y.colorHex}"></span>${y.tag} - ${y.colorName}</td>
        <td>${y.areaInches}</td>
        <td>${y.yards} yd</td>
      </tr>`).join('\n      ')}
    </tbody>
  </table>

  <h2>Cutting Instructions</h2>
  <p class="dims">All measurements include ½" seam allowance per side.</p>
  <table>
    <thead><tr><th>Color</th><th>Shape</th><th>Cut Size</th><th>Qty</th></tr></thead>
    <tbody>
      ${cuts.map(c => `<tr>
        <td><span class="swatch" style="background:${c.colorHex}"></span>${c.tag} - ${c.colorName}</td>
        <td>${c.shape}</td>
        <td>${c.width}" × ${c.height}"</td>
        <td>${c.count}</td>
      </tr>`).join('\n      ')}
    </tbody>
  </table>

  <div class="footer">Generated by Patchwork Quilt Designer</div>
</body>
</html>`;
}
