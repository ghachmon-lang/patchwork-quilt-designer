# Quilt Layout Designer - Design Spec

## Overview

A tablet-friendly visual quilt layout tool for quilters with moderate tech comfort. Simpler than EQ8, more capable than PatternJam. Grid-first design with opt-in freeform zones for modern/irregular layouts.

**Target user:** A quilter who wants to plan layouts visually, experiment with color, and walk away with a full cutting plan - without a steep learning curve.

## Architecture

- **Progressive Web App (PWA)** - runs in tablet browser, installable to home screen, works offline
- **Fully client-side** - no backend, no account required
- **Canvas rendering** - using Fabric.js or Konva.js for the interactive design surface
- **Local storage** for saves, with file export/import for backup and sharing

## Design Surface

### Grid Mode (Default)

- User selects quilt size (baby, throw, twin, queen, king, or custom dimensions)
- Configurable grid (rows x columns)
- Tap a cell to assign a block pattern from a built-in library of 15-20 starter blocks: half-square triangle, log cabin, nine-patch, flying geese, pinwheel, star, churn dash, drunkard's path, bear paw, Ohio star, solid/plain, and more added over time
- Tap pieces within a block to assign colors/fabrics via color tags

### Freeform Zones

- Long-press and drag across multiple cells to merge them into a freeform zone
- Inside a merged zone, place custom shapes (triangles, rectangles, strips) from a simple shape toolbar
- Merged zones have a subtle visual border to distinguish them from grid cells
- Shapes within zones are draggable and resizable

### Interactions

- **Pinch to zoom** - in/out of the full quilt
- **Tap** - select a cell or shape
- **Drag** - move shapes within freeform zones
- **Undo/redo** - always available
- **Preview mode** - toggle that hides grid lines and shows the finished quilt, full screen

## Color System

### Color Tags

- Labeled tags (A, B, C...) assigned to pieces
- Changing a tag's color updates every piece using that tag across the entire quilt
- Enables rapid colorway experimentation

### Fabric Palette Builder

- Pick from solid color swatches
- Photograph real fabric to capture its color
- Save palettes for reuse across projects

### Saturation & Value Controls

- Per-color saturation/value slider for adjusting how light or dark a color reads
- Essential for planning value contrast across the quilt

### Gradient Fill Tool

- Select a row, column, or diagonal of blocks
- Auto-distribute a color gradient from light to dark, or between two chosen colors
- Key differentiator - not offered by Prequilt or other current tools

### Photo Palette Extraction

- "Palette from Photo" - select or take a photo
- App extracts 5-8 dominant colors, sorted by saturation/value
- Adjustable count, lock/remove individual colors, tweak saturation
- Extracted palette is saved and assignable via color tags

### Colorway Snapshots

- Save the current color assignment as a named snapshot
- Compare multiple colorway versions side by side
- Randomize unlocked color tags for discovery, lock favorites

## Output & Export

### Layout Image

- High-resolution PNG or PDF of the finished design
- Option to include or hide grid lines

### Block Inventory

- Count of each block type needed

### Fabric Shopping List

- Total yardage per color/fabric
- Seam allowance factored in

### Cutting Instructions

- Piece-by-piece cut sizes for each block type
- Organized by fabric color for batch cutting

### Project Files

- Save/load projects locally on device
- Export/import as file for sharing or backup between devices

## What This Is Not

- Not a pattern marketplace or social platform
- Not a sewing instruction tool - it's for design and planning
- Not trying to replace EQ8 for professional quilters with complex needs
- No backend, no accounts, no subscriptions
