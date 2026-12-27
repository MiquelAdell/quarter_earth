"use strict";
// Draws the QR code of an address. Each game has its own code, so it cannot be
// a file like qr.svg, and the game must also work without a connection.
// It only writes version 3 with error correction M, which holds 42 bytes.
const qr = (() => {
  const SIZE = 29,
    DATA = 44,
    CHECK = 26,
    CAPACITY = 42,
    QUIET = 4;
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // Arithmetic in GF(256), for the Reed-Solomon codewords.
  const EXP = range(255).reduce(
    (list) => [...list, (list.at(-1) << 1) ^ (list.at(-1) > 127 ? 0x11d : 0)],
    [1],
  );
  const multiply = (a, b) =>
    a && b ? EXP[(EXP.indexOf(a) + EXP.indexOf(b)) % 255] : 0;
  function checkwords(data) {
    // The generator, without its leading 1.
    const generator = range(CHECK).reduce(
      (poly, i) =>
        [...poly, 0].map((c, k) => c ^ (k ? multiply(poly[k - 1], EXP[i]) : 0)),
      [1],
    ).slice(1);
    return data.reduce((rest, byte) => {
      const factor = byte ^ rest[0];
      return generator.map((g, i) => (rest[i + 1] ?? 0) ^ multiply(g, factor));
    }, Array(CHECK).fill(0));
  }
  function codewords(text) {
    const bytes = [...new TextEncoder().encode(text)];
    if (bytes.length > CAPACITY) throw Error("Too long for the QR code");
    const binary = (value, width) => value.toString(2).padStart(width, "0");
    const bits =
      binary(4, 4) + binary(bytes.length, 8) + bytes.map((b) => binary(b, 8)).join("") + "0000";
    const used = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
    const padding = range(DATA - used.length).map((i) => (i % 2 ? 0x11 : 0xec));
    const data = [...used, ...padding];
    return [...data, ...checkwords(data)];
  }

  // The fixed patterns. Undefined cells hold the data.
  function frame() {
    const cells = range(SIZE).map(() => Array(SIZE).fill(undefined));
    const square = (top, left, radius, dark) => {
      for (let y = -radius; y <= radius; y++)
        for (let x = -radius; x <= radius; x++)
          if (cells[top + y] && left + x >= 0 && left + x < SIZE)
            cells[top + y][left + x] = dark(Math.max(Math.abs(x), Math.abs(y)));
    };
    for (const i of range(SIZE)) cells[6][i] = cells[i][6] = i % 2 === 0;
    for (const [y, x] of [[3, 3], [3, SIZE - 4], [SIZE - 4, 3]])
      square(y, x, 4, (d) => d !== 2 && d !== 4);
    square(SIZE - 7, SIZE - 7, 2, (d) => d !== 1);
    return cells;
  }
  const MASKS = [
    (y, x) => (y + x) % 2,
    (y) => y % 2,
    (y, x) => x % 3,
    (y, x) => (y + x) % 3,
    (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
    (y, x) => ((y * x) % 2) + ((y * x) % 3),
    (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2,
    (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2,
  ];
  // Level M is 00, so the format is only the number of the mask.
  function format(mask) {
    const rest = range(10).reduce((r) => (r << 1) ^ (r >> 9 ? 0x537 : 0), mask);
    return ((mask << 10) | rest) ^ 0x5412;
  }
  function draw(words, mask) {
    const cells = frame();
    const bits = format(mask);
    for (const i of range(15)) {
      const dark = !!((bits >> i) & 1);
      cells[i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i][8] = dark;
      cells[8][i < 8 ? SIZE - 1 - i : i < 9 ? 7 : 14 - i] = dark;
    }
    cells[SIZE - 8][8] = true;
    const stream = words.flatMap((w) => range(8).map((i) => (w >> (7 - i)) & 1));
    let next = 0;
    let up = true;
    for (let right = SIZE - 1; right > 0; right -= 2) {
      if (right === 6) right--;
      for (const step of range(SIZE)) {
        const y = up ? SIZE - 1 - step : step;
        for (const x of [right, right - 1])
          if (cells[y][x] === undefined)
            cells[y][x] = !!(stream[next++] ?? 0) !== !MASKS[mask](y, x);
      }
      up = !up;
    }
    return cells;
  }
  // Long runs and solid blocks are harder to scan.
  function penalty(cells) {
    const lines = [...cells, ...cells.map((_, x) => cells.map((row) => row[x]))];
    const runs = lines
      .flatMap((line) => line.map(Number).join("").match(/0{5,}|1{5,}/g) ?? [])
      .reduce((sum, run) => sum + run.length - 2, 0);
    const blocks = cells
      .slice(1)
      .flatMap((row, y) =>
        row.slice(1).filter((c, x) => [cells[y][x], cells[y][x + 1], row[x]].every((o) => o === c)),
      ).length;
    return runs + 3 * blocks;
  }
  function matrix(text) {
    const words = codewords(text);
    return MASKS.map((_, mask) => draw(words, mask))
      .map((cells) => ({ cells, score: penalty(cells) }))
      .reduce((best, one) => (one.score < best.score ? one : best)).cells;
  }
  function svg(text) {
    const side = SIZE + 2 * QUIET;
    const path = matrix(text)
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + QUIET} ${y + QUIET}h1v1h-1z` : "")))
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#102641" d="${path}"/></svg>`;
  }
  return { matrix, svg };
})();
