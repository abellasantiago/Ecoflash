// Saca capturas de cada sección en todos los tamaños y arma una lámina por tamaño.
// Uso: npm run capturas -- <carpeta> [navegador] [tamaño...]
// Ejemplo: npm run capturas -- despues chromium 375x812 1440x900
// Requiere el sitio abierto con `npm run preview` (o BASE_URL).
import { mkdir } from 'node:fs/promises';
import * as playwright from '@playwright/test';
import sharp from 'sharp';
import { TAMANOS, SECCIONES, irA } from '../tests/recorrido.js';

const [carpeta = 'actual', navegador = 'chromium', ...filtro] = process.argv.slice(2);
const url = process.env.BASE_URL ?? 'http://localhost:4173/';
const salida = `docs/auditoria/${carpeta}`;
await mkdir(salida, { recursive: true });

const tamanos = TAMANOS.filter((t) => !filtro.length || filtro.includes(`${t.width}x${t.height}`));
// Usa la placa de video: simular el 3D con el procesador es muy lento.
const args = navegador === 'chromium' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : [];

for (const { width, height, tactil } of tamanos) {
  // Un navegador por tamaño, para liberar la memoria entre uno y otro.
  const browser = await playwright[navegador].launch({ args });
  const contexto = await browser.newContext({
    viewport: { width, height },
    hasTouch: Boolean(tactil),
    ...(navegador !== 'firefox' && { isMobile: Boolean(tactil) }),
  });
  const pagina = await contexto.newPage();
  await pagina.goto(url);
  await pagina.waitForTimeout(4500);

  const miniaturas = [];
  const alto = 420;
  const ancho = Math.round((alto * width) / height);
  for (const seccion of SECCIONES) {
    await irA(pagina, seccion);
    const imagen = await pagina.screenshot({ type: 'jpeg', quality: 85 });
    miniaturas.push(await sharp(imagen).resize({ width: ancho, height: alto }).toBuffer());
  }
  await browser.close();

  const columnas = Math.max(2, Math.floor(1900 / (ancho + 10)));
  const filas = Math.ceil(miniaturas.length / columnas);
  const archivo = `${salida}/${navegador}-${width}x${height}.jpg`;
  await sharp({
    create: { width: columnas * (ancho + 10) + 10, height: filas * (alto + 10) + 10, channels: 3, background: '#d33f8d' },
  })
    .composite(miniaturas.map((input, i) => ({
      input,
      left: 10 + (i % columnas) * (ancho + 10),
      top: 10 + Math.floor(i / columnas) * (alto + 10),
    })))
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(archivo);
  console.log(archivo);
}
