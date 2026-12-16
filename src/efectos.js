import Lenis from 'lenis';

/*
 * Capa de movimiento: desplazamiento con inercia, apariciones,
 * botones magnéticos, paralaje, cifras y la cinta de usos.
 * Todo se apaga con "menos movimiento", y la inercia y los botones
 * magnéticos solo existen con mouse. Solo se animan transform, opacity y clip-path.
 */

const $ = (s, desde = document) => desde.querySelector(s);
const $$ = (s, desde = document) => [...desde.querySelectorAll(s)];
const raiz = document.documentElement;
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const acercar = (a, b, k) => a + (b - a) * k;

// El aviso evita que el respaldo del <head> vuelva a mostrar todo de golpe.
window.efectosListos = true;

/* ---------- Desplazamiento con inercia ---------- */
let lenis = null;
const alDesplazar = new Set();

function iniciarInercia() {
  if (reducido || !fino) {
    let pendiente = false;
    window.addEventListener('scroll', () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        alDesplazar.forEach((f) => f(0));
      });
    }, { passive: true });
    return;
  }
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, autoRaf: true, allowNestedScroll: true, stopInertiaOnNavigate: true });
  lenis.on('scroll', (l) => alDesplazar.forEach((f) => f(l.velocity)));

  // Con el menú abierto, la página de atrás queda quieta.
  const menu = $('#menu');
  new MutationObserver(() => (menu.classList.contains('abierto') ? lenis.stop() : lenis.start()))
    .observe(menu, { attributeFilter: ['class'] });

  // Los enlaces internos viajan con la misma inercia y después llevan el foco.
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const enlace = ev.target.closest('a[href^="#"]');
    const id = enlace?.getAttribute('href').slice(1);
    const destino = id && document.getElementById(id);
    if (!destino) return;
    ev.preventDefault();
    const distancia = Math.abs(destino.getBoundingClientRect().top);
    lenis.scrollTo(destino, {
      force: true,
      duration: limitar(distancia / 3200, 0.9, 2.1),
      easing: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
      // Si algo cambió de alto durante el viaje, corrige el final.
      onComplete: () => lenis.scrollTo(destino, { force: true, duration: 0.45 }),
    });
    if (!destino.matches('a, button, input, select, textarea, [tabindex]')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
    history.replaceState(null, '', `#${id}`);
  });
}

/* ---------- Apariciones ---------- */
function partirEnPalabras(titulo) {
  if (titulo.dataset.partido) return;
  titulo.dataset.partido = '';
  let i = 0;
  const recorrer = (nodo) => {
    for (const hijo of [...nodo.childNodes]) {
      if (hijo.nodeType === 1) {
        recorrer(hijo);
        continue;
      }
      if (hijo.nodeType !== 3 || !hijo.textContent.trim()) continue;
      // Corta en espacios comunes: los "&nbsp;" mantienen juntas las palabras.
      const partes = hijo.textContent.split(/([ \n\t]+)/);
      const fragmento = document.createDocumentFragment();
      for (const parte of partes) {
        if (!parte) continue;
        if (/^[ \n\t]+$/.test(parte)) {
          fragmento.append(' ');
          continue;
        }
        const caja = document.createElement('span');
        caja.className = 'palabra';
        const dentro = document.createElement('span');
        dentro.style.setProperty('--i', i++);
        dentro.textContent = parte;
        caja.append(dentro);
        fragmento.append(caja);
      }
      hijo.replaceWith(fragmento);
    }
  };
  recorrer(titulo);
}

function iniciarApariciones() {
  if (reducido) return;
  const titulos = $$('main h2, .desarrollo h3, .material h3, .cifras__titulo').filter((h) => !h.closest('.planta, .portada'));
  titulos.forEach(partirEnPalabras);

  const grupos = [
    '.empresa__texto > :not(h2)',
    '.cifras li',
    '.productos__intro > p',
    '.material > :not(h3)',
    '.accesorios > *',
    '.aplicaciones__intro > p',
    '.usos',
    '.desarrollo__texto > :not(h3)',
    '.esquema',
    '.calidad__texto > :not(h2)',
    '.principios > div',
    '.trabajo li',
    '.clientes li',
    '.contacto__datos > :not(h2)',
    '.formulario',
  ];
  const elementos = $$(grupos.join(','));
  // Escalonado entre hermanos, sin pasar de medio segundo.
  for (const e of elementos) {
    const hermanos = [...e.parentElement.children].filter((h) => elementos.includes(h));
    e.style.setProperty('--i', Math.min(hermanos.indexOf(e), 7));
    e.dataset.r = '';
  }
  const imagenes = $$('.capsula, .calidad__foto');
  imagenes.forEach((e) => (e.dataset.rImagen = ''));

  const observador = new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      target.classList.add('visto');
      observador.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  [...titulos, ...elementos, ...imagenes].forEach((e) => observador.observe(e));
}

/* ---------- Botones magnéticos ---------- */
function iniciarMagneticos() {
  if (!fino || reducido) return;
  for (const e of $$('.boton, .cabecera__logo, .progreso')) {
    let caja = null;
    e.addEventListener('pointerenter', () => (caja = e.getBoundingClientRect()));
    e.addEventListener('pointermove', (ev) => {
      if (!caja) return;
      const x = ev.clientX - (caja.left + caja.width / 2);
      const y = ev.clientY - (caja.top + caja.height / 2);
      e.style.setProperty('--mx', `${(x * 0.22).toFixed(1)}px`);
      e.style.setProperty('--my', `${(y * 0.3).toFixed(1)}px`);
    });
    e.addEventListener('pointerleave', () => {
      caja = null;
      e.style.removeProperty('--mx');
      e.style.removeProperty('--my');
    });
  }
}

/* ---------- Paralaje y fotos que se inclinan ---------- */
function iniciarParalaje() {
  if (reducido) return;
  const piezas = [
    { e: $('.capsula--a img'), f: (p) => `translate3d(0, ${p * -7}%, 0) scale(1.16)` },
    { e: $('.capsula--b img'), f: (p) => `translate3d(0, ${p * 7}%, 0) scale(1.16)` },
    { e: $('.capsula--b'), prop: 'translate', f: (p) => `0 ${p * -2.5}rem` },
    { e: $('.calidad__foto img'), f: (p) => `translate3d(0, ${p * 6}%, 0) scale(1.14)` },
    { e: $('.planta__texto h2'), prop: 'translate', f: (p) => `0 ${p * 1.5}rem` },
  ].filter((x) => x.e);

  const enPantalla = new Set();
  const vigia = new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      const pieza = piezas.find((x) => x.e === target);
      if (isIntersecting) enPantalla.add(pieza);
      else enPantalla.delete(pieza);
    }
    actualizar();
  });
  piezas.forEach((x) => vigia.observe(x.e));

  function actualizar() {
    const alto = window.innerHeight;
    for (const pieza of enPantalla) {
      const r = pieza.e.getBoundingClientRect();
      // -1 cuando entra por abajo, 1 cuando sale por arriba.
      const p = limitar(1 - ((r.top + r.height / 2) / (alto + r.height)) * 2, -1, 1);
      pieza.e.style[pieza.prop ?? 'transform'] = pieza.f(p);
    }
  }
  alDesplazar.add(actualizar);
  window.addEventListener('resize', actualizar);

  // Las cápsulas se inclinan hacia el cursor.
  const fotos = $('.empresa__fotos');
  if (!fino || !fotos) return;
  fotos.addEventListener('pointermove', (ev) => {
    const r = fotos.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    fotos.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
    fotos.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
  });
  fotos.addEventListener('pointerleave', () => {
    fotos.style.removeProperty('--rx');
    fotos.style.removeProperty('--ry');
  });
}

/* ---------- Cifras que cuentan ---------- */
function iniciarCifras() {
  if (reducido) return;
  const cifras = $$('[data-cifra]');
  const observador = new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      observador.unobserve(target);
      const final = Number(target.dataset.cifra);
      const inicio = performance.now();
      const duracion = 1600 + Math.min(final, 400) * 1.5;
      const paso = (ahora) => {
        const t = limitar((ahora - inicio) / duracion);
        const s = 1 - Math.pow(1 - t, 4);
        target.textContent = Math.round(final * s);
        // Como en el visor: la letra se ensancha a medida que crece el número.
        target.style.setProperty('--ancho-letra', (62 + 50 * s).toFixed(1));
        if (t < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  for (const c of cifras) {
    // Reserva el ancho final para que nada salte mientras cuenta.
    c.style.minWidth = `${c.dataset.cifra.length}ch`;
    c.textContent = '0';
    c.style.setProperty('--ancho-letra', 62);
    observador.observe(c);
  }
}

/* ---------- Cinta de usos: acelera y cambia de sentido con el desplazamiento ---------- */
function iniciarCinta() {
  const cinta = $('.cinta');
  if (!cinta || reducido) return;
  const pista = $('.cinta__pista', cinta);
  const animacion = pista.getAnimations()[0];
  if (!animacion) return;
  let visible = false;
  let ritmo = 1;
  let meta = 1;
  let sentido = 1;
  let cuadro = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cinta.classList.toggle('cinta--viva', visible);
    if (visible) animacion.play();
    else animacion.pause();
  }).observe(cinta);
  animacion.pause();

  const suavizar = () => {
    ritmo = acercar(ritmo, meta, 0.08);
    meta = acercar(meta, sentido, 0.05);
    animacion.playbackRate = ritmo;
    cinta.style.setProperty('--inclinar', `${limitar((ritmo - sentido) * -1.2, -6, 6).toFixed(2)}deg`);
    cuadro = visible && Math.abs(ritmo - sentido) > 0.01 ? requestAnimationFrame(suavizar) : 0;
  };
  alDesplazar.add((velocidad) => {
    if (!visible || !velocidad) return;
    sentido = velocidad < 0 ? -1 : 1;
    meta = sentido * (1 + Math.min(Math.abs(velocidad) * 0.35, 6));
    if (!cuadro) cuadro = requestAnimationFrame(suavizar);
  });
}

/* ---------- Progreso circular, la boca de un tubo ---------- */
function iniciarProgreso() {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'progreso';
  boton.setAttribute('aria-label', 'Volver arriba');
  boton.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle class="progreso__fondo" cx="24" cy="24" r="21"/>
    <circle class="progreso__linea" cx="24" cy="24" r="21" pathLength="1"/>
    <path class="progreso__flecha" d="M24 31V17m-6 6 6-6 6 6"/></svg>`;
  document.body.append(boton);
  const linea = $('.progreso__linea', boton);
  boton.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { force: true, duration: 2 });
    else window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
    $('.cabecera__logo').focus({ preventScroll: true });
  });
  const actualizar = () => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const p = limitar(window.scrollY / Math.max(1, total));
    linea.style.strokeDashoffset = (1 - p).toFixed(4);
    boton.classList.toggle('progreso--visible', window.scrollY > window.innerHeight * 1.6);
  };
  alDesplazar.add(actualizar);
  actualizar();
  // En el pie ya está "Volver arriba": el botón se aparta.
  new IntersectionObserver(([e]) => boton.classList.toggle('progreso--pie', e.isIntersecting)).observe($('.pie'));
}

/* ---------- Menú: una píldora que sigue al cursor ---------- */
function iniciarIndicador() {
  const nav = $('#menu');
  const marca = document.createElement('span');
  marca.className = 'cabecera__indicador';
  marca.setAttribute('aria-hidden', 'true');
  nav.prepend(marca);
  const enlaces = $$('a:not(.boton)', nav);
  const ir = (enlace) => {
    if (!enlace) {
      marca.style.opacity = 0;
      return;
    }
    marca.style.opacity = 1;
    marca.style.width = `${enlace.offsetWidth}px`;
    marca.style.transform = `translateX(${enlace.offsetLeft}px)`;
  };
  const actual = () => ir(enlaces.find((a) => a.hasAttribute('aria-current')));
  enlaces.forEach((a) => a.addEventListener('pointerenter', () => ir(a)));
  nav.addEventListener('pointerleave', actual);
  new MutationObserver(() => {
    if (!nav.matches(':hover')) actual();
  }).observe(nav, { subtree: true, attributeFilter: ['aria-current'] });
}

/* ---------- Portada: pista para bajar y cabecera con vidrio ---------- */
function iniciarPortada() {
  const pista = $('.portada__pista');
  const portada = $('.portada');
  const cabecera = $('.cabecera');
  const actualizar = () => {
    const y = window.scrollY;
    if (pista) pista.style.opacity = reducido ? 1 : limitar(1 - y / (window.innerHeight * 0.25)).toFixed(3);
    cabecera.classList.toggle('cabecera--vidrio', y > portada.offsetHeight - window.innerHeight * 0.5);
  };
  alDesplazar.add(actualizar);
  actualizar();
}

export function iniciarEfectos() {
  iniciarInercia();
  iniciarApariciones();
  iniciarProgreso();
  iniciarMagneticos();
  iniciarParalaje();
  iniciarCifras();
  iniciarCinta();
  iniciarIndicador();
  iniciarPortada();
  raiz.classList.add('efectos');
}
