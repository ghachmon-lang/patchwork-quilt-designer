// Block Scanner - photograph a quilt block and trace it into a custom pattern
import { hexToHSL } from './colors.js';

// Scan an image and convert it to a block pattern
export function scanBlockFromImage(imgElement, gridSize = 8) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  // Make it square (quilt blocks are square)
  const size = 200;
  canvas.width = size;
  canvas.height = size;

  // Draw image cropped to square
  const imgW = imgElement.naturalWidth || imgElement.width;
  const imgH = imgElement.naturalHeight || imgElement.height;
  const cropSize = Math.min(imgW, imgH);
  const sx = (imgW - cropSize) / 2;
  const sy = (imgH - cropSize) / 2;
  ctx.drawImage(imgElement, sx, sy, cropSize, cropSize, 0, 0, size, size);

  const cellSize = size / gridSize;

  // Sample dominant color in each grid cell
  const gridColors = [];
  for (let r = 0; r < gridSize; r++) {
    const row = [];
    for (let c = 0; c < gridSize; c++) {
      const x = Math.floor(c * cellSize);
      const y = Math.floor(r * cellSize);
      const w = Math.floor(cellSize);
      const h = Math.floor(cellSize);
      const color = getDominantColor(ctx, x, y, w, h);
      row.push(color);
    }
    gridColors.push(row);
  }

  // Quantize colors to a small palette (2-4 colors typical for a quilt block)
  const allColors = gridColors.flat();
  const palette = quantizeColors(allColors, 4);

  // Map each cell to the nearest palette color
  const colorGrid = gridColors.map(row =>
    row.map(color => findNearestPaletteIndex(color, palette))
  );

  // Convert the color grid into polygon pieces by merging adjacent same-color cells
  const pieces = gridToPolygons(colorGrid, gridSize);

  return {
    pieces,
    palette,
    colorGrid,
    gridSize,
  };
}

// Get the average color of a rectangular region
function getDominantColor(ctx, x, y, w, h) {
  const data = ctx.getImageData(x, y, Math.max(1, w), Math.max(1, h)).data;
  let r = 0, g = 0, b = 0;
  const count = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  return [Math.round(r / count), Math.round(g / count), Math.round(b / count)];
}

// Simple quantization - find N representative colors
function quantizeColors(colors, targetCount) {
  // Use k-means-like approach
  if (colors.length === 0) return [[200, 180, 160]];

  // Initialize centroids from evenly spaced samples
  let centroids = [];
  const step = Math.max(1, Math.floor(colors.length / targetCount));
  for (let i = 0; i < targetCount && i * step < colors.length; i++) {
    centroids.push([...colors[i * step]]);
  }

  // Run k-means for a few iterations
  for (let iter = 0; iter < 10; iter++) {
    const clusters = centroids.map(() => []);

    // Assign each color to nearest centroid
    for (const color of colors) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < centroids.length; i++) {
        const dist = colorDistance(color, centroids[i]);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      clusters[bestIdx].push(color);
    }

    // Update centroids
    for (let i = 0; i < centroids.length; i++) {
      if (clusters[i].length > 0) {
        centroids[i] = [
          Math.round(clusters[i].reduce((s, c) => s + c[0], 0) / clusters[i].length),
          Math.round(clusters[i].reduce((s, c) => s + c[1], 0) / clusters[i].length),
          Math.round(clusters[i].reduce((s, c) => s + c[2], 0) / clusters[i].length),
        ];
      }
    }
  }

  // Remove duplicate/very-similar centroids
  const unique = [centroids[0]];
  for (let i = 1; i < centroids.length; i++) {
    const isDupe = unique.some(c => colorDistance(c, centroids[i]) < 30);
    if (!isDupe) unique.push(centroids[i]);
  }

  return unique;
}

function colorDistance(a, b) {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

function findNearestPaletteIndex(color, palette) {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const dist = colorDistance(color, palette[i]);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

// Convert a grid of color indices into polygon pieces
function gridToPolygons(colorGrid, gridSize) {
  const visited = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
  const pieces = [];
  const step = 1 / gridSize;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (visited[r][c]) continue;

      const colorIdx = colorGrid[r][c];

      // Flood fill to find the connected region
      const region = [];
      const queue = [[r, c]];
      visited[r][c] = true;

      while (queue.length > 0) {
        const [cr, cc] = queue.shift();
        region.push([cr, cc]);

        // Check 4-connected neighbors
        for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize &&
              !visited[nr][nc] && colorGrid[nr][nc] === colorIdx) {
            visited[nr][nc] = true;
            queue.push([nr, nc]);
          }
        }
      }

      // Convert region cells to a polygon outline
      const vertices = regionToPolygon(region, gridSize);
      if (vertices.length >= 3) {
        pieces.push({
          vertices,
          colorSlot: colorIdx,
        });
      }
    }
  }

  return pieces;
}

// Convert a set of grid cells into a polygon outline
function regionToPolygon(cells, gridSize) {
  const step = 1 / gridSize;
  const cellSet = new Set(cells.map(([r, c]) => `${r},${c}`));

  // Find boundary edges
  const edges = [];
  for (const [r, c] of cells) {
    const x = c * step;
    const y = r * step;
    const x2 = (c + 1) * step;
    const y2 = (r + 1) * step;

    // Top edge
    if (!cellSet.has(`${r - 1},${c}`)) edges.push([[x, y], [x2, y]]);
    // Bottom edge
    if (!cellSet.has(`${r + 1},${c}`)) edges.push([[x2, y2], [x, y2]]);
    // Left edge
    if (!cellSet.has(`${r},${c - 1}`)) edges.push([[x, y2], [x, y]]);
    // Right edge
    if (!cellSet.has(`${r},${c + 1}`)) edges.push([[x2, y], [x2, y2]]);
  }

  if (edges.length === 0) return [];

  // Chain edges into a polygon
  const polygon = [edges[0][0], edges[0][1]];
  const used = new Set([0]);

  for (let safety = 0; safety < edges.length * 2; safety++) {
    const last = polygon[polygon.length - 1];
    let found = false;

    for (let i = 0; i < edges.length; i++) {
      if (used.has(i)) continue;
      const [a, b] = edges[i];

      if (ptEq(a, last)) {
        polygon.push(b);
        used.add(i);
        found = true;
        break;
      }
    }

    if (!found || ptEq(polygon[polygon.length - 1], polygon[0])) break;
  }

  // Remove last point if it duplicates the first
  if (polygon.length > 1 && ptEq(polygon[0], polygon[polygon.length - 1])) {
    polygon.pop();
  }

  // Simplify: remove collinear points
  return simplifyPolygon(polygon);
}

function ptEq(a, b) {
  return Math.abs(a[0] - b[0]) < 0.001 && Math.abs(a[1] - b[1]) < 0.001;
}

function simplifyPolygon(points) {
  if (points.length <= 3) return points;

  const result = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[(i - 1 + points.length) % points.length];
    const curr = points[i];
    const next = points[(i + 1) % points.length];

    // Check if curr is collinear with prev and next
    const dx1 = curr[0] - prev[0];
    const dy1 = curr[1] - prev[1];
    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];

    const cross = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(cross) > 0.0001) {
      result.push(curr);
    }
  }

  return result.length >= 3 ? result : points;
}

// Convert RGB array to hex
export function rgbToHex(rgb) {
  return '#' + rgb.map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
}
