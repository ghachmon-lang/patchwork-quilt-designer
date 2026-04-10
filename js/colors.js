// Color system - tags, palette, HSL utilities

export const DEFAULT_PALETTE = {
  A: { hex: '#C06B3E', name: 'Terracotta' },
  B: { hex: '#7A8B6F', name: 'Sage' },
  C: { hex: '#E8D5C0', name: 'Cream' },
  D: { hex: '#5B4A3F', name: 'Dark Brown' },
  E: { hex: '#D4A574', name: 'Tan' },
  F: { hex: '#8B4513', name: 'Saddle Brown' },
  G: { hex: '#BC8F8F', name: 'Rosy Brown' },
  H: { hex: '#F5DEB3', name: 'Wheat' },
};

// HSL conversion utilities
export function hexToHSL(hex) {
  hex = hex.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function adjustSaturation(hex, saturationDelta) {
  const hsl = hexToHSL(hex);
  hsl.s = Math.max(0, Math.min(100, hsl.s + saturationDelta));
  return hslToHex(hsl.h, hsl.s, hsl.l);
}

export function adjustLightness(hex, lightnessDelta) {
  const hsl = hexToHSL(hex);
  hsl.l = Math.max(0, Math.min(100, hsl.l + lightnessDelta));
  return hslToHex(hsl.h, hsl.s, hsl.l);
}

// Interpolate between two hex colors
export function lerpColor(hex1, hex2, t) {
  const hsl1 = hexToHSL(hex1);
  const hsl2 = hexToHSL(hex2);

  // Handle hue wrapping
  let h1 = hsl1.h, h2 = hsl2.h;
  if (Math.abs(h2 - h1) > 180) {
    if (h1 < h2) h1 += 360;
    else h2 += 360;
  }

  const h = ((1 - t) * h1 + t * h2) % 360;
  const s = (1 - t) * hsl1.s + t * hsl2.s;
  const l = (1 - t) * hsl1.l + t * hsl2.l;

  return hslToHex(Math.round(h), Math.round(s), Math.round(l));
}

// Generate a gradient array between two colors
export function generateGradient(hex1, hex2, steps) {
  const colors = [];
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0 : i / (steps - 1);
    colors.push(lerpColor(hex1, hex2, t));
  }
  return colors;
}

// Extract dominant colors from an image using canvas sampling
export function extractColorsFromImage(imgElement, count = 6) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const size = 100; // sample at low res for speed
  canvas.width = size;
  canvas.height = size;
  ctx.drawImage(imgElement, 0, 0, size, size);

  const imageData = ctx.getImageData(0, 0, size, size).data;
  const pixels = [];

  for (let i = 0; i < imageData.length; i += 4) {
    pixels.push([imageData[i], imageData[i + 1], imageData[i + 2]]);
  }

  // Simple k-means-ish clustering via median cut
  return medianCut(pixels, count).map(rgb => {
    const hex = '#' + rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
    return hex;
  });
}

// Median cut color quantization
function medianCut(pixels, targetCount) {
  let buckets = [pixels];

  while (buckets.length < targetCount) {
    // Find the bucket with the widest color range
    let maxRange = -1;
    let maxIdx = 0;

    for (let i = 0; i < buckets.length; i++) {
      const range = getColorRange(buckets[i]);
      if (range.maxSpread > maxRange) {
        maxRange = range.maxSpread;
        maxIdx = i;
      }
    }

    const bucket = buckets.splice(maxIdx, 1)[0];
    const range = getColorRange(bucket);

    // Sort by the channel with the widest spread
    bucket.sort((a, b) => a[range.channel] - b[range.channel]);

    const mid = Math.floor(bucket.length / 2);
    buckets.push(bucket.slice(0, mid));
    buckets.push(bucket.slice(mid));
  }

  // Average each bucket
  return buckets.map(bucket => {
    const avg = [0, 0, 0];
    for (const px of bucket) {
      avg[0] += px[0];
      avg[1] += px[1];
      avg[2] += px[2];
    }
    return avg.map(c => c / bucket.length);
  });
}

function getColorRange(pixels) {
  const mins = [255, 255, 255];
  const maxs = [0, 0, 0];

  for (const px of pixels) {
    for (let c = 0; c < 3; c++) {
      mins[c] = Math.min(mins[c], px[c]);
      maxs[c] = Math.max(maxs[c], px[c]);
    }
  }

  const spreads = [maxs[0] - mins[0], maxs[1] - mins[1], maxs[2] - mins[2]];
  const channel = spreads.indexOf(Math.max(...spreads));
  return { channel, maxSpread: spreads[channel] };
}

// Random hex color
export function randomColor() {
  const h = Math.floor(Math.random() * 360);
  const s = 30 + Math.floor(Math.random() * 50);
  const l = 30 + Math.floor(Math.random() * 40);
  return hslToHex(h, s, l);
}
