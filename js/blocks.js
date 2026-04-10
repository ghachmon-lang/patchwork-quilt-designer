// Block Pattern Library
// Each block is defined as a set of pieces with geometry relative to a unit cell (0-1 range)
// Pieces are polygons defined by vertices, each with a colorSlot (which color tag position it uses)

export const BLOCKS = {
  solid: {
    name: 'Solid',
    pieces: [
      { vertices: [[0,0],[1,0],[1,1],[0,1]], colorSlot: 0 }
    ]
  },

  hst: {
    name: 'Half-Square Triangle',
    pieces: [
      { vertices: [[0,0],[1,0],[0,1]], colorSlot: 0 },
      { vertices: [[1,0],[1,1],[0,1]], colorSlot: 1 }
    ]
  },

  ninePatch: {
    name: 'Nine Patch',
    pieces: [
      // Row 1
      { vertices: [[0,0],[.333,0],[.333,.333],[0,.333]], colorSlot: 0 },
      { vertices: [[.333,0],[.667,0],[.667,.333],[.333,.333]], colorSlot: 1 },
      { vertices: [[.667,0],[1,0],[1,.333],[.667,.333]], colorSlot: 0 },
      // Row 2
      { vertices: [[0,.333],[.333,.333],[.333,.667],[0,.667]], colorSlot: 1 },
      { vertices: [[.333,.333],[.667,.333],[.667,.667],[.333,.667]], colorSlot: 0 },
      { vertices: [[.667,.333],[1,.333],[1,.667],[.667,.667]], colorSlot: 1 },
      // Row 3
      { vertices: [[0,.667],[.333,.667],[.333,1],[0,1]], colorSlot: 0 },
      { vertices: [[.333,.667],[.667,.667],[.667,1],[.333,1]], colorSlot: 1 },
      { vertices: [[.667,.667],[1,.667],[1,1],[.667,1]], colorSlot: 0 },
    ]
  },

  logCabin: {
    name: 'Log Cabin',
    pieces: [
      // Center
      { vertices: [[.375,.375],[.625,.375],[.625,.625],[.375,.625]], colorSlot: 0 },
      // Ring 1
      { vertices: [[.375,.25],[.625,.25],[.625,.375],[.375,.375]], colorSlot: 1 },
      { vertices: [[.625,.25],[.75,.25],[.75,.625],[.625,.625]], colorSlot: 2 },
      { vertices: [[.375,.625],[.75,.625],[.75,.75],[.375,.75]], colorSlot: 1 },
      { vertices: [[.25,.375],[.375,.375],[.375,.75],[.25,.75]], colorSlot: 2 },
      // Ring 2
      { vertices: [[.25,.125],[.75,.125],[.75,.25],[.25,.25]], colorSlot: 1 },
      { vertices: [[.75,.125],[.875,.125],[.875,.75],[.75,.75]], colorSlot: 2 },
      { vertices: [[.25,.75],[.875,.75],[.875,.875],[.25,.875]], colorSlot: 1 },
      { vertices: [[.125,.25],[.25,.25],[.25,.875],[.125,.875]], colorSlot: 2 },
      // Ring 3
      { vertices: [[.125,0],[.875,0],[.875,.125],[.125,.125]], colorSlot: 1 },
      { vertices: [[.875,0],[1,0],[1,.875],[.875,.875]], colorSlot: 2 },
      { vertices: [[.125,.875],[1,.875],[1,1],[.125,1]], colorSlot: 1 },
      { vertices: [[0,.125],[.125,.125],[.125,1],[0,1]], colorSlot: 2 },
      { vertices: [[0,0],[.125,0],[.125,.125],[0,.125]], colorSlot: 2 },
    ]
  },

  flyingGeese: {
    name: 'Flying Geese',
    pieces: [
      // Top goose
      { vertices: [[0,0],[1,0],[.5,.25]], colorSlot: 0 },
      { vertices: [[0,0],[.5,.25],[0,.25]], colorSlot: 1 },
      { vertices: [[1,0],[1,.25],[.5,.25]], colorSlot: 1 },
      // Middle goose
      { vertices: [[0,.25],[1,.25],[.5,.5]], colorSlot: 0 },
      { vertices: [[0,.25],[.5,.5],[0,.5]], colorSlot: 1 },
      { vertices: [[1,.25],[1,.5],[.5,.5]], colorSlot: 1 },
      // Third goose
      { vertices: [[0,.5],[1,.5],[.5,.75]], colorSlot: 0 },
      { vertices: [[0,.5],[.5,.75],[0,.75]], colorSlot: 1 },
      { vertices: [[1,.5],[1,.75],[.5,.75]], colorSlot: 1 },
      // Bottom goose
      { vertices: [[0,.75],[1,.75],[.5,1]], colorSlot: 0 },
      { vertices: [[0,.75],[.5,1],[0,1]], colorSlot: 1 },
      { vertices: [[1,.75],[1,1],[.5,1]], colorSlot: 1 },
    ]
  },

  pinwheel: {
    name: 'Pinwheel',
    pieces: [
      // Top-left
      { vertices: [[0,0],[.5,0],[.5,.5]], colorSlot: 0 },
      { vertices: [[0,0],[.5,.5],[0,.5]], colorSlot: 1 },
      // Top-right
      { vertices: [[.5,0],[1,0],[.5,.5]], colorSlot: 1 },
      { vertices: [[1,0],[1,.5],[.5,.5]], colorSlot: 0 },
      // Bottom-left
      { vertices: [[0,.5],[.5,.5],[0,1]], colorSlot: 1 },
      { vertices: [[.5,.5],[.5,1],[0,1]], colorSlot: 0 },
      // Bottom-right
      { vertices: [[.5,.5],[1,.5],[1,1]], colorSlot: 0 },
      { vertices: [[.5,.5],[1,1],[.5,1]], colorSlot: 1 },
    ]
  },

  star: {
    name: 'Ohio Star',
    pieces: [
      // Corners
      { vertices: [[0,0],[.333,0],[.333,.333],[0,.333]], colorSlot: 1 },
      { vertices: [[.667,0],[1,0],[1,.333],[.667,.333]], colorSlot: 1 },
      { vertices: [[0,.667],[.333,.667],[.333,1],[0,1]], colorSlot: 1 },
      { vertices: [[.667,.667],[1,.667],[1,1],[.667,1]], colorSlot: 1 },
      // Center
      { vertices: [[.333,.333],[.667,.333],[.667,.667],[.333,.667]], colorSlot: 0 },
      // Star points - top
      { vertices: [[.333,0],[.667,0],[.5,.333]], colorSlot: 0 },
      { vertices: [[.333,0],[.5,.333],[.333,.333]], colorSlot: 1 },
      { vertices: [[.667,0],[.667,.333],[.5,.333]], colorSlot: 1 },
      // Star points - right
      { vertices: [[1,.333],[1,.667],[.667,.5]], colorSlot: 0 },
      { vertices: [[1,.333],[.667,.5],[.667,.333]], colorSlot: 1 },
      { vertices: [[1,.667],[.667,.667],[.667,.5]], colorSlot: 1 },
      // Star points - bottom
      { vertices: [[.333,1],[.667,1],[.5,.667]], colorSlot: 0 },
      { vertices: [[.333,1],[.333,.667],[.5,.667]], colorSlot: 1 },
      { vertices: [[.667,1],[.5,.667],[.667,.667]], colorSlot: 1 },
      // Star points - left
      { vertices: [[0,.333],[0,.667],[.333,.5]], colorSlot: 0 },
      { vertices: [[0,.333],[.333,.333],[.333,.5]], colorSlot: 1 },
      { vertices: [[0,.667],[.333,.5],[.333,.667]], colorSlot: 1 },
    ]
  },

  churnDash: {
    name: 'Churn Dash',
    pieces: [
      // Corner HSTs
      { vertices: [[0,0],[.333,0],[0,.333]], colorSlot: 0 },
      { vertices: [[.333,0],[.333,.333],[0,.333]], colorSlot: 1 },
      { vertices: [[.667,0],[1,0],[1,.333]], colorSlot: 0 },
      { vertices: [[.667,0],[.667,.333],[1,.333]], colorSlot: 1 },
      { vertices: [[0,.667],[.333,1],[0,1]], colorSlot: 0 },
      { vertices: [[.333,.667],[.333,1],[0,.667]], colorSlot: 1 },
      { vertices: [[1,.667],[1,1],[.667,1]], colorSlot: 0 },
      { vertices: [[.667,.667],[1,.667],[.667,1]], colorSlot: 1 },
      // Edge rectangles
      { vertices: [[.333,0],[.667,0],[.667,.333],[.333,.333]], colorSlot: 0 },
      { vertices: [[0,.333],[.333,.333],[.333,.667],[0,.667]], colorSlot: 0 },
      { vertices: [[.667,.333],[1,.333],[1,.667],[.667,.667]], colorSlot: 0 },
      { vertices: [[.333,.667],[.667,.667],[.667,1],[.333,1]], colorSlot: 0 },
      // Center
      { vertices: [[.333,.333],[.667,.333],[.667,.667],[.333,.667]], colorSlot: 1 },
    ]
  },

  bearPaw: {
    name: 'Bear Paw',
    pieces: [
      // Top-left paw
      { vertices: [[0,0],[.25,0],[0,.25]], colorSlot: 0 },
      { vertices: [[.25,0],[.25,.25],[0,.25]], colorSlot: 1 },
      { vertices: [[.25,0],[.5,0],[.25,.25]], colorSlot: 0 },
      { vertices: [[.5,0],[.5,.25],[.25,.25]], colorSlot: 1 },
      { vertices: [[0,.25],[.25,.25],[0,.5]], colorSlot: 0 },
      { vertices: [[.25,.25],[.25,.5],[0,.5]], colorSlot: 1 },
      { vertices: [[.25,.25],[.5,.25],[.5,.5],[.25,.5]], colorSlot: 0 },
      // Top-right paw
      { vertices: [[.5,0],[.75,0],[.75,.25]], colorSlot: 1 },
      { vertices: [[.5,0],[.5,.25],[.75,.25]], colorSlot: 0 },
      { vertices: [[.75,0],[1,0],[1,.25]], colorSlot: 1 },
      { vertices: [[.75,0],[.75,.25],[1,.25]], colorSlot: 0 },
      { vertices: [[.75,.25],[1,.25],[1,.5]], colorSlot: 1 },
      { vertices: [[.75,.25],[.75,.5],[1,.5]], colorSlot: 0 },
      { vertices: [[.5,.25],[.75,.25],[.75,.5],[.5,.5]], colorSlot: 0 },
      // Center cross
      { vertices: [[.5,.5],[.5,0],[.5,.5]], colorSlot: 1 }, // placeholder
      { vertices: [[.25,.5],[.5,.5],[.5,.75],[.25,.75]], colorSlot: 1 },
      { vertices: [[.5,.25],[.75,.25],[.75,.5],[.5,.5]], colorSlot: 1 },
      // Bottom-left paw
      { vertices: [[0,.5],[.25,.5],[0,.75]], colorSlot: 0 },
      { vertices: [[.25,.5],[.25,.75],[0,.75]], colorSlot: 1 },
      { vertices: [[.25,.5],[.5,.5],[.5,.75],[.25,.75]], colorSlot: 0 },
      { vertices: [[0,.75],[.25,.75],[0,1]], colorSlot: 0 },
      { vertices: [[.25,.75],[.25,1],[0,1]], colorSlot: 1 },
      { vertices: [[.25,.75],[.5,.75],[.5,1],[.25,1]], colorSlot: 1 },
      // Bottom-right paw
      { vertices: [[.5,.5],[.75,.5],[.75,.75],[.5,.75]], colorSlot: 0 },
      { vertices: [[.75,.5],[1,.5],[1,.75]], colorSlot: 1 },
      { vertices: [[.75,.5],[.75,.75],[1,.75]], colorSlot: 0 },
      { vertices: [[.5,.75],[.75,.75],[.75,1],[.5,1]], colorSlot: 1 },
      { vertices: [[.75,.75],[1,.75],[1,1]], colorSlot: 1 },
      { vertices: [[.75,.75],[.75,1],[1,1]], colorSlot: 0 },
      // Center
      { vertices: [[.375,.375],[.625,.375],[.625,.625],[.375,.625]], colorSlot: 1 },
    ]
  },

  fourPatch: {
    name: 'Four Patch',
    pieces: [
      { vertices: [[0,0],[.5,0],[.5,.5],[0,.5]], colorSlot: 0 },
      { vertices: [[.5,0],[1,0],[1,.5],[.5,.5]], colorSlot: 1 },
      { vertices: [[0,.5],[.5,.5],[.5,1],[0,1]], colorSlot: 1 },
      { vertices: [[.5,.5],[1,.5],[1,1],[.5,1]], colorSlot: 0 },
    ]
  },

  railFence: {
    name: 'Rail Fence',
    pieces: [
      { vertices: [[0,0],[1,0],[1,.333],[0,.333]], colorSlot: 0 },
      { vertices: [[0,.333],[1,.333],[1,.667],[0,.667]], colorSlot: 1 },
      { vertices: [[0,.667],[1,.667],[1,1],[0,1]], colorSlot: 2 },
    ]
  },

  bowtie: {
    name: 'Bowtie',
    pieces: [
      // Top-left triangle
      { vertices: [[0,0],[.5,0],[.5,.5],[0,.5]], colorSlot: 1 },
      // Top-right
      { vertices: [[.5,0],[1,0],[.5,.5]], colorSlot: 0 },
      { vertices: [[1,0],[1,.5],[.5,.5]], colorSlot: 1 },
      // Bottom-left
      { vertices: [[0,.5],[.5,.5],[0,1]], colorSlot: 0 },
      { vertices: [[.5,.5],[.5,1],[0,1]], colorSlot: 1 },
      // Bottom-right
      { vertices: [[.5,.5],[1,.5],[1,1],[.5,1]], colorSlot: 1 },
    ]
  },

  hourGlass: {
    name: 'Hourglass',
    pieces: [
      // Top
      { vertices: [[0,0],[1,0],[.5,.5]], colorSlot: 0 },
      // Right
      { vertices: [[1,0],[1,1],[.5,.5]], colorSlot: 1 },
      // Bottom
      { vertices: [[0,1],[1,1],[.5,.5]], colorSlot: 0 },
      // Left
      { vertices: [[0,0],[0,1],[.5,.5]], colorSlot: 1 },
    ]
  },

  windmill: {
    name: 'Windmill',
    pieces: [
      { vertices: [[0,0],[.5,0],[.5,.5]], colorSlot: 0 },
      { vertices: [[0,0],[.5,.5],[0,.5]], colorSlot: 1 },
      { vertices: [[.5,0],[1,0],[.5,.5]], colorSlot: 1 },
      { vertices: [[1,0],[1,.5],[.5,.5]], colorSlot: 0 },
      { vertices: [[0,.5],[.5,.5],[.5,1]], colorSlot: 0 },
      { vertices: [[0,.5],[0,1],[.5,1]], colorSlot: 1 },
      { vertices: [[.5,.5],[1,.5],[.5,1]], colorSlot: 1 },
      { vertices: [[1,.5],[1,1],[.5,1]], colorSlot: 0 },
    ]
  },

  diamond: {
    name: 'Diamond in Square',
    pieces: [
      // Center diamond
      { vertices: [[.5,0],[1,.5],[.5,1],[0,.5]], colorSlot: 0 },
      // Corner triangles
      { vertices: [[0,0],[.5,0],[0,.5]], colorSlot: 1 },
      { vertices: [[.5,0],[1,0],[1,.5]], colorSlot: 1 },
      { vertices: [[1,.5],[1,1],[.5,1]], colorSlot: 1 },
      { vertices: [[0,.5],[.5,1],[0,1]], colorSlot: 1 },
    ]
  },

  strips: {
    name: 'Vertical Strips',
    pieces: [
      { vertices: [[0,0],[.25,0],[.25,1],[0,1]], colorSlot: 0 },
      { vertices: [[.25,0],[.5,0],[.5,1],[.25,1]], colorSlot: 1 },
      { vertices: [[.5,0],[.75,0],[.75,1],[.5,1]], colorSlot: 0 },
      { vertices: [[.75,0],[1,0],[1,1],[.75,1]], colorSlot: 1 },
    ]
  },
};

// Get block names for display
export function getBlockList() {
  return Object.entries(BLOCKS).map(([id, block]) => ({
    id,
    name: block.name,
  }));
}

// Get max color slots used by a block
export function getBlockColorSlots(blockId) {
  const block = BLOCKS[blockId];
  if (!block) return 1;
  const slots = new Set(block.pieces.map(p => p.colorSlot));
  return slots.size;
}
