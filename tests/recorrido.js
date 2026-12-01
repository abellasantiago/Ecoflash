// Tamaños y secciones que comparten las pruebas y las capturas.
export const TAMANOS = [
  { width: 320, height: 568, tactil: true },
  { width: 375, height: 812, tactil: true },
  { width: 414, height: 896, tactil: true },
  { width: 768, height: 1024, tactil: true },
  { width: 568, height: 320, tactil: true },
  { width: 812, height: 375, tactil: true },
  { width: 896, height: 414, tactil: true },
  { width: 1024, height: 768, tactil: true },
  { width: 1024, height: 700 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

// [selector, desplazamiento desde su borde superior en alturas de pantalla]
export const SECCIONES = [
  ['#inicio', 0],
  ['#inicio', 0.55],
  ['#empresa', 0],
  ['.empresa__fotos', -0.15],
  ['#productos', 0],
  ['#pvc', -0.45],
  ['#ppr', -0.45],
  ['#ppl', -0.45],
  ['.accesorios', -0.3],
  ['#aplicaciones', 0],
  ['.corte', -0.1],
  ['.corte__ficha', -0.5],
  ['#desarrollos', 0],
  ['.desarrollo--inverso', -0.1],
  ['#calidad', 0],
  ['.certificado', -0.3],
  ['.trabajo', 0],
  ['#planta', 0.1],
  ['#planta', 0.85],
  ['#clientes', 0],
  ['#contacto', 0],
  ['#formulario', -0.1],
  ['.pie', 0],
];

export async function irA(pagina, [selector, desplazamiento]) {
  await pagina.evaluate(([s, d]) => {
    document.documentElement.style.scrollBehavior = 'auto';
    const arriba = document.querySelector(s).getBoundingClientRect().top + scrollY;
    scrollTo(0, arriba + d * innerHeight);
  }, [selector, desplazamiento]);
  await pagina.waitForTimeout(1100);
}
