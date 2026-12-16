import * as THREE from 'three';
import tubos from './empaque.json';
import { COLORES, geometriaTubo, conProfundidad, crearRenderer, crearCalidad, iluminarConEntorno, ajustarTamano, acercar, segundos, esLiviano } from './comun.js';

const RI_CENTRO = 0.925;
const FONDO_CENTRO = -0.95;
const LUZ_ENTORNO = 0.5;
const FOV = 34;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const PARED = { blanco: 0.91, gris: 0.9, azul: 0.86, pe: 0.84, ppr: 0.72, ppl: 0.72 };

const salidaSuave = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Portada: pila de tubos con un tubo central que enmarca el título.
 * `bocaPx()` devuelve el diámetro en píxeles que debe tener la boca central.
 */
export async function crearPortada(canvas, { bocaPx, reducido = false }) {
  const liviano = esLiviano();
  const renderer = crearRenderer(canvas, { sombras: false });
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x000000);
  iluminarConEntorno(renderer, escena, LUZ_ENTORNO);

  const camara = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);

  const sol = new THREE.DirectionalLight(0xfffaf0, 2.7);
  sol.position.set(-3.6, 5, 6);
  escena.add(sol);
  const relleno = new THREE.DirectionalLight(0xd6f2ff, 0.7);
  relleno.position.set(5, -2, 5);
  escena.add(relleno);

  // Pila de tubos: un solo dibujo por material.
  const matriz = new THREE.Matrix4();
  const color = new THREE.Color();
  const grupos = Object.entries(PARED).map(([clave, ri]) => {
    const lista = tubos
      .filter((t) => t[3] === clave)
      .map(([x, y, d], i) => {
        const ruido = Math.sin(x * 91.7 + y * 47.3 + i) * 0.5 + 0.5;
        const lejos = Math.hypot(x, y);
        // Los tubos pegados al aro central se mueven poco, para no taparlo.
        const hueco = lejos - d / 400 - 1;
        const libre = 0.12 + 0.88 * THREE.MathUtils.smoothstep(hueco, 0.02, 0.75);
        return { x, y, r: d / 400, libre, base: -0.02 - ruido * 0.2, empuje: 0, vel: 0, gx: 0, gy: 0, demora: Math.max(0, lejos - 1) * 0.28 + ruido * 0.18, ruido };
      });
    const material = conProfundidad(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: clave === 'pe' ? 0.32 : 0.36 }),
      { caida: 1.15, fondoExterior: 0.85, interior: clave === 'ppl' ? COLORES.pplInterior : null },
    );
    const malla = new THREE.InstancedMesh(
      geometriaTubo({ ri, largo: 5, segmentos: liviano ? 36 : 48, bisel: 0.035 }),
      material,
      lista.length,
    );
    malla.frustumCulled = false;
    lista.forEach((t, i) => malla.setColorAt(i, color.setHex(COLORES[clave]).offsetHSL(0, 0, (t.ruido - 0.5) * 0.05)));
    escena.add(malla);
    return { malla, lista };
  });

  // Tubo central: los dos verdes de la "O" del logo, separados en diagonal.
  const centro = new THREE.Group();
  const corte = THREE.MathUtils.degToRad(32);
  [
    [COLORES.verde, corte + Math.PI],
    [COLORES.lima, corte],
  ].forEach(([hex, desde]) => {
    const mitad = new THREE.Mesh(
      geometriaTubo({ ro: 1, ri: RI_CENTRO, largo: 5, segmentos: 128, bisel: 0.02, desde, arco: Math.PI }),
      conProfundidad(
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3 }),
        { caida: 0, fondoExterior: 0 },
      ),
    );
    centro.add(mitad);

    // Pared interior luminosa: pasa del color del tubo al blanco de la página.
    const largo = -FONDO_CENTRO;
    const pared = new THREE.CylinderGeometry(RI_CENTRO - 0.002, RI_CENTRO - 0.002, largo, 128, 1, true, desde, Math.PI);
    pared.translate(0, -largo / 2, 0);
    pared.rotateX(Math.PI / 2);
    centro.add(
      new THREE.Mesh(
        pared,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          uniforms: { uColor: { value: new THREE.Color(hex).convertLinearToSRGB() }, uLargo: { value: largo } },
          vertexShader: `varying float vP; uniform float uLargo;
            void main(){ vP = -position.z / uLargo; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying float vP; uniform vec3 uColor;
            void main(){
              float luz = smoothstep(0.0, 0.8, pow(clamp(vP, 0.0, 1.0), 0.62));
              gl_FragColor = vec4(mix(uColor * 0.82, vec3(1.0), luz), 1.0);
            }`,
        }),
      ),
    );
  });
  const luz = new THREE.Mesh(
    new THREE.CircleGeometry(RI_CENTRO + 0.01, 128),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  );
  luz.position.z = FONDO_CENTRO;
  centro.add(luz);
  escena.add(centro);

  // Reacción al cursor: los tubos avanzan, giran la boca hacia él y rebotan como un resorte.
  const ALCANCE = 0.55;
  const AVANCE = 0.8;
  const GIRO = 0.42;
  const giro = new THREE.Quaternion();
  const eje = new THREE.Vector3();
  const posicion = new THREE.Vector3();
  const escala = new THREE.Vector3();
  const ondas = [];

  // Estado
  let progreso = 0;
  let progresoVisto = 0;
  let distancia = 4;
  let reloj = 0;
  let previo = 0;
  let activo = false;
  let cuadro = 0;
  let seguido = false;
  const puntero = { x: 0, y: 0, dentro: false };
  const mira = { x: 0, y: 0 };
  const DURACION = 1.5;
  const FIN_ENTRADA = reducido ? 0 : 2.6;

  const calidad = crearCalidad(1.5, () => medir());

  function medir() {
    ajustarTamano(renderer, camara, canvas, calidad.dpr);
    const h = canvas.clientHeight;
    if (h) distancia = (RI_CENTRO * h) / (bocaPx() * TAN);
    pedir();
  }

  function acomodar(dt) {
    let movio = false;
    const alto = distancia * TAN;
    const px = puntero.x * alto * camara.aspect;
    const py = puntero.y * alto;
    const cerca = puntero.dentro && progresoVisto < 0.25;
    // Las ondas de un clic se alejan del punto y se apagan.
    for (let k = ondas.length - 1; k >= 0; k--) {
      ondas[k].t += dt;
      if (ondas[k].t > 2.2) ondas.splice(k, 1);
    }
    if (ondas.length) movio = true;
    for (const { malla, lista } of grupos) {
      for (let i = 0; i < lista.length; i++) {
        const t = lista[i];
        let meta = 0;
        let gx = 0;
        let gy = 0;
        if (cerca) {
          const dx = px - t.x;
          const dy = py - t.y;
          const d2 = dx * dx + dy * dy;
          const peso = Math.exp(-d2 / (ALCANCE * ALCANCE));
          meta = AVANCE * peso;
          // La boca mira hacia el cursor: más giro a media distancia, ninguno justo encima.
          const d = Math.sqrt(d2) || 1;
          const gira = GIRO * peso * Math.min(1, d / 0.35);
          gx = (dx / d) * gira;
          gy = (dy / d) * gira;
        }
        for (const o of ondas) {
          const d = Math.hypot(t.x - o.x, t.y - o.y);
          const frente = d - o.t * 4.2;
          meta += 0.55 * Math.exp(-(frente * frente) / 0.09) * Math.exp(-o.t * 1.4);
        }
        meta *= t.libre;
        gx *= t.libre;
        gy *= t.libre;
        // Resorte con un poco de rebote.
        t.vel += (meta - t.empuje) * 110 * dt;
        t.vel *= Math.exp(-11 * dt);
        t.empuje += t.vel * dt;
        t.gx = acercar(t.gx, gx, 7, dt);
        t.gy = acercar(t.gy, gy, 7, dt);
        if (Math.abs(t.vel) > 0.002 || Math.abs(meta - t.empuje) > 0.0008 || Math.abs(t.gx - gx) + Math.abs(t.gy - gy) > 0.001) movio = true;
        const entrada = reducido ? 1 : salidaSuave(Math.min(1, Math.max(0, (reloj - t.demora) / DURACION)));
        const angulo = Math.hypot(t.gx, t.gy);
        // Girar el frente (+z) hacia (gx, gy) es girar sobre z × g.
        if (angulo > 1e-5) giro.setFromAxisAngle(eje.set(-t.gy / angulo, t.gx / angulo, 0), angulo);
        else giro.identity();
        posicion.set(t.x, t.y, t.base + t.empuje - (1 - entrada) * 1.5);
        malla.setMatrixAt(i, matriz.compose(posicion, giro, escala.set(t.r, t.r, 1)));
      }
      malla.instanceMatrix.needsUpdate = true;
    }
    return movio;
  }

  function dibujar(ahora) {
    cuadro = 0;
    if (!activo) return;
    const real = segundos(ahora, previo);
    const dt = Math.min(0.05, real);
    if (seguido) calidad.medir(ahora - previo);
    previo = ahora;
    const entrando = reloj < FIN_ENTRADA;
    // Usa el tiempo real para que la entrada no se alargue en equipos lentos.
    if (entrando) reloj += Math.min(0.3, real);

    progresoVisto = reducido ? 0 : acercar(progresoVisto, progreso, 9, dt);
    if (Math.abs(progreso - progresoVisto) < 0.0004) progresoVisto = progreso;
    const p = Math.min(1, progresoVisto / 0.9);
    const avance = p * p * (3 - 2 * p);

    const calma = 1 - avance;
    const mx = acercar(mira.x, reducido ? 0 : puntero.x * 0.13 * calma, 4, dt);
    const my = acercar(mira.y, reducido ? 0 : puntero.y * 0.09 * calma, 4, dt);
    const miraMovio = Math.abs(mx - mira.x) + Math.abs(my - mira.y) > 0.0002;
    mira.x = mx;
    mira.y = my;
    camara.position.set(mx, my, THREE.MathUtils.lerp(distancia, -0.25, avance));
    camara.lookAt(mx * 0.25, my * 0.25, camara.position.z - 4);

    const tubosMovieron = acomodar(dt);
    renderer.render(escena, camara);
    seguido = entrando || tubosMovieron || miraMovio || progreso !== progresoVisto;
    if (seguido) pedir();
    else calidad.reiniciar();
  }

  function pedir() {
    if (activo && !cuadro) cuadro = requestAnimationFrame(dibujar);
  }

  if (!liviano && !reducido) {
    window.addEventListener('pointermove', (ev) => {
      const caja = canvas.getBoundingClientRect();
      puntero.dentro = ev.clientY < caja.bottom;
      puntero.x = ((ev.clientX - caja.left) / caja.width) * 2 - 1;
      puntero.y = 1 - ((ev.clientY - caja.top) / caja.height) * 2;
      if (puntero.dentro) pedir();
    }, { passive: true });
    // Un clic sobre la pila manda una onda que la recorre.
    window.addEventListener('pointerdown', (ev) => {
      if (!puntero.dentro || progresoVisto > 0.25 || ev.target.closest('a, button, .cabecera')) return;
      const alto = distancia * TAN;
      ondas.push({ x: puntero.x * alto * camara.aspect, y: puntero.y * alto, t: 0 });
      if (ondas.length > 4) ondas.shift();
      pedir();
    });
    document.documentElement.addEventListener('pointerleave', () => {
      puntero.dentro = false;
      pedir();
    });
  }
  new ResizeObserver(medir).observe(canvas);
  medir();
  acomodar(0);
  camara.position.set(0, 0, distancia);
  // La placa prepara los materiales sin frenar la página.
  await renderer.compileAsync(escena, camara);

  return {
    progreso(valor) {
      progreso = valor;
      pedir();
    },
    /** Al recuperar la placa de video hay que volver a crear la iluminación. */
    redibujar() {
      iluminarConEntorno(renderer, escena, LUZ_ENTORNO);
      pedir();
    },
    activar(valor) {
      if (valor === activo) return;
      activo = valor;
      previo = performance.now();
      seguido = false;
      calidad.reiniciar();
      pedir();
    },
  };
}
