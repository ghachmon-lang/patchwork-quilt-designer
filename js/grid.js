// Grid data model - manages quilt grid state

export class Grid {
  constructor(cols, rows, quiltWidth, quiltHeight) {
    this.cols = cols;
    this.rows = rows;
    this.quiltWidth = quiltWidth;   // inches
    this.quiltHeight = quiltHeight; // inches
    this.cells = [];
    this.init();
  }

  init() {
    this.cells = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells.push({
          id: `${r}-${c}`,
          row: r,
          col: c,
          blockType: 'solid',
          colorTag: 'A',
          colorTags: ['A'],
          rotation: 0,
          merged: false,
          mergeGroup: null,
        });
      }
    }
  }

  getCell(row, col) {
    return this.cells.find(cell => cell.row === row && cell.col === col);
  }

  getCellById(id) {
    return this.cells.find(cell => cell.id === id);
  }

  setBlock(cellId, blockType) {
    const cell = this.getCellById(cellId);
    if (cell) cell.blockType = blockType;
  }

  setColor(cellId, colorTag) {
    const cell = this.getCellById(cellId);
    if (cell) cell.colorTag = colorTag;
  }

  setRotation(cellId, rotation) {
    const cell = this.getCellById(cellId);
    if (cell) cell.rotation = rotation % 360;
  }

  // Merge a rectangular selection of cells into a group
  mergeCells(startRow, startCol, endRow, endCol) {
    const minR = Math.min(startRow, endRow);
    const maxR = Math.max(startRow, endRow);
    const minC = Math.min(startCol, endCol);
    const maxC = Math.max(startCol, endCol);

    // Need at least 2 cells to merge
    if (minR === maxR && minC === maxC) return null;

    const groupId = `merge-${Date.now()}`;

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const cell = this.getCell(r, c);
        if (cell) {
          cell.merged = true;
          cell.mergeGroup = groupId;
          cell.mergeOrigin = (r === minR && c === minC);
          cell.mergeRows = maxR - minR + 1;
          cell.mergeCols = maxC - minC + 1;
        }
      }
    }

    return groupId;
  }

  // Unmerge a group
  unmergeCells(groupId) {
    for (const cell of this.cells) {
      if (cell.mergeGroup === groupId) {
        cell.merged = false;
        cell.mergeGroup = null;
        cell.mergeOrigin = false;
        cell.mergeRows = 1;
        cell.mergeCols = 1;
      }
    }
  }

  // Get all cells in a merge group
  getMergeGroup(groupId) {
    return this.cells.filter(c => c.mergeGroup === groupId);
  }

  // Get the origin cell of a merge group
  getMergeOrigin(groupId) {
    return this.cells.find(c => c.mergeGroup === groupId && c.mergeOrigin);
  }

  // Get block size in inches
  blockWidth() {
    return this.quiltWidth / this.cols;
  }

  blockHeight() {
    return this.quiltHeight / this.rows;
  }

  toJSON() {
    return {
      cols: this.cols,
      rows: this.rows,
      quiltWidth: this.quiltWidth,
      quiltHeight: this.quiltHeight,
      cells: this.cells.map(c => ({ ...c })),
    };
  }

  static fromJSON(data) {
    const grid = new Grid(data.cols, data.rows, data.quiltWidth, data.quiltHeight);
    grid.cells = data.cells.map(c => ({ ...c }));
    return grid;
  }
}
