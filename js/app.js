// Patchwork - Quilt Designer
// Main application entry point

import { Grid } from './grid.js';
import { QuiltCanvas } from './canvas.js';
import { History } from './history.js';
import { BLOCKS, getBlockList } from './blocks.js';
import { DEFAULT_PALETTE, hexToHSL, hslToHex, extractColorsFromImage, generateGradient, randomColor } from './colors.js';
import { exportCanvasImage, generateExportHTML } from './export.js';
import { saveProject, updateProject, loadProject, getProjectList, exportProjectFile, importProjectFile } from './storage.js';
import { scanBlockFromImage, rgbToHex } from './block-scanner.js';

class App {
  constructor() {
    this.grid = null;
    this.canvas = null;
    this.history = new History();
    this.currentTool = 'select';
    this.selectedBlockType = null;
    this.palette = {};
    this.activeColorTag = 'A';
    this.selectedCellForColor = null;
    this.selectedSlotIndex = 0;
    this.colorwaySnapshots = [];
    this.lockedTags = new Set();
    this.currentProjectId = null;
    this.projectName = 'Untitled Quilt';
    this.customBlockCount = 0;

    // Initialize palette
    for (const [tag, data] of Object.entries(DEFAULT_PALETTE)) {
      this.palette[tag] = { ...data };
    }

    this.initServiceWorker();
    this.buildBlockPicker();
    this.buildColorPanel();
    this.buildMenu();
    this.bindEvents();
    this.showSizeModal();
  }

  initServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // ===== Block Picker =====
  buildBlockPicker() {
    const panel = document.createElement('div');
    panel.className = 'block-picker hidden';
    panel.id = 'blockPicker';

    const header = document.createElement('div');
    header.className = 'panel-header';
    header.innerHTML = `
      <h3>Blocks</h3>
      <div class="panel-header-actions">
        <button class="pill-btn" id="scanBlockBtn">Scan Block</button>
        <button class="panel-close" id="closeBlockPicker">&times;</button>
      </div>
    `;
    panel.appendChild(header);

    // Hidden file input for scanning
    const scanInput = document.createElement('input');
    scanInput.type = 'file';
    scanInput.accept = 'image/*';
    scanInput.capture = 'environment'; // prefer camera on mobile
    scanInput.id = 'scanBlockInput';
    scanInput.style.display = 'none';
    panel.appendChild(scanInput);

    const grid = document.createElement('div');
    grid.className = 'block-grid';

    for (const { id, name } of getBlockList()) {
      const btn = document.createElement('button');
      btn.className = 'block-thumb';
      btn.dataset.blockId = id;
      btn.title = name;

      const svg = this.renderBlockSVG(id, 48);
      btn.appendChild(svg);

      const label = document.createElement('span');
      label.className = 'block-label';
      label.textContent = name;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        this.selectedBlockType = id;
        panel.querySelectorAll('.block-thumb').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });

      grid.appendChild(btn);
    }

    panel.appendChild(grid);
    document.body.appendChild(panel);
  }

  renderBlockSVG(blockId, size) {
    const block = BLOCKS[blockId];
    const colors = ['#C06B3E', '#E8D5C0', '#7A8B6F'];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('viewBox', '0 0 1 1');

    for (const piece of block.pieces) {
      const poly = document.createElementNS(ns, 'polygon');
      const points = piece.vertices.map(([x, y]) => `${x},${y}`).join(' ');
      poly.setAttribute('points', points);
      poly.setAttribute('fill', colors[piece.colorSlot] || colors[0]);
      poly.setAttribute('stroke', 'rgba(61,50,41,0.15)');
      poly.setAttribute('stroke-width', '0.01');
      svg.appendChild(poly);
    }

    return svg;
  }

  // ===== Color Panel =====
  buildColorPanel() {
    const panel = document.createElement('div');
    panel.className = 'color-panel hidden';
    panel.id = 'colorPanel';

    panel.innerHTML = `
      <div class="panel-header">
        <h3>Colors</h3>
        <button class="panel-close" id="closeColorPanel">&times;</button>
      </div>
      <div class="color-panel-body">
        <div class="color-section">
          <label class="section-label">Palette</label>
          <div class="palette-tags" id="paletteTags"></div>
          <div class="palette-actions">
            <button class="pill-btn" id="randomizeBtn" title="Randomize unlocked colors">Randomize</button>
            <button class="pill-btn" id="photoExtractBtn" title="Extract palette from photo">From Photo</button>
            <button class="pill-btn" id="saveSnapshotBtn" title="Save current colorway">Save Colorway</button>
          </div>
        </div>
        <div class="color-section">
          <label class="section-label">Selected Color</label>
          <div class="color-edit-row">
            <div class="color-preview-large" id="colorPreviewLarge"></div>
            <div class="color-sliders">
              <div class="slider-row">
                <label>Hue</label>
                <input type="range" id="hueSlider" min="0" max="360" value="20">
              </div>
              <div class="slider-row">
                <label>Saturation</label>
                <input type="range" id="satSlider" min="0" max="100" value="50">
              </div>
              <div class="slider-row">
                <label>Lightness</label>
                <input type="range" id="lightSlider" min="0" max="100" value="50">
              </div>
            </div>
          </div>
          <div class="hex-input-row">
            <label>Hex</label>
            <input type="text" id="hexInput" maxlength="7" placeholder="#C06B3E">
          </div>
        </div>
        <div class="color-section" id="gradientSection">
          <label class="section-label">Gradient Fill</label>
          <div class="gradient-row">
            <div class="gradient-preview" id="gradientPreview"></div>
            <div class="gradient-controls">
              <select id="gradientDirection">
                <option value="row">Across Row</option>
                <option value="col">Down Column</option>
                <option value="diag">Diagonal</option>
                <option value="all">Entire Quilt</option>
              </select>
              <button class="pill-btn accent" id="applyGradientBtn">Apply Gradient</button>
            </div>
          </div>
          <div class="gradient-endpoints">
            <div class="gradient-endpoint">
              <label>From</label>
              <select id="gradientFrom"></select>
            </div>
            <div class="gradient-endpoint">
              <label>To</label>
              <select id="gradientTo"></select>
            </div>
          </div>
        </div>
        <div class="color-section" id="snapshotsSection" style="display:none">
          <label class="section-label">Saved Colorways</label>
          <div class="snapshots-list" id="snapshotsList"></div>
        </div>
        <div class="color-section" id="cellColorSection" style="display:none">
          <label class="section-label">Block Colors</label>
          <div class="cell-color-slots" id="cellColorSlots"></div>
        </div>
      </div>
      <input type="file" id="photoInput" accept="image/*" style="display:none">
    `;

    document.body.appendChild(panel);
  }

  buildMenu() {
    const menu = document.createElement('div');
    menu.className = 'menu-overlay hidden';
    menu.id = 'menuOverlay';

    menu.innerHTML = `
      <div class="menu-panel">
        <div class="panel-header">
          <h3>Menu</h3>
          <button class="panel-close" id="closeMenu">&times;</button>
        </div>
        <div class="menu-items">
          <button class="menu-item" id="menuNew">
            <span class="menu-icon">+</span> New Quilt
          </button>
          <button class="menu-item" id="menuSave">
            <span class="menu-icon">&#128190;</span> Save Project
          </button>
          <button class="menu-item" id="menuSaveAs">
            <span class="menu-icon">&#128196;</span> Export File
          </button>
          <button class="menu-item" id="menuImport">
            <span class="menu-icon">&#128194;</span> Import File
          </button>
          <div class="menu-divider"></div>
          <div class="saved-projects" id="savedProjects"></div>
        </div>
      </div>
      <input type="file" id="importInput" accept=".json,.patchwork.json" style="display:none">
    `;

    document.body.appendChild(menu);
  }

  renderSavedProjects() {
    const container = document.getElementById('savedProjects');
    if (!container) return;

    const projects = getProjectList();
    if (projects.length === 0) {
      container.innerHTML = '<p class="menu-empty">No saved projects</p>';
      return;
    }

    container.innerHTML = '<label class="section-label">Saved Projects</label>';
    for (const proj of projects.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))) {
      const row = document.createElement('button');
      row.className = 'menu-item project-item' + (proj.id === this.currentProjectId ? ' active' : '');
      const date = new Date(proj.savedAt).toLocaleDateString();
      row.innerHTML = `<span>${proj.name}</span><span class="project-date">${date}</span>`;
      row.addEventListener('click', () => this.loadSavedProject(proj.id));
      container.appendChild(row);
    }
  }

  showMenu() {
    document.getElementById('menuOverlay').classList.remove('hidden');
    this.renderSavedProjects();
  }

  hideMenu() {
    document.getElementById('menuOverlay').classList.add('hidden');
  }

  saveCurrentProject() {
    if (!this.grid) return;

    const gridData = this.grid.toJSON();
    const paletteData = {};
    for (const [tag, data] of Object.entries(this.palette)) {
      paletteData[tag] = { ...data };
    }

    if (this.currentProjectId) {
      updateProject(this.currentProjectId, this.projectName, gridData, paletteData);
    } else {
      this.currentProjectId = saveProject(this.projectName, gridData, paletteData);
    }

    this.showToast('Project saved');
    this.hideMenu();
  }

  loadSavedProject(id) {
    const project = loadProject(id);
    if (!project) return;

    this.currentProjectId = project.id;
    this.projectName = project.name;
    document.getElementById('projectName').textContent = project.name;

    // Restore palette
    for (const [tag, data] of Object.entries(project.palette)) {
      this.palette[tag] = { ...data };
    }

    // Restore grid
    this.grid = Grid.fromJSON(project.grid);

    if (this.canvas) this.canvas.destroy();
    this.canvas = new QuiltCanvas('canvasContainer', this.grid);
    this.syncPaletteToCanvas();
    this.canvas.onCellSelect = (cell) => this.onCellSelected(cell);
    this.history.clear();
    this.history.push(this.grid.toJSON());

    this.hideMenu();
  }

  exportProjectAsFile() {
    if (!this.grid) return;

    const project = {
      name: this.projectName,
      grid: this.grid.toJSON(),
      palette: { ...this.palette },
    };
    exportProjectFile(project);
    this.hideMenu();
  }

  async importProject(file) {
    try {
      const data = await importProjectFile(file);
      this.projectName = data.name || 'Imported Quilt';
      document.getElementById('projectName').textContent = this.projectName;

      for (const [tag, d] of Object.entries(data.palette)) {
        this.palette[tag] = { ...d };
      }

      this.grid = Grid.fromJSON(data.grid);

      if (this.canvas) this.canvas.destroy();
      this.canvas = new QuiltCanvas('canvasContainer', this.grid);
      this.syncPaletteToCanvas();
      this.canvas.onCellSelect = (cell) => this.onCellSelected(cell);
      this.history.clear();
      this.history.push(this.grid.toJSON());

      this.hideSizeModal();
      this.hideMenu();
      this.showToast('Project imported');
    } catch (e) {
      this.showToast('Could not import file');
    }
  }

  showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    setTimeout(() => toast.classList.remove('visible'), 2000);
  }

  renderPaletteTags() {
    const container = document.getElementById('paletteTags');
    if (!container) return;
    container.innerHTML = '';

    for (const [tag, data] of Object.entries(this.palette)) {
      const btn = document.createElement('button');
      btn.className = 'palette-tag' + (tag === this.activeColorTag ? ' active' : '');
      btn.dataset.tag = tag;
      const isLocked = this.lockedTags.has(tag);
      btn.innerHTML = `
        <span class="tag-swatch" style="background:${data.hex}"></span>
        <span class="tag-letter">${tag}</span>
        <span class="tag-lock ${isLocked ? 'locked' : ''}" data-lock="${tag}">${isLocked ? '&#128274;' : ''}</span>
      `;
      btn.addEventListener('click', (e) => {
        if (e.target.closest('.tag-lock')) {
          // Toggle lock
          if (this.lockedTags.has(tag)) this.lockedTags.delete(tag);
          else this.lockedTags.add(tag);
          this.renderPaletteTags();
          return;
        }
        this.activeColorTag = tag;
        this.renderPaletteTags();
        this.updateColorSliders();
      });
      container.appendChild(btn);
    }
  }

  updateColorSliders() {
    const data = this.palette[this.activeColorTag];
    if (!data) return;

    const hsl = hexToHSL(data.hex);
    document.getElementById('hueSlider').value = hsl.h;
    document.getElementById('satSlider').value = hsl.s;
    document.getElementById('lightSlider').value = hsl.l;
    document.getElementById('hexInput').value = data.hex;
    document.getElementById('colorPreviewLarge').style.background = data.hex;

    // Update slider track colors
    this.updateSliderTracks(hsl);
  }

  updateSliderTracks(hsl) {
    const hueSlider = document.getElementById('hueSlider');
    const satSlider = document.getElementById('satSlider');
    const lightSlider = document.getElementById('lightSlider');

    // Hue gradient
    hueSlider.style.background = `linear-gradient(to right,
      hsl(0,${hsl.s}%,${hsl.l}%), hsl(60,${hsl.s}%,${hsl.l}%),
      hsl(120,${hsl.s}%,${hsl.l}%), hsl(180,${hsl.s}%,${hsl.l}%),
      hsl(240,${hsl.s}%,${hsl.l}%), hsl(300,${hsl.s}%,${hsl.l}%),
      hsl(360,${hsl.s}%,${hsl.l}%))`;

    // Saturation gradient
    satSlider.style.background = `linear-gradient(to right,
      hsl(${hsl.h},0%,${hsl.l}%), hsl(${hsl.h},100%,${hsl.l}%))`;

    // Lightness gradient
    lightSlider.style.background = `linear-gradient(to right,
      hsl(${hsl.h},${hsl.s}%,0%), hsl(${hsl.h},${hsl.s}%,50%), hsl(${hsl.h},${hsl.s}%,100%))`;
  }

  onSliderChange() {
    const h = parseInt(document.getElementById('hueSlider').value);
    const s = parseInt(document.getElementById('satSlider').value);
    const l = parseInt(document.getElementById('lightSlider').value);
    const hex = hslToHex(h, s, l);

    this.palette[this.activeColorTag].hex = hex;
    document.getElementById('hexInput').value = hex;
    document.getElementById('colorPreviewLarge').style.background = hex;
    this.updateSliderTracks({ h, s, l });
    this.syncPaletteToCanvas();
    this.renderPaletteTags();
    this.renderCellColorSlots();
  }

  onHexInput() {
    let hex = document.getElementById('hexInput').value.trim();
    if (!hex.startsWith('#')) hex = '#' + hex;
    if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
      this.palette[this.activeColorTag].hex = hex;
      this.updateColorSliders();
      this.syncPaletteToCanvas();
      this.renderPaletteTags();
      this.renderCellColorSlots();
    }
  }

  syncPaletteToCanvas() {
    if (!this.canvas) return;
    const colorMap = {};
    for (const [tag, data] of Object.entries(this.palette)) {
      colorMap[tag] = data.hex;
    }
    this.canvas.colorMap = colorMap;
    this.canvas.render();
  }

  renderCellColorSlots() {
    const section = document.getElementById('cellColorSection');
    const container = document.getElementById('cellColorSlots');
    if (!container || !section) return;

    if (!this.selectedCellForColor) {
      section.style.display = 'none';
      return;
    }

    const cell = this.selectedCellForColor;
    const block = BLOCKS[cell.blockType] || BLOCKS.solid;
    const maxSlot = Math.max(...block.pieces.map(p => p.colorSlot));

    section.style.display = '';
    container.innerHTML = '';

    for (let i = 0; i <= maxSlot; i++) {
      const tag = cell.colorTags[i] || 'A';
      const color = this.palette[tag]?.hex || '#E8D5C0';

      const slot = document.createElement('button');
      slot.className = 'cell-slot' + (i === this.selectedSlotIndex ? ' active' : '');
      slot.innerHTML = `
        <span class="slot-swatch" style="background:${color}"></span>
        <span class="slot-label">Slot ${i + 1} (${tag})</span>
      `;
      slot.addEventListener('click', () => {
        this.selectedSlotIndex = i;
        this.renderCellColorSlots();
      });
      container.appendChild(slot);
    }

    // Show which palette tag to assign
    const assignRow = document.createElement('div');
    assignRow.className = 'assign-row';
    assignRow.innerHTML = '<label class="section-label">Assign tag to slot:</label>';
    const tagBtns = document.createElement('div');
    tagBtns.className = 'assign-tags';

    for (const tag of Object.keys(this.palette)) {
      const btn = document.createElement('button');
      btn.className = 'assign-tag-btn';
      const currentTag = cell.colorTags[this.selectedSlotIndex];
      if (tag === currentTag) btn.classList.add('active');
      btn.style.background = this.palette[tag].hex;
      btn.textContent = tag;
      btn.addEventListener('click', () => {
        cell.colorTags[this.selectedSlotIndex] = tag;
        if (this.selectedSlotIndex === 0) cell.colorTag = tag;
        this.saveState();
        this.canvas.render();
        this.renderCellColorSlots();
      });
      tagBtns.appendChild(btn);
    }

    assignRow.appendChild(tagBtns);
    container.appendChild(assignRow);
  }

  // ===== Events =====
  bindEvents() {
    // Size presets
    document.querySelectorAll('.size-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const w = parseInt(btn.dataset.width);
        const h = parseInt(btn.dataset.height);
        const blockSize = 8;
        const cols = Math.round(w / blockSize);
        const rows = Math.round(h / blockSize);
        this.createQuilt(cols, rows, w, h);
      });
    });

    // Custom size
    document.getElementById('customSizeBtn').addEventListener('click', () => {
      const w = parseInt(document.getElementById('customWidth').value) || 60;
      const h = parseInt(document.getElementById('customHeight').value) || 80;
      const cols = parseInt(document.getElementById('gridCols').value) || 6;
      const rows = parseInt(document.getElementById('gridRows').value) || 8;
      this.createQuilt(cols, rows, w, h);
    });

    // Toolbar tools
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.setTool(btn.dataset.tool);
      });
    });

    // Undo/Redo
    document.getElementById('undoBtn').addEventListener('click', () => this.undo());
    document.getElementById('redoBtn').addEventListener('click', () => this.redo());
    document.getElementById('previewBtn').addEventListener('click', () => this.togglePreview());

    // Close panels
    document.getElementById('closeBlockPicker').addEventListener('click', () => {
      document.getElementById('blockPicker').classList.add('hidden');
    });
    document.getElementById('closeColorPanel').addEventListener('click', () => {
      document.getElementById('colorPanel').classList.add('hidden');
    });

    // Color sliders
    ['hueSlider', 'satSlider', 'lightSlider'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.onSliderChange());
    });
    document.getElementById('hexInput').addEventListener('change', () => this.onHexInput());

    // Block scanner
    document.getElementById('scanBlockBtn').addEventListener('click', () => {
      document.getElementById('scanBlockInput').click();
    });
    document.getElementById('scanBlockInput').addEventListener('change', (e) => {
      if (e.target.files[0]) this.onBlockPhotoSelected(e.target.files[0]);
      e.target.value = '';
    });

    // Menu
    document.getElementById('menuBtn').addEventListener('click', () => this.showMenu());
    document.getElementById('closeMenu').addEventListener('click', () => this.hideMenu());
    document.getElementById('menuNew').addEventListener('click', () => {
      this.hideMenu();
      this.currentProjectId = null;
      this.projectName = 'Untitled Quilt';
      document.getElementById('projectName').textContent = this.projectName;
      this.showSizeModal();
    });
    document.getElementById('menuSave').addEventListener('click', () => this.saveCurrentProject());
    document.getElementById('menuSaveAs').addEventListener('click', () => this.exportProjectAsFile());
    document.getElementById('menuImport').addEventListener('click', () => {
      document.getElementById('importInput').click();
    });
    document.getElementById('importInput').addEventListener('change', (e) => {
      if (e.target.files[0]) this.importProject(e.target.files[0]);
      e.target.value = '';
    });

    // Project name editing
    document.getElementById('projectName').addEventListener('click', () => {
      const name = prompt('Project name:', this.projectName);
      if (name) {
        this.projectName = name;
        document.getElementById('projectName').textContent = name;
      }
    });

    // Advanced color features
    document.getElementById('randomizeBtn').addEventListener('click', () => this.randomizePalette());
    document.getElementById('photoExtractBtn').addEventListener('click', () => {
      document.getElementById('photoInput').click();
    });
    document.getElementById('photoInput').addEventListener('change', (e) => this.onPhotoSelected(e));
    document.getElementById('saveSnapshotBtn').addEventListener('click', () => this.saveColorwaySnapshot());
    document.getElementById('applyGradientBtn').addEventListener('click', () => this.applyGradient());

    // History
    this.history.onChange(({ canUndo, canRedo }) => {
      document.getElementById('undoBtn').disabled = !canUndo;
      document.getElementById('redoBtn').disabled = !canRedo;
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
        else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') { e.preventDefault(); this.redo(); }
      }
    });
  }

  showSizeModal() {
    document.getElementById('sizeModal').classList.remove('hidden');
  }

  hideSizeModal() {
    document.getElementById('sizeModal').classList.add('hidden');
  }

  createQuilt(cols, rows, quiltWidth, quiltHeight) {
    this.grid = new Grid(cols, rows, quiltWidth, quiltHeight);

    for (const cell of this.grid.cells) {
      const checkerboard = (cell.row + cell.col) % 2 === 0;
      cell.colorTag = checkerboard ? 'A' : 'C';
      cell.colorTags = [checkerboard ? 'A' : 'C'];
    }

    this.hideSizeModal();

    requestAnimationFrame(() => {
      if (this.canvas) this.canvas.destroy();
      this.canvas = new QuiltCanvas('canvasContainer', this.grid);
      this.syncPaletteToCanvas();

      this.canvas.onCellSelect = (cell) => this.onCellSelected(cell);

      this.history.push(this.grid.toJSON());
      this.showGridInfo(cols, rows, quiltWidth, quiltHeight);
    });
  }

  showGridInfo(cols, rows, w, h) {
    let info = document.querySelector('.grid-info');
    if (!info) {
      info = document.createElement('div');
      info.className = 'grid-info';
      document.body.appendChild(info);
    }
    const blockW = (w / cols).toFixed(1);
    const blockH = (h / rows).toFixed(1);
    info.textContent = `${w}" × ${h}" — ${cols}×${rows} grid — ${blockW}" × ${blockH}" blocks`;
    info.classList.add('visible');
    setTimeout(() => info.classList.remove('visible'), 3000);
  }

  setTool(tool) {
    this.currentTool = tool;
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });

    document.getElementById('blockPicker').classList.toggle('hidden', tool !== 'block');
    document.getElementById('colorPanel').classList.toggle('hidden', tool !== 'color');

    // Toggle merge mode
    if (this.canvas) {
      if (tool === 'merge') {
        this.canvas.enableMergeMode();
        this.canvas.onMergeSelect = (start, end) => this.onMergeSelection(start, end);
      } else {
        this.canvas.disableMergeMode();
      }
    }

    if (tool === 'export') {
      this.exportQuilt();
      return;
    }

    if (tool === 'color') {
      this.renderPaletteTags();
      this.updateColorSliders();
      this.renderCellColorSlots();
      this.populateGradientSelects();
      this.renderSnapshots();
    }
  }

  onCellSelected(cell) {
    if (this.currentTool === 'block' && this.selectedBlockType) {
      const block = BLOCKS[this.selectedBlockType];
      cell.blockType = this.selectedBlockType;
      const maxSlot = Math.max(...block.pieces.map(p => p.colorSlot));
      const defaultTags = ['A', 'C', 'B', 'D', 'E', 'F', 'G', 'H'];
      cell.colorTags = [];
      for (let i = 0; i <= maxSlot; i++) {
        cell.colorTags.push(defaultTags[i] || 'A');
      }
      cell.colorTag = cell.colorTags[0];
      this.saveState();
      this.canvas.render();

    } else if (this.currentTool === 'color') {
      // Select cell and show its color slots
      this.selectedCellForColor = cell;
      this.selectedSlotIndex = 0;
      this.renderCellColorSlots();

    } else if (this.currentTool === 'select') {
      cell.rotation = ((cell.rotation || 0) + 90) % 360;
      this.saveState();
      this.canvas.render();
    }
  }

  // ===== Block Scanner =====

  onBlockPhotoSelected(file) {
    const img = new Image();
    img.onload = () => {
      const result = scanBlockFromImage(img, 8);
      this.addCustomBlock(result);
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  addCustomBlock(scanResult) {
    this.customBlockCount++;
    const blockId = `custom_${Date.now()}`;
    const blockName = `Custom ${this.customBlockCount}`;

    // Register the block in the BLOCKS registry
    BLOCKS[blockId] = {
      name: blockName,
      pieces: scanResult.pieces,
    };

    // Add it to the block picker UI
    const grid = document.querySelector('.block-grid');
    if (!grid) return;

    const btn = document.createElement('button');
    btn.className = 'block-thumb';
    btn.dataset.blockId = blockId;
    btn.title = blockName;

    // Render SVG preview using the scanned palette
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', 48);
    svg.setAttribute('height', 48);
    svg.setAttribute('viewBox', '0 0 1 1');

    for (const piece of scanResult.pieces) {
      const poly = document.createElementNS(ns, 'polygon');
      const points = piece.vertices.map(([x, y]) => `${x},${y}`).join(' ');
      poly.setAttribute('points', points);
      const color = scanResult.palette[piece.colorSlot] || scanResult.palette[0];
      poly.setAttribute('fill', rgbToHex(color));
      poly.setAttribute('stroke', 'rgba(61,50,41,0.15)');
      poly.setAttribute('stroke-width', '0.005');
      svg.appendChild(poly);
    }

    btn.appendChild(svg);

    const label = document.createElement('span');
    label.className = 'block-label';
    label.textContent = blockName;
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      this.selectedBlockType = blockId;
      document.querySelectorAll('.block-thumb').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });

    grid.appendChild(btn);

    // Auto-select the new block
    this.selectedBlockType = blockId;
    document.querySelectorAll('.block-thumb').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    this.showToast(`"${blockName}" added`);
  }

  // ===== Export =====

  exportQuilt() {
    if (!this.grid || !this.canvas) return;

    // Temporarily enter preview mode for clean export
    const wasPreview = this.canvas.previewMode;
    this.canvas.setPreviewMode(true);

    // Get canvas image
    const imageDataURL = exportCanvasImage(this.canvas.stage, this.grid, this.canvas.colorMap);

    // Restore
    if (!wasPreview) this.canvas.setPreviewMode(false);

    // Generate export HTML
    const html = generateExportHTML(this.grid, this.palette, imageDataURL);

    // Open in new tab
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');

    // Reset tool back to select
    this.setTool('select');
  }

  // ===== Merge Zones =====

  onMergeSelection(start, end) {
    if (!this.grid) return;

    const minR = Math.min(start.row, end.row);
    const maxR = Math.max(start.row, end.row);
    const minC = Math.min(start.col, end.col);
    const maxC = Math.max(start.col, end.col);

    // Check if clicking on an already-merged zone (to unmerge)
    if (minR === maxR && minC === maxC) {
      const cell = this.grid.getCell(minR, minC);
      if (cell && cell.merged && cell.mergeGroup) {
        this.grid.unmergeCells(cell.mergeGroup);
        this.saveState();
        this.canvas.render();
        return;
      }
    }

    // Check for conflicts with existing merge groups
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const cell = this.grid.getCell(r, c);
        if (cell && cell.merged) {
          // Unmerge conflicting group first
          this.grid.unmergeCells(cell.mergeGroup);
        }
      }
    }

    this.grid.mergeCells(minR, minC, maxR, maxC);
    this.saveState();
    this.canvas.render();
  }

  // ===== Advanced Color Features =====

  randomizePalette() {
    for (const tag of Object.keys(this.palette)) {
      if (!this.lockedTags.has(tag)) {
        this.palette[tag].hex = randomColor();
      }
    }
    this.syncPaletteToCanvas();
    this.renderPaletteTags();
    this.updateColorSliders();
  }

  onPhotoSelected(e) {
    const file = e.target.files[0];
    if (!file) return;

    const img = new Image();
    img.onload = () => {
      const colors = extractColorsFromImage(img, 8);
      const tags = Object.keys(this.palette);
      colors.forEach((hex, i) => {
        if (i < tags.length && !this.lockedTags.has(tags[i])) {
          this.palette[tags[i]].hex = hex;
        }
      });
      this.syncPaletteToCanvas();
      this.renderPaletteTags();
      this.updateColorSliders();
    };
    img.src = URL.createObjectURL(file);
    e.target.value = '';
  }

  saveColorwaySnapshot() {
    const snapshot = {};
    for (const [tag, data] of Object.entries(this.palette)) {
      snapshot[tag] = data.hex;
    }
    this.colorwaySnapshots.push({
      id: Date.now(),
      colors: snapshot,
      name: `Colorway ${this.colorwaySnapshots.length + 1}`,
    });
    this.renderSnapshots();
  }

  renderSnapshots() {
    const section = document.getElementById('snapshotsSection');
    const list = document.getElementById('snapshotsList');
    if (!list || !section) return;

    if (this.colorwaySnapshots.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = '';
    list.innerHTML = '';

    for (const snap of this.colorwaySnapshots) {
      const row = document.createElement('button');
      row.className = 'snapshot-row';

      const swatches = document.createElement('div');
      swatches.className = 'snapshot-swatches';
      for (const hex of Object.values(snap.colors)) {
        const s = document.createElement('span');
        s.className = 'snapshot-swatch';
        s.style.background = hex;
        swatches.appendChild(s);
      }

      const name = document.createElement('span');
      name.className = 'snapshot-name';
      name.textContent = snap.name;

      row.appendChild(swatches);
      row.appendChild(name);

      row.addEventListener('click', () => {
        // Restore this colorway
        for (const [tag, hex] of Object.entries(snap.colors)) {
          if (this.palette[tag]) {
            this.palette[tag].hex = hex;
          }
        }
        this.syncPaletteToCanvas();
        this.renderPaletteTags();
        this.updateColorSliders();
      });

      list.appendChild(row);
    }
  }

  populateGradientSelects() {
    const fromSel = document.getElementById('gradientFrom');
    const toSel = document.getElementById('gradientTo');
    if (!fromSel || !toSel) return;

    fromSel.innerHTML = '';
    toSel.innerHTML = '';

    for (const [tag, data] of Object.entries(this.palette)) {
      const opt1 = new Option(`${tag} - ${data.name}`, tag);
      const opt2 = new Option(`${tag} - ${data.name}`, tag);
      fromSel.appendChild(opt1);
      toSel.appendChild(opt2);
    }

    // Default: A to C
    fromSel.value = 'A';
    toSel.value = 'C';

    this.updateGradientPreview();
    fromSel.addEventListener('change', () => this.updateGradientPreview());
    toSel.addEventListener('change', () => this.updateGradientPreview());
  }

  updateGradientPreview() {
    const from = document.getElementById('gradientFrom')?.value || 'A';
    const to = document.getElementById('gradientTo')?.value || 'C';
    const fromHex = this.palette[from]?.hex || '#C06B3E';
    const toHex = this.palette[to]?.hex || '#E8D5C0';

    const preview = document.getElementById('gradientPreview');
    if (preview) {
      preview.style.background = `linear-gradient(to right, ${fromHex}, ${toHex})`;
    }
  }

  applyGradient() {
    if (!this.grid || !this.canvas) return;

    const from = document.getElementById('gradientFrom')?.value || 'A';
    const to = document.getElementById('gradientTo')?.value || 'C';
    const direction = document.getElementById('gradientDirection')?.value || 'row';
    const fromHex = this.palette[from]?.hex || '#C06B3E';
    const toHex = this.palette[to]?.hex || '#E8D5C0';

    const tags = Object.keys(this.palette);

    if (direction === 'all') {
      // Apply gradient across entire quilt (top-left to bottom-right)
      const totalSteps = this.grid.rows * this.grid.cols;
      const gradColors = generateGradient(fromHex, toHex, totalSteps);
      let i = 0;
      for (let r = 0; r < this.grid.rows; r++) {
        for (let c = 0; c < this.grid.cols; c++) {
          const cell = this.grid.getCell(r, c);
          // Find or create a matching tag, or assign to nearest
          const nearestTag = this.findNearestTag(gradColors[i]);
          cell.colorTags[0] = nearestTag;
          cell.colorTag = nearestTag;
          i++;
        }
      }
    } else if (direction === 'row') {
      const gradColors = generateGradient(fromHex, toHex, this.grid.cols);
      for (const cell of this.grid.cells) {
        const nearestTag = this.findNearestTag(gradColors[cell.col]);
        cell.colorTags[0] = nearestTag;
        cell.colorTag = nearestTag;
      }
    } else if (direction === 'col') {
      const gradColors = generateGradient(fromHex, toHex, this.grid.rows);
      for (const cell of this.grid.cells) {
        const nearestTag = this.findNearestTag(gradColors[cell.row]);
        cell.colorTags[0] = nearestTag;
        cell.colorTag = nearestTag;
      }
    } else if (direction === 'diag') {
      const steps = this.grid.rows + this.grid.cols - 1;
      const gradColors = generateGradient(fromHex, toHex, steps);
      for (const cell of this.grid.cells) {
        const diagIdx = cell.row + cell.col;
        const nearestTag = this.findNearestTag(gradColors[diagIdx]);
        cell.colorTags[0] = nearestTag;
        cell.colorTag = nearestTag;
      }
    }

    this.saveState();
    this.canvas.render();
  }

  findNearestTag(targetHex) {
    const target = hexToHSL(targetHex);
    let bestTag = 'A';
    let bestDist = Infinity;

    for (const [tag, data] of Object.entries(this.palette)) {
      const hsl = hexToHSL(data.hex);
      const dist = Math.abs(target.h - hsl.h) + Math.abs(target.s - hsl.s) * 2 + Math.abs(target.l - hsl.l) * 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestTag = tag;
      }
    }
    return bestTag;
  }

  saveState() {
    if (this.grid) {
      this.history.push(this.grid.toJSON());
    }
  }

  undo() {
    const state = this.history.undo();
    if (state && this.canvas) {
      this.grid = Grid.fromJSON(state);
      this.canvas.updateGrid(this.grid);
    }
  }

  redo() {
    const state = this.history.redo();
    if (state && this.canvas) {
      this.grid = Grid.fromJSON(state);
      this.canvas.updateGrid(this.grid);
    }
  }

  togglePreview() {
    if (!this.canvas) return;
    const btn = document.getElementById('previewBtn');
    const isPreview = btn.classList.toggle('active');
    this.canvas.setPreviewMode(isPreview);
    document.getElementById('bottomBar').style.opacity = isPreview ? '0.3' : '1';
  }
}

const app = new App();
