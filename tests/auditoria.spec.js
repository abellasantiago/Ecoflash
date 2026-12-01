import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { TAMANOS } from './recorrido.js';
import { armarCorreo } from '../src/correo.js';

const nombre = (t) => `${t.width}x${t.height}`;
const TACTILES = TAMANOS.filter((t) => t.tactil);

async function abrir(page, { width, height } = { width: 375, height: 812 }) {
  // Sin 3D: usa mucha menos memoria y no cambia las medidas de la página.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
      return tipo.startsWith('webgl') ? null : original.call(this, tipo, ...resto);
    };
  });
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    await document.fonts.ready;
  });
}

/** Repite una medición en varios tamaños y junta todos los problemas. */
async function enTamanos(page, tamanos, medir, dato) {
  const problemas = [];
  await abrir(page, tamanos[0]);
  for (const t of tamanos) {
    await page.setViewportSize({ width: t.width, height: t.height });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(250);
    for (const p of await page.evaluate(medir, dato)) problemas.push(`${nombre(t)}: ${p}`);
  }
  return problemas;
}

test.describe('Responsive', () => {
  test('R1 no hay desplazamiento horizontal ni texto cortado', async ({ page }) => {
    const problemas = await enTamanos(page, TAMANOS, () => {
      const salida = [];
      const sobra = document.documentElement.scrollWidth - innerWidth;
      if (sobra > 0) salida.push(`la página sobra ${sobra} px`);
      for (const e of document.querySelectorAll('h1, h2, h3, h4, p, dt, dd, li, label, .boton')) {
        if (e.closest('.usos, .oculto') || !e.checkVisibility()) continue;
        const r = document.createRange();
        r.selectNodeContents(e);
        const { right, width } = r.getBoundingClientRect();
        if (width && right > document.documentElement.clientWidth + 1) salida.push(`se corta "${e.textContent.trim().slice(0, 30)}"`);
        const margen = parseFloat(getComputedStyle(document.querySelector('.clientes')).paddingRight);
        const invade = Math.round(right - (document.documentElement.clientWidth - margen));
        if (e.matches('h2') && invade > 1) salida.push(`"${e.textContent.trim().slice(0, 30)}" invade ${invade} px del margen`);
      }
      return salida;
    });
    expect(problemas).toEqual([]);
  });

  test('R2 el título y el botón de la portada entran en el anillo y en la pantalla', async ({ page }) => {
    const problemas = await enTamanos(page, TAMANOS, () => {
      const salida = [];
      const b = document.querySelector('.portada__boca').getBoundingClientRect();
      const [cx, cy, radio] = [b.x + b.width / 2, b.y + b.height / 2, b.width / 2];
      for (const s of ['#titulo span:first-child', '#titulo span:last-child', '.portada__detalle .boton']) {
        const r = document.querySelector(s).getBoundingClientRect();
        if (r.bottom > innerHeight || r.top < 0) salida.push(`${s} queda fuera de la pantalla`);
        const lejos = Math.max(...[r.left, r.right].flatMap((x) => [r.top, r.bottom].map((y) => Math.hypot(x - cx, y - cy))));
        if (lejos > radio) salida.push(`${s} sale ${Math.round(lejos - radio)} px del anillo`);
      }
      return salida;
    });
    expect(problemas).toEqual([]);
  });

  test('R3 en celular y tablet, todo el texto mide al menos 16 px', async ({ page }) => {
    const problemas = await enTamanos(page, TACTILES, () => {
      const chicos = new Set();
      for (const e of document.querySelectorAll('body *')) {
        if (e.closest('svg, noscript, script, style, .oculto') || !e.checkVisibility()) continue;
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const px = parseFloat(getComputedStyle(e).fontSize);
        if (px < 16) chicos.add(`${px} px en ${e.className || e.parentElement.className || e.tagName}`);
      }
      return [...chicos];
    });
    expect(problemas).toEqual([]);
  });

  test('R4 en celular y tablet, las zonas táctiles miden al menos 44x44 px', async ({ page }) => {
    const problemas = await enTamanos(page, TACTILES, () =>
      [...document.querySelectorAll('a, button, input, select, textarea')]
        .filter((e) => !e.matches('.saltar') && e.checkVisibility({ visibilityProperty: true }))
        .map((e) => [e, e.getBoundingClientRect()])
        .filter(([, r]) => Math.round(r.width) < 44 || Math.round(r.height) < 44)
        .map(([e, r]) => `${Math.round(r.width)}x${Math.round(r.height)} "${(e.textContent.trim() || e.getAttribute('aria-label') || e.id).slice(0, 28)}"`));
    expect(problemas).toEqual([]);
  });

  test('R5 las medidas de cada material quedan en un solo renglón', async ({ page }) => {
    const problemas = await enTamanos(page, TAMANOS, () =>
      [...document.querySelectorAll('.corte__ficha a span')]
        .filter((e) => e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).lineHeight) * 1.5)
        .map((e) => `"${e.textContent}" ocupa más de un renglón`));
    expect(problemas).toEqual([]);
  });

  test('R6 los renglones de texto no superan los 85 caracteres', async ({ page }) => {
    const problemas = await enTamanos(page, TAMANOS.filter((t) => !t.tactil), () =>
      [...document.querySelectorAll('main p, main dd')]
        .filter((e) => e.checkVisibility() && e.textContent.length > 85)
        .map((e) => [e, e.textContent.length / Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))])
        .filter(([, n]) => n > 85)
        .map(([e, n]) => `${Math.round(n)} caracteres en "${e.textContent.slice(0, 28)}"`));
    expect(problemas).toEqual([]);
  });

  test('R7 iOS: no usa 100vh y los campos no provocan zoom', async ({ page }) => {
    expect(readFileSync('src/estilos.css', 'utf8')).not.toMatch(/\b100vh\b/);
    const problemas = await enTamanos(page, TACTILES, () =>
      [...document.querySelectorAll('input, select, textarea')]
        .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16)
        .map((e) => e.id));
    expect(problemas).toEqual([]);
  });
});

test('R8 al entrar en el tubo, el título no toca el logo ni el menú', async ({ page }) => {
  const problemas = [];
  for (const t of TAMANOS) {
    await abrir(page, t);
    // Punto más bajo en el que la cabecera todavía está visible.
    await page.evaluate(() => scrollTo(0, innerHeight * 0.59));
    await page.waitForTimeout(300);
    problemas.push(...await page.evaluate((tam) => {
      const caja = (q) => document.querySelector(q).getBoundingClientRect();
      const choca = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const menu = document.querySelector('.cabecera__menu').checkVisibility() ? '.cabecera__menu' : '.cabecera__nav';
      return ['.cabecera__logo img', menu]
        .filter((q) => ['#titulo span:first-child', '#titulo span:last-child'].some((h) => choca(caja(h), caja(q))))
        .map((q) => `${tam}: el título toca ${q}`);
    }, nombre(t)));
  }
  expect(problemas).toEqual([]);
});

test.describe('Navegación', () => {
  test('N1 en horizontal se llega a todas las opciones del menú', async ({ page }) => {
    await abrir(page, { width: 568, height: 320 });
    await page.locator('.cabecera__menu').click();
    await page.waitForTimeout(500);
    const ultimo = page.locator('#menu a').last();
    await ultimo.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    const caja = await ultimo.boundingBox();
    expect(Math.round(caja.y + caja.height)).toBeLessThanOrEqual(320);
  });

  test('N2 con el menú abierto, la página de atrás no se desplaza', async ({ page, browserName }) => {
    await abrir(page);
    await page.locator('.cabecera__menu').click();
    await page.waitForTimeout(500);
    const fijo = () => page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
    expect(await fijo()).toBe('hidden');
    if (browserName === 'chromium') {
      await page.mouse.move(180, 700);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => scrollY)).toBe(0);
    }
    await page.locator('#menu a[href="#productos"]').click();
    await page.waitForTimeout(600);
    expect(await fijo()).not.toBe('hidden');
    await expect(page.locator('#productos-t')).toBeInViewport();
  });

  test('N3 el menú se cierra con Escape y cuando el foco sale de él', async ({ page }) => {
    await abrir(page);
    const boton = page.locator('.cabecera__menu');
    await boton.click();
    await page.keyboard.press('Escape');
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await expect(boton).toBeFocused();
    await boton.click();
    await page.waitForTimeout(500);
    await page.locator('#menu a').last().focus();
    await page.locator('.portada__detalle .boton').focus();
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  test('N4 el menú marca la sección en la que estás', async ({ page }) => {
    await abrir(page, { width: 1280, height: 720 });
    for (const id of ['productos', 'calidad']) {
      await page.evaluate((s) => document.getElementById(s).scrollIntoView(), id);
      await expect(page.locator('#menu a[aria-current]')).toHaveCount(1);
      await expect(page.locator('#menu a[aria-current]')).toHaveAttribute('href', `#${id}`);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.locator('#menu a[aria-current]')).toHaveCount(0);
  });

  test('N5 en el celular se nota que hay más usos para elegir', async ({ page }) => {
    const problemas = await enTamanos(page, TACTILES, () => {
      const usos = document.querySelector('.usos');
      if (usos.scrollWidth <= usos.clientWidth) return [];
      return getComputedStyle(usos).maskImage === 'none' ? ['nada indica que hay más botones'] : [];
    });
    expect(problemas).toEqual([]);
  });
});

test.describe('Llamados a la acción', () => {
  test('A1 la portada tiene una sola acción principal y es pedir cotización', async ({ page }) => {
    for (const t of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      await abrir(page, t);
      const textos = await page.locator('.cabecera .boton:visible, .portada .boton:visible').allTextContents();
      expect([...new Set(textos)], nombre(t)).toEqual(['Pedir cotización']);
    }
  });

  test('A2 consultar por un producto lleva al formulario con los datos cargados', async ({ page }) => {
    await abrir(page);
    await page.locator('[data-consultar="pe"]').click();
    await page.waitForTimeout(600);
    await expect(page.locator('#f-producto')).toHaveValue('pe');
    await expect(page.locator('#f-diametro')).toHaveValue('110');
    await expect(page.locator('#f-producto')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#f-diametro')).toBeInViewport({ ratio: 1 });
  });

  test('A4 el PPL se consulta en pulgadas y los demás en milímetros', async ({ page }) => {
    await abrir(page);
    await page.locator('#d-ppl').fill('3');
    await expect(page.locator('#d-ppl')).toHaveAttribute('aria-valuetext', 'Polipropileno PPL, 1¼ pulgadas');
    await expect(page.locator('[data-consultar="ppl"]')).toHaveText('Consultar por PPL de 1¼"');
    await page.locator('[data-consultar="ppl"]').click();
    await expect(page.locator('#f-producto')).toHaveValue('ppl');
    await expect(page.locator('#f-pulgadas')).toHaveValue('1¼"');
    await expect(page.locator('#f-diametro')).toBeHidden();
    const datos = () => page.locator('#formulario').evaluate((f) => Object.fromEntries(new FormData(f)));
    expect(await datos()).toMatchObject({ producto: 'ppl', pulgadas: '1¼"' });
    expect(await datos()).not.toHaveProperty('diametro');
    await page.locator('#f-producto').selectOption('pvc');
    await expect(page.locator('#f-pulgadas')).toBeHidden();
    await expect(page.locator('#f-diametro')).toBeVisible();
    expect(await datos()).not.toHaveProperty('pulgadas');
  });

  test('A5 el correo lleva la medida con su unidad', () => {
    const base = { producto: 'Tubo', nombre: 'Ana', correo: 'ana@ejemplo.test', mensaje: 'Hola' };
    expect(decodeURIComponent(armarCorreo({ ...base, pulgadas: '1¼"' }))).toContain('Diámetro: 1¼"');
    expect(decodeURIComponent(armarCorreo({ ...base, diametro: '110' }))).toContain('Diámetro: 110 mm');
    expect(decodeURIComponent(armarCorreo(base))).not.toContain('Diámetro');
  });

  test('A3 también en el celular se aclara que las imágenes son ilustrativas', async ({ page }) => {
    await abrir(page);
    const visibles = await page.getByText(/ilustrativ/i).evaluateAll((es) =>
      es.filter((e) => e.closest('#productos') && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).length);
    expect(visibles).toBeGreaterThan(0);
  });
});

test.describe('Formulario', () => {
  const error = (page, campo) => page.locator(`#${campo}-error`);

  test('F1 si faltan datos, explica qué falta junto a cada campo', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('.campo__error:visible')).toHaveCount(0);
    await page.locator('#formulario button').click();
    await expect(error(page, 'f-nombre')).toHaveText('Escribí tu nombre.');
    await expect(error(page, 'f-correo')).toHaveText('Escribí tu correo para que podamos responderte.');
    await expect(error(page, 'f-mensaje')).toHaveText('Contanos qué necesitás.');
    await expect(page.locator('#f-nombre')).toBeFocused();
    await expect(page.locator('#f-nombre')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#f-nombre')).toHaveAttribute('aria-describedby', 'f-nombre-error');
    await page.locator('#f-nombre').fill('Ana');
    await expect(error(page, 'f-nombre')).toBeHidden();
    await expect(page.locator('#f-nombre')).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('F2 avisa al salir de un campo con un dato incorrecto, no mientras se escribe', async ({ page }) => {
    await abrir(page);
    await page.locator('#f-correo').pressSequentially('ana@');
    await expect(page.locator('.campo__error:visible')).toHaveCount(0);
    await page.locator('#f-mensaje').focus();
    await expect(error(page, 'f-correo')).toHaveText('Revisá el correo. Por ejemplo: nombre@empresa.com');
    await page.locator('#f-producto').selectOption('ppr');
    await page.locator('#f-diametro').fill('110');
    await page.locator('#f-mensaje').focus();
    await expect(error(page, 'f-diametro')).toHaveText('Ingresá un número entero entre 20 y 75.');
    await page.locator('#f-producto').selectOption('pvc');
    await expect(error(page, 'f-diametro')).toBeHidden();
  });

  test('F7 un diámetro incorrecto que quedó oculto no frena la consulta', async ({ page }) => {
    await abrir(page);
    await page.locator('#f-diametro').fill('500');
    await page.locator('#f-producto').selectOption('ppl');
    await expect(page.locator('#f-diametro')).toBeHidden();
    // Con los demás campos vacíos, el primer error tiene que ser el del nombre.
    await page.locator('#formulario button').click();
    await expect(page.locator('#f-nombre')).toBeFocused();
    await expect(page.locator('#f-diametro')).not.toHaveAttribute('aria-invalid', 'true');
    // Al volver a un producto en milímetros, el aviso tiene que reaparecer.
    await page.locator('#f-producto').selectOption('pvc');
    await expect(error(page, 'f-diametro')).toHaveText('Ingresá un número entero entre 32 y 400.');
  });

  test('F3 al preparar el correo, la confirmación se distingue', async ({ page, browserName }) => {
    // Otros navegadores podrían abrir el programa de correo real.
    test.skip(browserName !== 'chromium', 'solo en Chromium');
    await abrir(page);
    const estado = page.locator('.formulario__estado');
    const antes = await estado.evaluate((e) => getComputedStyle(e).backgroundColor);
    await page.locator('#f-nombre').fill('Ana');
    await page.locator('#f-correo').fill('ana@ejemplo.test');
    await page.locator('#f-mensaje').fill('Consulta de prueba');
    await page.locator('#formulario button').click();
    await expect(estado).toContainText('Revisá la consulta');
    expect(await estado.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(antes);
  });

  test('F4 el producto elegido se lee completo y los campos quedan alineados', async ({ page }) => {
    const problemas = await enTamanos(page, TAMANOS, () => {
      const salida = [];
      const s = document.querySelector('#f-producto');
      const e = getComputedStyle(s);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${e.fontWeight} ${e.fontSize} "Archivo Variable"`;
      // 20 px: espacio mínimo para la flecha del selector.
      const libre = s.clientWidth - parseFloat(e.paddingLeft) - Math.max(parseFloat(e.paddingRight), 20);
      // PPR y PPL solo se distinguen por el final del texto.
      const texto = Math.max(...['', 'ppr', 'ppl'].map((v) => ctx.measureText(s.querySelector(`[value="${v}"]`).textContent).width));
      if (texto > libre) salida.push(`al selector le faltan ${Math.ceil(texto - libre)} px`);
      // El PPL cambia el campo en milímetros por una lista en pulgadas.
      for (const [producto, campo] of [['ppl', '#f-pulgadas'], ['', '#f-diametro']]) {
        s.value = producto;
        s.dispatchEvent(new Event('change', { bubbles: true }));
        const visibles = [...document.querySelectorAll('.campo')].filter((c) => c.checkVisibility());
        const columnas = new Set(visibles.map((c) => Math.round(c.getBoundingClientRect().left))).size;
        if (columnas > 2) salida.push(`${campo}: el formulario tiene ${columnas} columnas`);
        const [a, b] = ['#f-producto', campo].map((q) => document.querySelector(q).getBoundingClientRect());
        if (!b.width) salida.push(`${campo} no se ve`);
        if (b.left > a.right && Math.abs(a.top - b.top) > 1) salida.push(`${campo}: campos desalineados por ${Math.round(Math.abs(a.top - b.top))} px`);
      }
      return salida;
    });
    expect(problemas).toEqual([]);
  });

  test('F5 la flecha del selector no queda pegada al borde', async ({ page }) => {
    await abrir(page);
    const estilo = await page.locator('#f-producto').evaluate((e) => {
      const c = getComputedStyle(e);
      return { apariencia: c.appearance, flecha: c.backgroundImage !== 'none', espacio: parseFloat(c.paddingRight) };
    });
    expect(estilo).toEqual({ apariencia: 'none', flecha: true, espacio: expect.any(Number) });
    expect(estilo.espacio).toBeGreaterThanOrEqual(40);
  });

  test('F6 cada campo tiene etiqueta visible y el teclado adecuado', async ({ page }) => {
    await abrir(page);
    for (const [producto, campo] of [['ppl', 'f-pulgadas'], ['', 'f-diametro']]) {
      await page.locator('#f-producto').selectOption(producto);
      const campos = await page.locator('#formulario :is(input, select, textarea):visible').evaluateAll((es) =>
        es.map((e) => [e.id, e.labels.length === 1 && e.labels[0].checkVisibility()]));
      expect(campos.map(([id]) => id)).toContain(campo);
      expect(campos.filter(([, bien]) => !bien)).toEqual([]);
    }
    await expect(page.locator('#f-correo')).toHaveAttribute('type', 'email');
    await expect(page.locator('#f-diametro')).toHaveAttribute('inputmode', 'numeric');
  });
});

test.describe('Visual y consistencia', () => {
  test('V1 los colores y radios repetidos del CSS son variables', () => {
    const css = readFileSync('src/estilos.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const reglas = css.slice(css.indexOf('}') + 1);
    const contar = (patron) => {
      const cuenta = {};
      for (const [v] of reglas.matchAll(patron)) cuenta[v.toLowerCase()] = (cuenta[v.toLowerCase()] ?? 0) + 1;
      return Object.entries(cuenta).filter(([v, n]) => n > 1 && v !== '#fff').map(([v, n]) => `${v} (${n} veces)`);
    };
    expect([...contar(/#[0-9a-f]{3,6}\b/gi), ...contar(/border-radius: \d+px(?=;)/g)]).toEqual([]);
  });

  test('V2 las imágenes no se deforman y reservan su lugar', async ({ page }) => {
    await abrir(page, { width: 1440, height: 900 });
    const problemas = await page.evaluate(async () => {
      const salida = [];
      for (const i of document.images) {
        i.loading = 'eager';
        await i.decode().catch(() => salida.push(`no carga ${i.src}`));
        if (!i.getAttribute('width') || !i.getAttribute('height')) salida.push(`sin medidas ${i.src}`);
        const r = i.getBoundingClientRect();
        const dif = Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) / (i.naturalWidth / i.naturalHeight);
        if (getComputedStyle(i).objectFit === 'fill' && dif > 0.03) salida.push(`deformada ${i.src}`);
      }
      return salida;
    });
    expect(problemas).toEqual([]);
  });

  test('V3 el contenido no salta mientras carga', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'solo Chromium mide los saltos');
    for (const t of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
      await page.addInitScript(() => {
        window.saltos = 0;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.saltos += e.value; }))
          .observe({ type: 'layout-shift', buffered: true });
      });
      await abrir(page, t);
      const alto = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < alto; y += t.height * 0.8) {
        await page.evaluate((v) => scrollTo(0, v), y);
        await page.waitForTimeout(120);
      }
      expect(await page.evaluate(() => window.saltos), nombre(t)).toBeLessThan(0.1);
    }
  });

  test('V4 los botones, usos y enlaces cambian con el cursor y muestran el foco', async ({ page, browserName }) => {
    await abrir(page, { width: 1280, height: 720 });
    const estilo = (l) => l.evaluate((e) => {
      const c = getComputedStyle(e);
      return [c.color, c.backgroundColor, c.borderColor, c.textDecorationColor, c.textDecorationLine].join('|');
    });
    for (const s of ['#menu a[href="#empresa"]', '.boton--linea >> nth=0', '.usos button >> nth=2', '.certificado a', 'address a >> nth=0', '.pie a']) {
      const l = page.locator(s);
      await l.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(700);
      // La cabecera se oculta al bajar, así que se prueba arriba de todo.
      if (s.startsWith('#menu')) await page.evaluate(() => scrollTo(0, 0));
      const antes = await estilo(l);
      await l.hover();
      await page.waitForTimeout(500);
      expect(await estilo(l), `cursor sobre ${s}`).not.toBe(antes);
    }
    // WebKit no recorre los enlaces con Tab en su configuración inicial.
    if (browserName === 'webkit') return;
    await abrir(page, { width: 1280, height: 720 });
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const foco = await page.evaluate(() => {
        const e = document.activeElement;
        return [e.textContent.trim().slice(0, 20), getComputedStyle(e).outlineStyle, parseFloat(getComputedStyle(e).outlineWidth)];
      });
      expect(foco[1], `foco en ${foco[0]}`).toBe('solid');
      expect(foco[2], `foco en ${foco[0]}`).toBeGreaterThanOrEqual(3);
    }
  });
});

test.describe('Condiciones especiales', () => {
  test('E1 con menos movimiento no hay entrada al tubo ni animaciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page);
    const alto = await page.locator('.portada').evaluate((e) => e.offsetHeight);
    expect(alto).toBe(812);
    await page.evaluate(() => scrollTo(0, 300));
    await page.waitForTimeout(300);
    expect(await page.locator('.portada__texto').evaluate((e) => getComputedStyle(e).transform)).toBe('matrix(1, 0, 0, 1, 0, 0)');
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  });

  test('E2 sin JavaScript se lee todo y el formulario no expone los datos', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    const pagina = await contexto.newPage();
    await pagina.goto('http://localhost:4173/');
    for (const s of ['#menu a[href="#productos"]', '#pvc .normas', '.sin-js', '#formulario']) await expect(pagina.locator(s)).toBeVisible();
    for (const s of ['.cabecera__menu', '.visor', '#pvc .calibre', '.corte']) await expect(pagina.locator(s)).toBeHidden();
    for (const enlace of await pagina.locator('#menu a').all()) {
      const { x, width } = await enlace.boundingBox();
      expect(x + width).toBeLessThanOrEqual(375);
    }
    await expect(pagina.locator('#formulario')).toHaveAttribute('method', 'post');
    await expect(pagina.locator('#formulario')).toHaveAttribute('action', /^mailto:/);
    await contexto.close();
  });
});
