// Calcula una sola vez cómo se apilan los tubos de la portada.
// 1 unidad = radio de un tubo de 400 mm. Salida: [x, y, diámetro, material]
// Uso: npm run empaque
import { writeFile } from 'node:fs/promises';

let semilla = 20170726;
const azar = () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CAMPO = 3.5;
const AIRE = 0.006;
const radio = (d) => d / 400;
const pesos = [[315, 4], [250, 8], [200, 14], [160, 20], [125, 18], [110, 22], [90, 12], [75, 10], [63, 8]];
const total = pesos.reduce((s, p) => s + p[1], 0);
const elegir = () => {
  let r = azar() * total;
  for (const [d, p] of pesos) if ((r -= p) <= 0) return d;
  return 110;
};

const tubos = [{ x: 0, y: 0, r: 1.02, d: 400, centro: true }];
const libre = (x, y, r) => tubos.every((t) => Math.hypot(t.x - x, t.y - y) >= t.r + r + AIRE * 0.9);

// 1. Cada tubo se apoya sobre otros dos, lo más cerca posible del centro.
for (let intentos = 0; intentos < 420; intentos++) {
  const d = elegir();
  const r = radio(d);
  let mejor = null;
  for (let i = 0; i < tubos.length; i++) {
    for (let j = i + 1; j < tubos.length; j++) {
      const a = tubos[i];
      const b = tubos[j];
      const D = Math.hypot(b.x - a.x, b.y - a.y);
      const ra = a.r + r + AIRE;
      const rb = b.r + r + AIRE;
      if (D > ra + rb || D < 1e-6) continue;
      const k = (ra * ra - rb * rb + D * D) / (2 * D);
      const h2 = ra * ra - k * k;
      if (h2 < 0) continue;
      const h = Math.sqrt(h2);
      const ux = (b.x - a.x) / D;
      const uy = (b.y - a.y) / D;
      for (const s of [1, -1]) {
        const x = a.x + ux * k - uy * h * s;
        const y = a.y + uy * k + ux * h * s;
        const lejos = Math.hypot(x, y);
        if ((!mejor || lejos < mejor.lejos) && libre(x, y, r)) mejor = { x, y, lejos };
      }
    }
  }
  if (!mejor) {
    const ang = azar() * Math.PI * 2;
    const R = 1.02 + r + AIRE;
    mejor = { x: Math.cos(ang) * R, y: Math.sin(ang) * R, lejos: R };
    if (!libre(mejor.x, mejor.y, r)) continue;
  }
  if (mejor.lejos - r > CAMPO) break;
  tubos.push({ x: mejor.x, y: mejor.y, r, d });
}

// 2. Los huecos se completan con tubos chicos.
for (const d of [75, 63, 50, 40, 32, 25, 20]) {
  const r = radio(d);
  for (let n = 0; n < 26000; n++) {
    const ang = azar() * Math.PI * 2;
    const R = Math.sqrt(azar()) * CAMPO;
    const x = Math.cos(ang) * R;
    const y = Math.sin(ang) * R;
    if (libre(x, y, r)) tubos.push({ x, y, r, d, relleno: true });
  }
}

// 3. Los materiales se agrupan por zonas, como en un depósito, y respetan sus rangos:
//    PVC blanco 32 a 400, gris 32 a 200 y azul 32 a 315, PE 20 a 400, PPR 20 a 75
//    y PPL hasta 63 (se vende en pulgadas, hasta 2", unos 60 mm por fuera).
const tipos = ['pe', 'gris', 'gris', 'pe', 'ppl', 'azul', 'blanco', 'gris', 'blanco', 'azul', 'gris', 'pe', 'blanco', 'ppr'];
const zonas = tipos.map((m, i) => {
  const ang = (i / tipos.length) * Math.PI * 2 + azar() * 0.5;
  const R = 1.3 + azar() * 1.9;
  return { x: Math.cos(ang) * R, y: Math.sin(ang) * R, m };
});
for (const t of tubos) {
  if (t.centro) continue;
  let m = zonas.reduce((a, z) => {
    const q = Math.hypot(z.x - t.x, z.y - t.y);
    return q < a.q ? { q, m: z.m } : a;
  }, { q: Infinity }).m;
  if (t.relleno && t.d <= 75 && azar() < 0.6) m = azar() < 0.5 ? 'ppr' : 'ppl';
  if (m === 'ppl' && t.d > 63) m = 'blanco';
  if (m === 'ppr' && t.d > 75) m = 'blanco';
  if (m === 'gris' && t.d > 200) m = 'blanco';
  if (m === 'azul' && t.d > 315) m = 'blanco';
  if (['blanco', 'gris', 'azul'].includes(m) && t.d < 32) m = ['pe', 'ppr', 'ppl'][Math.floor(azar() * 3)];
  t.m = m;
}

const salida = tubos.filter((t) => !t.centro).map((t) => [+t.x.toFixed(4), +t.y.toFixed(4), t.d, t.m]);
await writeFile('src/escenas/empaque.json', JSON.stringify(salida));
const cuenta = salida.reduce((o, t) => ((o[t[3]] = (o[t[3]] || 0) + 1), o), {});
const area = salida.filter((t) => Math.hypot(t[0], t[1]) < 3).reduce((s, t) => s + (t[2] / 400) ** 2, 0) / (9 - 1.04);
console.log(`${salida.length} tubos`, cuenta, `ocupación ${(area * 100).toFixed(0)} %`);
