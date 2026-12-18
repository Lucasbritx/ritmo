export function landscape(ctx) {
  let seed = 13,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  let g = ctx.createLinearGradient(0, 0, 0, 87);
  ["#392777", "#8453d9", "#ed8aba", "#ffd291"].forEach((c, i) =>
    g.addColorStop(i / 3, c),
  );
  rect(0, 0, 540, 110, g);
  for (let i = 0; i < 105; i++) {
    let x = rand() * 540,
      y = rand() * 48;
    rect(x, y, 1, 1, "#fff6dc");
    if (i % 12 == 0) {
      rect(x - 2, y, 5, 1, "white");
      rect(x, y - 2, 1, 5, "white");
    }
  }
  for (let i = -18; i <= 18; i++) {
    let r = Math.round(Math.sqrt(324 - i * i));
    rect(376 - r, 51 + i, 2 * r, 1, "#fff1b4");
  }
  for (let i = 0; i < 24; i++)
    rect(
      rand() * 540,
      35 + rand() * 33,
      6 + Math.floor(rand() * 42),
      1 + Math.floor(rand() * 2),
      "#ffcbce77",
    );
  ["#ad66b9", "#7447ac", "#50358e", "#251e55"].forEach((c, j) => {
    let noise = 0;
    for (let x = 0; x < 540; x++) {
      noise = noise * 0.94 + rand() * 2 - 1;
      let y =
        j == 3
          ? Math.min(
              106,
              48 + Math.abs(x - 461) * 0.54,
              69 + Math.abs(x - 267) * 0.45,
            ) + noise
          : 65 +
            j * 11 +
            11 * Math.sin(x / 24 + j * 4) +
            6 * Math.sin(x / 11 + j) +
            noise;
      rect(x, y, 1, 110, c);
      if (j >= 2 && rand() < 0.09 && Math.abs(x - 461) > 19) {
        let h = Math.floor(rand() * 18 + 6);
        for (let k = 0; k < h; k++) {
          let w = Math.floor(k * 0.21 * (k % 5 === 0 ? 0.6 : 1));
          rect(x - w, y - h + k, 2 * w + 1, 1, c);
        }
      }
    }
  });
  rect(461, 23, 2, 29, "#291c51");
  for (let i = 0; i < 12; i++)
    rect(463, 23 + i, 18 - Math.min(i, 11 - i), 1, "#ffcc56");
}
