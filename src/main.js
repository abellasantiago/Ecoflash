import '@fontsource-variable/archivo/wdth.css';
import './estilos.css';
import { MATERIALES, USOS, medida } from './datos.js';
import { armarCorreo } from './correo.js';
import { dibujarTritubo } from './tritubo.js';
import { prepararValidacion, revisar, revisarTodo } from './validacion.js';
import subsuelo from './subsuelo.svg?raw';

const $ = (s, desde = document) => desde.querySelector(s);
const $$ = (s, desde = document) => [...desde.querySelectorAll(s)];
const raiz = document.documentElement;
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

$('[data-anio]').textContent = new Date().getFullYear();

/* ---------- Menú ---------- */
const menuBoton = $('.cabecera__menu');
const menu = $('#menu');
const mostrarMenu = (abierto) => {
  menuBoton.setAttribute('aria-expanded', String(abierto));
  $('.cabecera__menu-texto').textContent = abierto ? 'Cerrar' : 'Menú';
  menu.classList.toggle('abierto', abierto);
};
menuBoton.addEventListener('click', () => mostrarMenu(menuBoton.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (ev) => ev.target.closest('a') && mostrarMenu(false));
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && menu.classList.contains('abierto')) {
    mostrarMenu(false);
    menuBoton.focus();
  }
});
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('.cabecera')) mostrarMenu(false);
});

/* ---------- Títulos: aparecen palabra por palabra ---------- */
function partirTitulo(h) {
  h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
  let n = 0;
  const palabras = (texto, destino) => {
    // Solo se corta en espacios comunes: los espacios duros ("10 años") mantienen unido lo que va junto.
    for (const palabra of texto.split(/ +/).filter(Boolean)) {
      const caja = document.createElement('span');
      caja.className = 'pal';
      caja.setAttribute('aria-hidden', 'true');
      const interior = document.createElement('span');
      interior.className = 'pal__i';
      interior.style.setProperty('--i', n++);
      interior.textContent = palabra;
      caja.append(interior);
      destino.append(caja, ' ');
    }
  };
  for (const nodo of [...h.childNodes]) {
    if (nodo.nodeType === Node.TEXT_NODE) {
      const trozo = document.createDocumentFragment();
      palabras(nodo.textContent.replace(/[\n\t\r]+/g, ' '), trozo);
      nodo.replaceWith(trozo);
    } else {
      const copia = nodo.cloneNode(false);
      palabras(nodo.textContent, copia);
      nodo.replaceWith(copia);
    }
  }
}
if (!reducido) {
  const titulos = $$('main h2');
  titulos.forEach(partirTitulo);
  const entrada = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('visto');
      entrada.unobserve(e.target);
    }
  }, { threshold: 0.45, rootMargin: '0px 0px -8% 0px' });
  titulos.forEach((h) => { h.classList.add('por-palabras'); entrada.observe(h); });
}

const cabecera = $('.cabecera');
cabecera.addEventListener('focusout', (ev) => {
  if (ev.relatedTarget && !cabecera.contains(ev.relatedTarget)) mostrarMenu(false);
});

// Marca en el menú la sección que está en el centro de la pantalla.
const seccionActual = new IntersectionObserver((entradas) => {
  for (const { target, isIntersecting } of entradas) {
    const enlace = target.id && $(`a[href="#${target.id}"]`, menu);
    if (!enlace) continue;
    if (isIntersecting) enlace.setAttribute('aria-current', 'true');
    else enlace.removeAttribute('aria-current');
  }
}, { rootMargin: '-50% 0px -49% 0px' });
$$('main > section').forEach((s) => seccionActual.observe(s));

// Al bajar se oculta para no tapar el contenido. Al subir, vuelve.
let ultimoY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = Math.max(0, window.scrollY);
  if (Math.abs(y - ultimoY) < 6) return;
  const bajando = y > ultimoY && y > window.innerHeight * 0.6;
  cabecera.classList.toggle('cabecera--oculta', bajando && !menu.classList.contains('abierto'));
  ultimoY = y;
}, { passive: true });

/* ---------- Portada: entrar al tubo ---------- */
const portada = $('.portada');
const boca = $('.portada__boca');
const textoPortada = $('.portada__texto');
const titulo = $('#titulo');
let escenaPortada = null;
let escalaFinal = 1.3;

function medirTitulo() {
  // El título crece junto con el tubo, sin salirse de la pantalla ni tocar la cabecera (64 px).
  titulo.style.setProperty('--ancho-letra', 125);
  const ancho = Math.max(...$$('span', titulo).map((s) => s.offsetWidth));
  titulo.style.removeProperty('--ancho-letra');
  const alto = (window.innerHeight - 2 * 64) / textoPortada.offsetHeight;
  escalaFinal = limitar(Math.min((window.innerWidth * 0.88) / ancho, alto), 1, 1.55);
}

function alDesplazar() {
  if (reducido) return;
  const recorrido = portada.offsetHeight - window.innerHeight;
  const p = limitar((window.scrollY - portada.offsetTop) / Math.max(1, recorrido));
  if (window.scrollY > portada.offsetTop + portada.offsetHeight) return;
  escenaPortada?.progreso(p);
  const t = limitar((p - 0.12) / 0.7);
  const s = t * t * (3 - 2 * t);
  titulo.style.setProperty('--ancho-letra', (100 + 25 * s).toFixed(1));
  textoPortada.style.setProperty('--escala', (1 + (escalaFinal - 1) * s).toFixed(4));
  if (!raiz.classList.contains('con-portada')) boca.style.transform = `scale(${1 + s * 5})`;
}
medirTitulo();
document.fonts?.ready.then(() => {
  medirTitulo();
  alDesplazar();
});
window.addEventListener('resize', () => {
  medirTitulo();
  alDesplazar();
});
window.addEventListener('scroll', alDesplazar, { passive: true });

/** Activa una escena solo cuando está en pantalla. */
const alVer = (elemento, accion) =>
  new IntersectionObserver(([e]) => accion(e.isIntersecting)).observe(elemento);

function hayWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** Si la placa de video falla, se muestra la versión sin 3D hasta que se recupere. */
function cuidarContexto(lienzo, alCambiar) {
  lienzo.addEventListener('webglcontextlost', () => alCambiar(false));
  lienzo.addEventListener('webglcontextrestored', () => alCambiar(true));
  // Pudo fallar mientras se preparaba la escena, antes de escuchar el aviso.
  if (lienzo.getContext('webgl2').isContextLost()) alCambiar(false);
}

/* ---------- Productos ---------- */
let escenaProducto = null;
let materialActual = 'pvc';
const diametros = Object.fromEntries(Object.entries(MATERIALES).map(([k, m]) => [k, m.inicial]));
const numero = $('[data-visor-numero]');
const unidad = $('[data-visor-unidad]');
const visor = $('.visor');

function mostrarMedida() {
  const d = diametros[materialActual];
  const m = medida(materialActual, d);
  numero.textContent = m.numero;
  unidad.textContent = m.unidad;
  // La letra se ensancha con el diámetro: 62 para 20 mm, 125 para 400 mm.
  numero.style.setProperty('--ancho-letra', (62 + 63 * Math.sqrt((d - 20) / 380)).toFixed(1));
}

for (const control of $$('[data-calibre]')) {
  const clave = control.dataset.calibre;
  const { diametros: lista, nombre, inicial } = MATERIALES[clave];
  const salida = $('[data-salida]', control.closest('.calibre'));
  const consulta = $(`[data-consultar="${clave}"]`);
  const base = consulta.textContent;
  control.min = 0;
  control.max = lista.length - 1;
  control.value = lista.indexOf(inicial);
  const actualizar = () => {
    const d = lista[control.value];
    diametros[clave] = d;
    const m = medida(clave, d);
    salida.textContent = m.texto;
    consulta.textContent = `${base} de ${m.texto}`;
    control.setAttribute('aria-valuetext', `${nombre}, ${m.voz}`);
    control.style.setProperty('--lleno', `${(control.value / (lista.length - 1)) * 100}%`);
    escenaProducto?.diametro(clave, d);
    if (clave === materialActual) mostrarMedida();
  };
  control.addEventListener('input', () => {
    if (materialActual !== clave) elegirMaterial(clave);
    actualizar();
  });
  actualizar();
}

function elegirMaterial(clave) {
  materialActual = clave;
  visor.dataset.material = clave;
  escenaProducto?.material(clave);
  mostrarMedida();
}
elegirMaterial('pvc');

const observador = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => e.isIntersecting && elegirMaterial(e.target.dataset.material)),
  { rootMargin: '-55% 0px -44% 0px' },
);
$$('.material').forEach((m) => observador.observe(m));

/* ---------- Escenas 3D ---------- */
async function iniciar3D() {
  if (!hayWebGL()) {
    raiz.classList.add('sin-3d');
    return;
  }
  try {
    const { crearPortada } = await import('./escenas/portada.js');
    escenaPortada = await crearPortada($('.portada__lienzo'), { bocaPx: () => boca.offsetWidth, reducido });
    boca.style.transform = '';
    raiz.classList.add('con-portada');
    alVer(portada, (v) => escenaPortada.activar(v));
    cuidarContexto($('.portada__lienzo'), (bien) => {
      raiz.classList.toggle('con-portada', bien);
      portada.classList.toggle('portada--sin-3d', !bien);
      boca.style.transform = '';
      if (bien) escenaPortada.redibujar();
      alDesplazar();
    });
    alDesplazar();

    // La segunda escena se crea recién cuando falta poco para verla.
    const espera = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      espera.disconnect();
      try {
        const { crearProducto } = await import('./escenas/producto.js');
        escenaProducto = await crearProducto($('.visor__lienzo'), { reducido });
        for (const [k, d] of Object.entries(diametros)) escenaProducto.diametro(k, d);
        escenaProducto.material(materialActual);
        alVer(visor, (v) => escenaProducto.activar(v));
        cuidarContexto($('.visor__lienzo'), (bien) => {
          visor.classList.toggle('visor--sin-3d', !bien);
          if (bien) escenaProducto.redibujar();
        });
      } catch (error) {
        console.error('No se pudo iniciar el visor de productos:', error);
        visor.classList.add('visor--sin-3d');
      }
    }, { rootMargin: '120% 0px' });
    espera.observe($('.productos__cuerpo'));
  } catch (error) {
    console.error('No se pudo iniciar la portada 3D:', error);
    raiz.classList.add('sin-3d');
  }
}
iniciar3D();

/* ---------- Aplicaciones ---------- */
const dibujo = $('.corte__dibujo');
dibujo.innerHTML = subsuelo;
const svg = $('svg', dibujo);
const ficha = $('.corte__ficha');
const usos = $('.usos');
const COMPLETO = [0, 62, 1600, 738];
const angosto = window.matchMedia('(max-width: 800px)');
let vista = [...COMPLETO];
let animacion = 0;
let usoActual = 'agua';

/** Agranda el encuadre hasta la proporción del espacio, sin recortar nada. */
function ajustar([x, y, w, h]) {
  const proporcion = dibujo.clientWidth / dibujo.clientHeight;
  if (w / h < proporcion) {
    const ancho = h * proporcion;
    return [x - (ancho - w) / 2, y, ancho, h];
  }
  const alto = w / proporcion;
  return [x, y - (alto - h) / 2, w, alto];
}

function encuadrar(region, inmediato = false) {
  // Sin tamaño visible no hay proporción. ResizeObserver avisa cuando lo tenga.
  if (!dibujo.clientWidth || !dibujo.clientHeight) return;
  cancelAnimationFrame(animacion);
  const destino = ajustar(region);
  const desde = [...vista];
  const inicio = performance.now();
  const paso = (ahora) => {
    const t = reducido || inmediato ? 1 : limitar((ahora - inicio) / 800);
    const s = 1 - Math.pow(1 - t, 4);
    vista = desde.map((v, i) => v + (destino[i] - v) * s);
    svg.setAttribute('viewBox', vista.map((v) => v.toFixed(1)).join(' '));
    if (t < 1) animacion = requestAnimationFrame(paso);
  };
  animacion = requestAnimationFrame(paso);
}

const regionActual = () => (angosto.matches ? USOS[usoActual].region : COMPLETO);

function elegirUso(clave) {
  usoActual = clave;
  const uso = USOS[clave];
  svg.dataset.uso = clave;
  $$('.red', svg).forEach((r) => r.classList.toggle('activa', r.dataset.red === clave));
  $$('button', usos).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.uso === clave)));
  ficha.innerHTML = `<h3>${uso.titulo}</h3><p>${uso.texto}</p><ul>${uso.materiales
    .map((m) => `<li><a href="#${m}"><strong>${MATERIALES[m].nombre}</strong> <span>${MATERIALES[m].min} a ${MATERIALES[m].max} mm</span></a></li>`)
    .join('')}</ul>`;
  encuadrar(regionActual());
}

for (const [clave, uso] of Object.entries(USOS)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.uso = clave;
  b.textContent = uso.titulo;
  b.addEventListener('click', () => {
    elegirUso(clave);
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducido ? 'auto' : 'smooth' });
  });
  usos.append(b);
}
elegirUso(usoActual);
new ResizeObserver(() => encuadrar(regionActual(), true)).observe(dibujo);
alVer(dibujo, (v) => dibujo.classList.toggle('visible', v));

/* ---------- Desarrollos ---------- */
const alternar = (boton, esquema, [apagado, encendido]) =>
  boton.addEventListener('click', () => {
    boton.textContent = esquema.classList.toggle('activo') ? encendido : apagado;
  });

$('.tritubo').innerHTML = dibujarTritubo();
alternar($('[data-unir]'), $('[data-esquema="aro"]'), ['Unir los tubos', 'Separar los tubos']);
alternar($('[data-fibra]'), $('[data-esquema="tritubo"]'), ['Pasar la fibra', 'Retirar la fibra']);

/* ---------- Contacto ---------- */
const formulario = $('#formulario');
const estado = $('.formulario__estado');
const campoProducto = $('#f-producto');
const campoDiametro = $('#f-diametro');
const campoPulgadas = $('#f-pulgadas');

// El diámetro se valida según el material elegido. El PPL se elige en pulgadas.
function ajustarRango() {
  const { min = 20, max = 400, pulgadas } = MATERIALES[campoProducto.value] ?? {};
  for (const [campo, usar] of [[campoDiametro, !pulgadas], [campoPulgadas, Boolean(pulgadas)]]) {
    campo.closest('.campo').hidden = !usar;
    // Un campo desactivado no se valida ni se envía.
    campo.disabled = !usar;
  }
  campoDiametro.min = min;
  campoDiametro.max = max;
  if (campoDiametro.value) revisar(campoDiametro);
}
campoProducto.addEventListener('change', ajustarRango);
for (const n of MATERIALES.ppl.pulgadas) campoPulgadas.add(new Option(`${n}"`));
ajustarRango();

// Al consultar desde un producto, el formulario ya trae los datos cargados.
$$('[data-consultar]').forEach((enlace) =>
  enlace.addEventListener('click', () => {
    const clave = enlace.dataset.consultar;
    campoProducto.value = clave;
    const enPulgadas = Boolean(MATERIALES[clave]?.pulgadas);
    campoDiametro.value = MATERIALES[clave] && !enPulgadas ? diametros[clave] : '';
    campoPulgadas.value = enPulgadas ? medida(clave, diametros[clave]).texto : '';
    ajustarRango();
    revisar(campoDiametro);
  }),
);

// Por ahora no hay servidor: se prepara un correo que la persona revisa y envía.
prepararValidacion(formulario);
formulario.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (!revisarTodo(formulario)) return;
  const datos = Object.fromEntries(new FormData(formulario));
  if (datos.producto) datos.producto = campoProducto.selectedOptions[0].textContent;
  window.location.href = armarCorreo(datos);
  estado.classList.add('formulario__estado--listo');
  estado.textContent = 'Revisá la consulta en tu programa de correo y enviala desde ahí. Si no se abrió, escribinos a info@ecoflash.com.uy.';
});
