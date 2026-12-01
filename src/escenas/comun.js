import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Los colores de los tubos salen de fotos de referencia. Algunos están corregidos
// porque la luz de la escena los aclara o satura. Ver docs/diseno.md.
export const COLORES = {
  blanco: 0xc8c5bd, // PVC blanco
  gris: 0xa8b6c7, // PVC UNIT 206
  azul: 0x1169af, // PVC a presión UNIT 215
  pe: 0x17191a,
  ppr: 0x488149,
  ppl: 0x8e483c,
  pplInterior: 0xd9dbe2,
  franjaPe: 0x3481bb,
  lineaPpr: 0xf4f6f2,
  verde: 0x008f36,
  lima: 0x96bd0d,
};

/**
 * Tubo con el frente en z = 0 y el cuerpo hacia -z.
 * Los puntos extra junto a cada arista mantienen el bisel nítido.
 * `filetes` es la cantidad de vueltas de rosca que lleva la punta.
 */
export function geometriaTubo({ ro = 1, ri = 0.9, largo = 6, segmentos = 48, bisel = 0.03, desde = 0, arco = Math.PI * 2, filetes = 0 }) {
  const e = bisel * 0.2;
  // Cada filete es un anillo con cresta y fondo planos, para que la luz marque los bordes.
  const paso = ro * 0.085;
  const rosca = Array.from({ length: filetes }, (_, i) => {
    const z = -bisel - e * 2 - paso * (filetes - i);
    return [
      [ro, z, 0],
      [ro * 0.965, z + paso * 0.2, 0],
      [ro * 0.965, z + paso * 0.5, 0],
      [ro, z + paso * 0.7, 0],
    ];
  }).flat();
  const perfil = [
    [ro, -largo, 0],
    ...rosca,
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
 * `franjas` son las azules del PE, `linea` es la blanca del PPR e `interior`
 * es el color de adentro, si es distinto al de afuera.
 */
export function conProfundidad(material, { radio = 1, caida = 1.25, fondoExterior = 0.9, franjas = null, linea = null, interior = null } = {}) {
  const uniforms = {
    uRadio: { value: radio },
    uCaida: { value: caida },
    uFondo: { value: fondoExterior },
    uFranjas: franjas ?? { value: 0 },
    uFranjaColor: { value: new THREE.Color(COLORES.franjaPe) },
    uLinea: linea ?? { value: 0 },
    uLineaColor: { value: new THREE.Color(COLORES.lineaPpr) },
    uInterior: { value: new THREE.Color(interior ?? 0xffffff) },
    uConInterior: { value: interior === null ? 0 : 1 },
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
        uniform vec3 uFranjaColor;
        uniform float uLinea;
        uniform vec3 uLineaColor;
        uniform vec3 uInterior;
        uniform float uConInterior;
        varying float vInterior;
        varying float vHondo;
        varying float vRadio;
        varying float vFrente;
        varying vec2 vPlano;
        // mitad es medio ancho de la franja, en vueltas.
        float franjaEn(float vuelta, float cantidad, float fase, float mitad) {
          float cerca = abs(fract(vuelta * cantidad + fase) - 0.5) / cantidad;
          // El límite evita una línea falsa donde el ángulo vuelve a empezar.
          float borde = min(fwidth(vuelta) * 0.75, 0.0033);
          return 1.0 - smoothstep(mitad, mitad + borde, cerca);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uFranjas + uLinea > 0.001) {
          float vuelta = atan(vPlano.y, vPlano.x) / 6.2831853;
          float afuera = (1.0 - step(0.5, vInterior)) * smoothstep(0.03, 0.036, vHondo);
          diffuseColor.rgb = mix(diffuseColor.rgb, uFranjaColor, franjaEn(vuelta, 6.0, 0.0, 0.0083) * uFranjas * afuera);
          // Una sola línea, del lado que mira a la cámara.
          diffuseColor.rgb = mix(diffuseColor.rgb, uLineaColor, franjaEn(vuelta, 1.0, 0.1, 0.014) * uLinea * afuera);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uInterior, uConInterior * step(0.5, vInterior));`,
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
