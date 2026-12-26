/**
 * Minimal QR Code generator (Model 2, byte mode, error-correction level M,
 * versions 1-6). Written for this project so tickets work offline with no
 * external dependency. Renders to a <canvas> or returns the module matrix.
 * Payload limit: 106 bytes (version 6-M). Longer text is truncated by caller.
 */
const MedCareQR = (() => {
  'use strict';

  // version -> { total codewords, ec per block, blocks, data codewords per block, alignment centers, remainder bits }
  const SPECS = {
    1: { ec: 10, blocks: 1, dataPerBlock: 16, align: [], remainder: 0 },
    2: { ec: 16, blocks: 1, dataPerBlock: 28, align: [6, 18], remainder: 7 },
    3: { ec: 26, blocks: 1, dataPerBlock: 44, align: [6, 22], remainder: 7 },
    4: { ec: 18, blocks: 2, dataPerBlock: 32, align: [6, 26], remainder: 7 },
    5: { ec: 24, blocks: 2, dataPerBlock: 43, align: [6, 30], remainder: 7 },
    6: { ec: 16, blocks: 4, dataPerBlock: 27, align: [6, 34], remainder: 7 },
  };

  // GF(256) tables, primitive polynomial x^8+x^4+x^3+x^2+1 (0x11d)
  const EXP = new Array(512); const LOG = new Array(256);
  (function buildTables() {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
  })();
  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i += 1) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= gfMul(poly[j], EXP[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly; // coefficients, highest degree last-ish (constant first)
  }

  function rsRemainder(data, ecLength) {
    const gen = rsGenerator(ecLength);
    const result = new Array(ecLength).fill(0);
    for (const byte of data) {
      const factor = byte ^ result.shift();
      result.push(0);
      for (let i = 0; i < ecLength; i += 1) {
        result[i] ^= gfMul(gen[ecLength - 1 - i] || 0, factor);
      }
    }
    return result;
  }

  function encodeDataCodewords(bytes, version) {
    const spec = SPECS[version];
    const capacityBits = spec.dataPerBlock * spec.blocks * 8;
    const bits = [];
    const push = (value, length) => {
      for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
    };
    push(0b0100, 4);            // byte mode
    push(bytes.length, 8);      // length (versions 1-9)
    bytes.forEach((b) => push(b, 8));
    push(0, Math.min(4, capacityBits - bits.length)); // terminator
    while (bits.length % 8) bits.push(0);
    const pads = [0xec, 0x11];
    for (let i = 0; bits.length < capacityBits; i += 1) push(pads[i % 2], 8);
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      codewords.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
    }
    return codewords;
  }

  function finalCodewords(bytes, version) {
    const spec = SPECS[version];
    const data = encodeDataCodewords(bytes, version);
    const blocks = [];
    for (let b = 0; b < spec.blocks; b += 1) {
      const blockData = data.slice(b * spec.dataPerBlock, (b + 1) * spec.dataPerBlock);
      blocks.push({ data: blockData, ec: rsRemainder(blockData, spec.ec) });
    }
    const out = [];
    for (let i = 0; i < spec.dataPerBlock; i += 1) blocks.forEach((b) => out.push(b.data[i]));
    for (let i = 0; i < spec.ec; i += 1) blocks.forEach((b) => out.push(b.ec[i]));
    return out;
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  function buildMatrix(bytes, version) {
    const spec = SPECS[version];
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(null));
    const set = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) modules[r][c] = v; };

    function finder(r0, c0) {
      for (let r = -1; r <= 7; r += 1) {
        for (let c = -1; c <= 7; c += 1) {
          const inRing = (r === 0 || r === 6 || c === 0 || c === 6) && r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          set(r0 + r, c0 + c, inRing || inCore ? 1 : 0);
        }
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      set(6, i, i % 2 === 0 ? 1 : 0);
      set(i, 6, i % 2 === 0 ? 1 : 0);
    }
    // Alignment patterns
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (modules[r][c] !== null) continue; // overlaps finder area
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
          }
        }
      }
    }
    // Reserve format info areas + dark module
    for (let i = 0; i < 9; i += 1) {
      if (modules[8][i] === null) modules[8][i] = 0;
      if (modules[i][8] === null) modules[i][8] = 0;
    }
    for (let i = 0; i < 8; i += 1) {
      if (modules[8][size - 1 - i] === null) modules[8][size - 1 - i] = 0;
      if (modules[size - 1 - i][8] === null) modules[size - 1 - i][8] = 0;
    }
    modules[size - 8][8] = 1; // dark module

    // Data bit stream
    const codewords = finalCodewords(bytes, version);
    const bits = [];
    codewords.forEach((cw) => { for (let i = 7; i >= 0; i -= 1) bits.push((cw >>> i) & 1); });
    for (let i = 0; i < spec.remainder; i += 1) bits.push(0);

    // Try each mask, score with simplified penalty (runs + 2x2 blocks + balance)
    let best = null;
    for (let mask = 0; mask < 8; mask += 1) {
      const m = modules.map((row) => row.slice());
      let bitIndex = 0;
      let upward = true;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col -= 1;
        for (let i = 0; i < size; i += 1) {
          const row = upward ? size - 1 - i : i;
          for (const c of [col, col - 1]) {
            if (m[row][c] === null) {
              let bit = bitIndex < bits.length ? bits[bitIndex] : 0;
              bitIndex += 1;
              if (MASKS[mask](row, c)) bit ^= 1;
              m[row][c] = bit;
            }
          }
        }
        upward = !upward;
      }
      placeFormat(m, size, mask);
      const score = penalty(m, size);
      if (!best || score < best.score) best = { matrix: m, score, mask };
    }
    return best.matrix;
  }

  function placeFormat(m, size, mask) {
    // EC level M indicator = 00; format data = 00 + mask(3 bits); BCH(15,5), mask 0x5412
    const data = mask; // 00mmm
    let rem = data;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    const format = ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
    const bit = (i) => (format >>> i) & 1;
    // First copy around top-left finder
    const positions1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    positions1.forEach(([r, c], i) => { m[r][c] = bit(14 - i); });
    // Second copy split along other finders
    for (let i = 0; i < 8; i += 1) m[8][size - 1 - i] = bit(i);
    for (let i = 8; i < 15; i += 1) m[size - 15 + i][8] = bit(i);
    m[size - 8][8] = 1;
  }

  function penalty(m, size) {
    let score = 0;
    const lines = [];
    for (let r = 0; r < size; r += 1) lines.push(m[r]);
    for (let c = 0; c < size; c += 1) lines.push(m.map((row) => row[c]));
    for (const line of lines) {
      let run = 1;
      for (let i = 1; i <= size; i += 1) {
        if (i < size && line[i] === line[i - 1]) run += 1;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
    }
    for (let r = 0; r < size - 1; r += 1) {
      for (let c = 0; c < size - 1; c += 1) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    const dark = m.flat().filter(Boolean).length;
    score += Math.abs((dark * 100) / (size * size) - 50) / 5 * 10;
    return score;
  }

  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    for (let version = 1; version <= 6; version += 1) {
      const spec = SPECS[version];
      const capacity = spec.dataPerBlock * spec.blocks - 2; // mode+length overhead ~2 bytes
      if (bytes.length <= capacity) return { matrix: buildMatrix(bytes, version), version };
    }
    throw new Error('Text too long for QR (max 106 bytes).');
  }

  function draw(canvas, text, pixelSize = 220) {
    const { matrix } = encode(text);
    const size = matrix.length;
    const quiet = 4;
    const scale = Math.max(1, Math.floor(pixelSize / (size + quiet * 2)));
    const dim = (size + quiet * 2) * scale;
    canvas.width = dim; canvas.height = dim;
    canvas.style.width = `${dim}px`; canvas.style.height = `${dim}px`;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#0f2a3d';
    matrix.forEach((row, r) => row.forEach((v, c) => {
      if (v) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    }));
    return matrix;
  }

  return { encode, draw };
})();

export default MedCareQR;
