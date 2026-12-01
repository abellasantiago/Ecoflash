import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const COLORES = {
  azul: 0x1c5cc8,
  gris: 0x8b969d,
  pe: 0x14191b,
  ppr: 0x1f9a4c,
  verde: 0x008f36,
  lima: 0x96bd0d,
};

/**
 * Tubo con el frente en z = 0 y el cuerpo hacia -z.
 * Los puntos extra junto a cada arista mantienen el bisel nítido.
 */
export function geometriaTubo({ ro = 1, ri = 0.9, largo = 6, segmentos = 48, bisel = 0.03, desde = 0, arco = Math.PI * 2 }) {
  const e = bisel * 0.2;
  const perfil = [
    [ro, -largo, 0],
    [ro, -bisel - e, 0],
    [ro, -bisel, 0],
    [ro - bisel * 0.7, 0, 0],
    [ro - bisel * 0.7 - e, 0, 0],
    [ri + e * 2, 0, 0],
    [ri + e, 0, 0],
    [ri, -e * 2, 1],
    [ri, -e * 4, 1],
    [ri, -largo, 1],
  ];
  const geo = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), segmentos, desde, arco);
  const interior = new Float32Array(geo.attributes.position.count);
  for (let i = 0; i < interior.length; i++) interior[i] = perfil[i % perfil.length][2];
  geo.setAttribute('aInterior', new THREE.BufferAttribute(interior, 1));
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Oscurece el interior de cada tubo y los espacios entre tubos a medida que
 * ganan profundidad. Evita calcular oclusión ambiental en tiempo real.
 */
export function conProfundidad(material, { radio = 1, caida = 1.25, fondoExterior = 0.9, franjas = null } = {}) {
  const uniforms = {
    uRadio: { value: radio },
    uCaida: { value: caida },
    uFondo: { value: fondoExterior },
    uFranjas: franjas ?? { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aInterior;
        uniform float uRadio;
        varying float vInterior;
        varying float vHondo;
        varying float vRadio;
        varying float vFrente;
        varying vec2 vPlano;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vInterior = aInterior;
        vHondo = -position.z;
        vPlano = position.xy;
        #ifdef USE_INSTANCING
          vRadio = length(instanceMatrix[0].xyz);
          vFrente = (instanceMatrix * vec4(position, 1.0)).z;
        #else
          vRadio = uRadio;
          vFrente = position.z;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCaida;
        uniform float uFondo;
        uniform float uFranjas;
        varying float vInterior;
        varying float vHondo;
        varying float vRadio;
        varying float vFrente;
        varying vec2 vPlano;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uFranjas > 0.001) {
          float giro = atan(vPlano.y, vPlano.x) / 6.2831853 * 6.0;
          float cerca = abs(fract(giro) - 0.5);
          // El límite evita una línea falsa donde el ángulo vuelve a empezar.
          float borde = min(fwidth(giro) * 0.75, 0.02);
          float franja = 1.0 - smoothstep(0.05, 0.05 + borde, cerca);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.16, 0.68), franja * uFranjas * (1.0 - step(0.5, vInterior)) * smoothstep(0.03, 0.036, vHondo));
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float sombraInterior = exp(-max(vHondo, 0.0) / max(vRadio, 0.001) * uCaida);
        // Un tubo que todavía está atrás también tiene la boca a oscuras.
        if (uFondo > 0.0) sombraInterior *= smoothstep(-uFondo, 0.0, vFrente + max(vHondo, 0.0) + 0.22);
        float sombraExterior = uFondo > 0.0 ? smoothstep(-uFondo, 0.04, vFrente) : 1.0;
        outgoingLight *= mix(0.02, 1.0, mix(sombraExterior, sombraInterior, smoothstep(0.2, 0.8, vInterior)));
        #include <opaque_fragment>`,
      );
  };
  return material;
}

/** Pantallas chicas o táctiles: menos detalle y sin seguimiento del puntero. */
export const esLiviano = () => window.matchMedia('(max-width: 800px), (pointer: coarse)').matches;

export function crearRenderer(canvas, { sombras = true, alfa = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: alfa, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = sombras;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

export function iluminarConEntorno(renderer, escena, intensidad) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  escena.environment = pmrem.fromScene(sala, 0.03).texture;
  escena.environmentIntensity = intensidad;
  sala.dispose?.();
  pmrem.dispose();
}

/**
 * Baja la resolución si el equipo no llega a un movimiento fluido. Si ni al
 * mínimo mejora, el límite es otro (como el ahorro de batería) y la restaura.
 * Solo mide cuadros seguidos, para no contar las pausas entre animaciones.
 */
export function crearCalidad(dprMax, alCambiar) {
  let dpr = Math.min(window.devicePixelRatio || 1, dprMax);
  const minimo = Math.min(dpr, 0.8);
  let suma = 0;
  let cuadros = 0;
  let inicial = null;
  let fija = false;
  return {
    get dpr() {
      return dpr;
    },
    reiniciar() {
      suma = cuadros = 0;
    },
    medir(ms) {
      if (fija || ms > 250) return;
      suma += ms;
      if (++cuadros < 14) return;
      const promedio = suma / cuadros;
      suma = cuadros = 0;
      if (promedio <= 21) return;
      if (dpr > minimo) {
        inicial ??= { dpr, promedio };
        dpr = Math.max(minimo, dpr * 0.82);
        alCambiar();
      } else if (inicial && promedio > inicial.promedio * 0.9) {
        dpr = inicial.dpr;
        fija = true;
        alCambiar();
      }
    },
  };
}

/** Ajusta el tamaño real del canvas. */
export function ajustarTamano(renderer, camara, canvas, dpr) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const previo = renderer.getSize(new THREE.Vector2());
  if (previo.x === w && previo.y === h && renderer.getPixelRatio() === dpr) return;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}

/**
 * Segundos desde el cuadro anterior. Nunca da cero ni negativo: la marca de
 * tiempo del navegador puede ser anterior a `previo`.
 */
export const segundos = (ahora, previo) => Math.max(0.001, (ahora - previo) / 1000);

/** Acercamiento suave que no depende de los cuadros por segundo. */
export const acercar = (actual, meta, rapidez, dt) => actual + (meta - actual) * (1 - Math.exp(-rapidez * dt));
