// Genera las versiones web (AVIF y WebP) a partir de /originales.
// Uso: npm run imagenes
import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';

const IN = 'originales';
const OUT = 'public/img';
await mkdir(`${OUT}/clientes`, { recursive: true });

// gallery.jpg trae tres fotos pegadas: se separan sin incluir las uniones.
const fotos = [
  { nombre: 'planta', src: 'planta.jpg', anchos: [768, 1280, 1920] },
  { nombre: 'planta-vertical', src: 'planta.jpg', recorte: { left: 700, top: 180, width: 700, height: 937 }, anchos: [480, 700] },
  { nombre: 'tubos-azules', src: 'gallery.jpg', recorte: { left: 0, top: 0, width: 644, height: 1117 }, anchos: [400, 644] },
  { nombre: 'tubos-atardecer', src: 'gallery.jpg', recorte: { left: 650, top: 0, width: 638, height: 1117 }, anchos: [400, 638] },
  { nombre: 'extrusora', src: 'gallery.jpg', recorte: { left: 1294, top: 0, width: 640, height: 1117 }, anchos: [400, 640] },
];

const kb = async (f) => `${Math.round((await stat(f)).size / 1024)} KB`;

for (const f of fotos) {
  for (const w of f.anchos) {
    let img = sharp(`${IN}/${f.src}`).rotate();
    if (f.recorte) img = img.extract(f.recorte);
    img = img.resize({ width: w, withoutEnlargement: true });
    const base = `${OUT}/${f.nombre}-${w}`;
    await img.clone().avif({ quality: 52, effort: 6 }).toFile(`${base}.avif`);
    await img.clone().webp({ quality: 74, effort: 6 }).toFile(`${base}.webp`);
    console.log(base, 'avif', await kb(`${base}.avif`), '| webp', await kb(`${base}.webp`));
  }
}

// Logo: se recorta el margen transparente y se crea también una versión blanca.
const logo = await sharp(`${IN}/logo.png`).trim().png().toBuffer();
await sharp(logo).webp({ lossless: true }).toFile(`${OUT}/logo.webp`);
// El logo tiene relleno blanco: la versión clara conserva solo lo que tiene color.
const { data, info: { width, height } } = await sharp(logo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const color = Math.min(1, (255 - Math.min(data[i], data[i + 1], data[i + 2])) / 235);
  data[i + 3] = Math.round(data[i + 3] * color);
  data[i] = data[i + 1] = data[i + 2] = 255;
}
await sharp(data, { raw: { width, height, channels: 4 } }).webp({ lossless: true }).toFile(`${OUT}/logo-blanco.webp`);
console.log('logo', `${width}x${height}`, await kb(`${OUT}/logo.webp`), '| blanco', await kb(`${OUT}/logo-blanco.webp`));

for (const c of ['possamai', 'electrosistemas', 'ciemsa', 'ose', 'mevir', 'antel']) {
  const destino = `${OUT}/clientes/${c}.webp`;
  const info = await sharp(`${IN}/clientes/${c}.png`).trim().webp({ lossless: true }).toFile(destino);
  console.log(c, `${info.width}x${info.height}`, await kb(destino));
}
