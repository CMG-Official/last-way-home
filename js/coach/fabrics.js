import { THREE } from '../kit.js';

// A gathered curtain seen from the aisle. The tie pinches the cloth without
// pulling the hem straight. Colour the folds and woven bands in the same mesh.
export function drape(P, side, x, y, z, width, height, colour, { tie = 0, folds = 4, back = false } = {}) {
  const pos = [], idx = [], cols = [], across = folds * 6;
  const lengths = [0, .025, .044, .28, .54, .598, .64, .84, .92, .94, .972, 1];
  const cloth = new THREE.Color(colour), braid = new THREE.Color('#e5af57');
  for (let j = 0; j < lengths.length - 1; j++) {
    const c = j === 1 || j === 8 || (tie && j === 5) ? braid : cloth;
    for (const t of [lengths[j], lengths[j + 1]]) for (let i = 0; i <= across; i++) {
      const u = i / across, f = Math.sin(u * folds * Math.PI * 2 + t * .56 + .22 * Math.cos(9 * u));
      const pinch = Math.exp(-((t - .62) ** 2) * 20), a = tie * pinch;
      pos.push(x - side * (.026 * f * (1 - .45 * pinch) + .013 * Math.sin(t * 7 + u * 3)),
        y - height * t + .014 * f * t ** 3, z + width * ((u - .5) * (1 - .67 * Math.abs(a)) + a * .27));
      const k = (.75 + .3 * f) * (1 - .14 * pinch) * (.83 + .17 * t);
      cols.push(c.r * k, c.g * k, c.b * k);
      if (t === lengths[j] && i < across) {
        const q = pos.length / 3 - 1, r = q + across + 1;
        const face = [q, q + 1, r, r, q + 1, r + 1];
        idx.push(...(side < 0 ? face : face.slice().reverse()));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (back) {
    idx.push(...idx.slice().reverse());
    g.setIndex(idx);
  }
  P.add('cloth', g, '#ffffff', [0, 0, 0], undefined, 1, { tile: .5 });
  const C = P.by.cloth.at(-1).attributes.color;
  idx.forEach((v, i) => C.setXYZ(i, cols[v * 3], cols[v * 3 + 1], cols[v * 3 + 2]));
}

// Woven eight-point stars with a double selvedge. Reuse the same print on
// several lengths of runner instead of allocating a carriage-length texture.
export function runner(g, w, h) {
  const rust = '#9b3825', blue = '#103c41', honey = '#e4ae5d', cream = '#f6db99';
  const band = (x, c) => { g.fillStyle = c; g.fillRect(w * x, 0, w * (1 - 2 * x), h); };
  const star = (x, y, r, c, n = 8) => {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = Math.PI * i / n, s = (i & 1 ? .54 : 1) * w * r;
      g.lineTo(x * w + Math.cos(a) * s, y * h + Math.sin(a) * s);
    }
    g.fillStyle = c; g.fill();
  };
  band(0, blue); band(.025, honey); band(.04, rust); band(.105, honey);
  band(.116, blue); band(.15, cream); band(.16, '#732923');
  for (let i = 0; i < 24; i++) for (const x of [.073, .927]) star(x, (i + .5) / 24, .032, i % 2 ? honey : cream, 4);
  for (let i = 0; i < 4; i++) {
    const y = (i + .5) / 4;
    for (const [r, c] of [[.317, honey], [.285, blue], [.19, cream], [.163, rust], [.09, honey], [.048, blue]]) star(.5, y, r, c);
    for (const x of [.234, .766]) {
      star(x, y, .049, cream, 4);
      star(x, y - .095, .068, honey); star(x, y - .095, .044, blue);
    }
  }
  for (let j = 0; j < h; j += 2) {
    g.fillStyle = `rgba(32,10,6,${.11 + .06 * Math.cos(j * .72)})`;
    g.fillRect(0, j, w, 1);
  }
}

// A hand-printed tourism poster of the viaduct before the line closed.
export function viaduct(g, w, h) {
  g.save(); g.scale(w / 300, h / 400);
  const ink = '#123638', cream = '#f7dd9f';
  const sky = g.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, '#257477'); sky.addColorStop(.59, '#f5b765'); sky.addColorStop(1, '#cc502d');
  g.fillStyle = cream; g.fillRect(0, 0, 300, 400);
  g.beginPath(); g.rect(8, 8, 284, 384); g.clip();
  g.fillStyle = sky; g.fillRect(0, 0, 300, 400);
  g.fillStyle = cream; g.beginPath(); g.arc(187, 115, 55, 0, 7); g.fill();
  for (const [i, c] of ['#b95736', '#804136', '#2d5550'].entries()) {
    g.beginPath(); g.moveTo(0, 290);
    for (let x = 0; x <= 320; x += 16) g.lineTo(x, 157 + i * 22 + 25 * Math.sin(x * .033 + i * 2) + 13 * Math.sin(x * .09 - i));
    g.lineTo(320, 290); g.fillStyle = c; g.fill();
  }
  g.fillStyle = '#e8964f'; g.fillRect(0, 232, 300, 80);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 3 ? cream : '#874332';
    g.fillRect(164 + Math.sin(i * 8) * 55, 234 + i * 2, 8 + ((i * 37) % 56), 2);
  }
  g.fillStyle = ink; g.fillRect(0, 193, 300, 12);
  for (let x = 0; x < 300; x += 61) {
    g.beginPath(); g.moveTo(x - 4, 202); g.lineTo(x - 4, 267); g.lineTo(x + 4, 267);
    g.arc(x + 30, 235, 26, Math.PI, Math.PI * 2); g.lineTo(x + 57, 267);
    g.lineTo(x + 61, 267); g.lineTo(x + 61, 202); g.fill();
  }
  g.fillRect(68, 179, 44, 12); g.fillRect(75, 173, 5, 10); g.fillRect(96, 174, 17, 7);
  for (let i = 0; i < 4; i++) g.fillRect(116 + i * 43, 180, 40, 11);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = cream; g.fillRect(119 + i * 8.6, 182, 5, 4);
    g.fillStyle = ink;
    const x = i * 17, y = 257 + Math.sin(i * .55) * 30;
    g.beginPath(); g.moveTo(x, y - 53); g.lineTo(x - 17, y + 16); g.lineTo(x + 17, y + 16); g.fill();
    g.fillRect(x - 11, y, 22, 110);
  }
  g.fillRect(0, 292, 300, 110); g.fillStyle = cream; g.textAlign = 'center';
  g.font = 'bold 40px Georgia,serif'; g.fillText('Two Rivers', 150, 344, 258);
  g.font = 'bold 14px sans-serif'; g.fillText('By rail from Port Amber', 150, 372);
  g.restore();
}
