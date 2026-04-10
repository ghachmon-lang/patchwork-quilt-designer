// Canvas rendering with Konva.js

import { BLOCKS } from './blocks.js';

const DEFAULT_COLORS = {
  A: '#C06B3E',  // terracotta
  B: '#7A8B6F',  // sage
  C: '#E8D5C0',  // cream
  D: '#5B4A3F',  // dark brown
  E: '#D4A574',  // tan
  F: '#8B4513',  // saddle brown
  G: '#BC8F8F',  // rosy brown
  H: '#F5DEB3',  // wheat
};

// Map color slot indices to color tag letters
const SLOT_TO_TAG = ['A','B','C','D','E','F','G','H'];

export class QuiltCanvas {
  constructor(containerId, grid) {
    this.container = document.getElementById(containerId);
    this.grid = grid;
    this.colorMap = { ...DEFAULT_COLORS };
    this.selectedCell = null;
    this.previewMode = false;
    this.onCellSelect = null;

    this.stage = null;
    this.gridLayer = null;
    this.bgLayer = null;

    this.padding = 40;
    this.lastScale = 1;
    this.lastPos = { x: 0, y: 0 };

    this.init();
  }

  init() {
    const rect = this.container.getBoundingClientRect();

    this.stage = new Konva.Stage({
      container: this.container.id,
      width: rect.width,
      height: rect.height,
      draggable: true,
    });

    this.bgLayer = new Konva.Layer();
    this.gridLayer = new Konva.Layer();
    this.stage.add(this.bgLayer);
    this.stage.add(this.gridLayer);

    this.setupZoom();
    this.setupResize();
    this.fitToView();
    this.render();
  }

  setupZoom() {
    const stage = this.stage;
    const scaleBy = 1.05;

    let lastDist = 0;
    let lastCenter = null;

    stage.on('touchmove', (e) => {
      const touch = e.evt.touches;
      if (touch.length !== 2) return;
      e.evt.preventDefault();

      const p1 = { x: touch[0].clientX, y: touch[0].clientY };
      const p2 = { x: touch[1].clientX, y: touch[1].clientY };
      const dist = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
      const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      if (!lastDist) {
        lastDist = dist;
        lastCenter = center;
        return;
      }

      const scale = stage.scaleX() * (dist / lastDist);
      const clampedScale = Math.max(0.2, Math.min(5, scale));
      stage.scale({ x: clampedScale, y: clampedScale });

      lastDist = dist;
      lastCenter = center;
    });

    stage.on('touchend', () => {
      lastDist = 0;
      lastCenter = null;
    });

    stage.on('wheel', (e) => {
      e.evt.preventDefault();
      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const newScale = Math.max(0.2, Math.min(5, oldScale * (direction > 0 ? scaleBy : 1 / scaleBy)));
      stage.scale({ x: newScale, y: newScale });

      const newPos = {
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      };
      stage.position(newPos);
    });
  }

  setupResize() {
    const ro = new ResizeObserver(() => {
      const rect = this.container.getBoundingClientRect();
      this.stage.width(rect.width);
      this.stage.height(rect.height);
    });
    ro.observe(this.container);
  }

  fitToView() {
    const stageW = this.stage.width();
    const stageH = this.stage.height();
    const quiltW = this.grid.cols * 60;
    const quiltH = this.grid.rows * 60;
    const pad = this.padding * 2;

    const scaleX = (stageW - pad) / quiltW;
    const scaleY = (stageH - pad) / quiltH;
    const scale = Math.min(scaleX, scaleY, 1.5);

    const offsetX = (stageW - quiltW * scale) / 2;
    const offsetY = (stageH - quiltH * scale) / 2;

    this.stage.scale({ x: scale, y: scale });
    this.stage.position({ x: offsetX, y: offsetY });
    this.lastScale = scale;
    this.lastPos = { x: offsetX, y: offsetY };
  }

  // Resolve the color for a given cell + piece colorSlot
  resolveColor(cell, colorSlot) {
    // Cell stores colorTags as an array (or a single tag for legacy/solid)
    const tags = cell.colorTags || [cell.colorTag || 'A'];
    const tag = tags[colorSlot] || tags[0] || 'A';
    return this.colorMap[tag] || '#E8D5C0';
  }

  render() {
    this.gridLayer.destroyChildren();
    this.bgLayer.destroyChildren();

    const cellSize = 60;

    // Quilt background shadow
    this.bgLayer.add(new Konva.Rect({
      x: -4,
      y: -4,
      width: this.grid.cols * cellSize + 8,
      height: this.grid.rows * cellSize + 8,
      fill: 'transparent',
      shadowColor: 'rgba(61, 50, 41, 0.15)',
      shadowBlur: 20,
      shadowOffset: { x: 0, y: 4 },
      cornerRadius: 4,
    }));

    // Quilt background
    this.bgLayer.add(new Konva.Rect({
      x: 0,
      y: 0,
      width: this.grid.cols * cellSize,
      height: this.grid.rows * cellSize,
      fill: '#FDFBF9',
      cornerRadius: 2,
    }));

    // Draw cells
    for (const cell of this.grid.cells) {
      // Skip merged cells that aren't the origin
      if (cell.merged && !cell.mergeOrigin) continue;

      const x = cell.col * cellSize;
      const y = cell.row * cellSize;
      const isSelected = this.selectedCell === cell.id;
      const block = BLOCKS[cell.blockType] || BLOCKS.solid;

      // Determine cell dimensions (merged cells span multiple)
      const spanCols = cell.mergeCols || 1;
      const spanRows = cell.mergeRows || 1;
      const cellW = cellSize * spanCols;
      const cellH = cellSize * spanRows;

      // Create a group for rotation
      const group = new Konva.Group({
        x: x + cellW / 2,
        y: y + cellH / 2,
        offsetX: cellW / 2,
        offsetY: cellH / 2,
        rotation: cell.rotation || 0,
      });

      // Draw each piece of the block scaled to merged size
      for (const piece of block.pieces) {
        const points = piece.vertices.flatMap(([vx, vy]) => [vx * cellW, vy * cellH]);
        const color = this.resolveColor(cell, piece.colorSlot);

        const shape = new Konva.Line({
          points: points,
          closed: true,
          fill: color,
          stroke: this.previewMode ? color : 'rgba(61, 50, 41, 0.12)',
          strokeWidth: this.previewMode ? 0.25 : 0.5,
          lineJoin: 'round',
        });

        group.add(shape);
      }

      // Merge zone border (dashed)
      if (cell.merged && !this.previewMode) {
        group.add(new Konva.Rect({
          x: 0,
          y: 0,
          width: cellW,
          height: cellH,
          fill: 'transparent',
          stroke: '#C06B3E',
          strokeWidth: 1.5,
          dash: [6, 3],
          cornerRadius: 2,
        }));
      }

      // Selection border
      if (isSelected) {
        group.add(new Konva.Rect({
          x: 0,
          y: 0,
          width: cellW,
          height: cellH,
          fill: 'transparent',
          stroke: '#C06B3E',
          strokeWidth: 2.5,
          cornerRadius: 1,
        }));
      }

      // Hit area for click/tap
      const hitRect = new Konva.Rect({
        x: 0,
        y: 0,
        width: cellW,
        height: cellH,
        fill: 'transparent',
        stroke: 'transparent',
      });

      hitRect.on('tap click', () => {
        this.selectedCell = cell.id;
        if (this.onCellSelect) this.onCellSelect(cell);
        this.render();
      });

      hitRect.on('mouseenter', () => {
        if (!this.previewMode) {
          this.container.style.cursor = 'pointer';
        }
      });

      hitRect.on('mouseleave', () => {
        this.container.style.cursor = 'default';
      });

      group.add(hitRect);
      this.gridLayer.add(group);
    }

    // Grid lines overlay (non-preview)
    if (!this.previewMode) {
      for (let c = 0; c <= this.grid.cols; c++) {
        this.gridLayer.add(new Konva.Line({
          points: [c * cellSize, 0, c * cellSize, this.grid.rows * cellSize],
          stroke: 'rgba(61, 50, 41, 0.08)',
          strokeWidth: 0.5,
          listening: false,
        }));
      }
      for (let r = 0; r <= this.grid.rows; r++) {
        this.gridLayer.add(new Konva.Line({
          points: [0, r * cellSize, this.grid.cols * cellSize, r * cellSize],
          stroke: 'rgba(61, 50, 41, 0.08)',
          strokeWidth: 0.5,
          listening: false,
        }));
      }
    }

    this.gridLayer.batchDraw();
    this.bgLayer.batchDraw();
  }

  // ===== Merge Selection =====
  enableMergeMode() {
    this.mergeMode = true;
    this.mergeStart = null;
    this.mergeEnd = null;
    this.selectionLayer = this.selectionLayer || new Konva.Layer();
    if (!this.selectionLayer.parent) {
      this.stage.add(this.selectionLayer);
    }

    const cellSize = 60;

    this.stage.on('mousedown.merge touchstart.merge', (e) => {
      if (!this.mergeMode) return;
      const pos = this.stage.getPointerPosition();
      const transform = this.stage.getAbsoluteTransform().copy().invert();
      const localPos = transform.point(pos);

      const col = Math.floor(localPos.x / cellSize);
      const row = Math.floor(localPos.y / cellSize);

      if (col >= 0 && col < this.grid.cols && row >= 0 && row < this.grid.rows) {
        this.mergeStart = { row, col };
        this.mergeEnd = { row, col };
        this.stage.draggable(false);
      }
    });

    this.stage.on('mousemove.merge touchmove.merge', (e) => {
      if (!this.mergeMode || !this.mergeStart) return;
      const pos = this.stage.getPointerPosition();
      const transform = this.stage.getAbsoluteTransform().copy().invert();
      const localPos = transform.point(pos);

      const col = Math.max(0, Math.min(this.grid.cols - 1, Math.floor(localPos.x / cellSize)));
      const row = Math.max(0, Math.min(this.grid.rows - 1, Math.floor(localPos.y / cellSize)));

      this.mergeEnd = { row, col };
      this.drawMergeSelection(cellSize);
    });

    this.stage.on('mouseup.merge touchend.merge', () => {
      if (!this.mergeMode || !this.mergeStart || !this.mergeEnd) return;
      this.stage.draggable(true);

      if (this.onMergeSelect) {
        this.onMergeSelect(this.mergeStart, this.mergeEnd);
      }

      this.mergeStart = null;
      this.mergeEnd = null;
      this.selectionLayer.destroyChildren();
      this.selectionLayer.batchDraw();
    });
  }

  drawMergeSelection(cellSize) {
    this.selectionLayer.destroyChildren();

    const minR = Math.min(this.mergeStart.row, this.mergeEnd.row);
    const maxR = Math.max(this.mergeStart.row, this.mergeEnd.row);
    const minC = Math.min(this.mergeStart.col, this.mergeEnd.col);
    const maxC = Math.max(this.mergeStart.col, this.mergeEnd.col);

    const x = minC * cellSize;
    const y = minR * cellSize;
    const w = (maxC - minC + 1) * cellSize;
    const h = (maxR - minR + 1) * cellSize;

    this.selectionLayer.add(new Konva.Rect({
      x, y,
      width: w,
      height: h,
      fill: 'rgba(192, 107, 62, 0.15)',
      stroke: '#C06B3E',
      strokeWidth: 2,
      dash: [8, 4],
      cornerRadius: 2,
      listening: false,
    }));

    this.selectionLayer.batchDraw();
  }

  disableMergeMode() {
    this.mergeMode = false;
    this.stage.off('mousedown.merge touchstart.merge');
    this.stage.off('mousemove.merge touchmove.merge');
    this.stage.off('mouseup.merge touchend.merge');
    this.stage.draggable(true);
    if (this.selectionLayer) {
      this.selectionLayer.destroyChildren();
      this.selectionLayer.batchDraw();
    }
  }

  setPreviewMode(on) {
    this.previewMode = on;
    if (on) {
      this.selectedCell = null;
    }
    this.render();
  }

  updateGrid(grid) {
    this.grid = grid;
    this.fitToView();
    this.render();
  }

  destroy() {
    this.stage.destroy();
  }
}
