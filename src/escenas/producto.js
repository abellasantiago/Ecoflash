import * as THREE from 'three';
import { DIAMETROS, MATERIALES } from '../datos.js';
import { COLORES, geometriaTubo, conProfundidad, crearRenderer, crearCalidad, iluminarConEntorno, ajustarTamano, acercar, segundos, esLiviano } from './comun.js';

const ASPECTO = {
  pvc: { color: COLORES.blanco, franjas: 0, linea: 0, rugosidad: 0.34 },
  pe: { color: COLORES.pe, franjas: 1, linea: 0, rugosidad: 0.34 },
  ppr: { color: COLORES.ppr, franjas: 0, linea: 1, rugosidad: 0.46 },
  ppl: { color: COLORES.ppl, franjas: 0, linea: 0, rugosidad: 0.46 },
};
const LUZ_ENTORNO = 0.75;
const ESCALA = 1.5 / 400; // radio en unidades por cada mm de diámetro
const LARGO = 40; // alcanza para que el fondo del tubo quede fuera de la pantalla
const RETIRO = -12.6; // posición de los tubos que no corresponden al material

/**
 * Tubos concéntricos que se despliegan como un telescopio.
 * El diámetro elegido queda al frente: los mayores retroceden por fuera
 * y los menores se guardan adentro. Todos mantienen su proporción real.
 */
export async function crearProducto(canvas, { reducido = false }) {
  const liviano = esLiviano();
  const renderer = crearRenderer(canvas, { alfa: true, sombras: true });
  const escena = new THREE.Scene();
  // Las sombras se recalculan solo cuando algo se mueve.
  renderer.shadowMap.autoUpdate = false;
  iluminarConEntorno(renderer, escena, LUZ_ENTORNO);
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const sol = new THREE.DirectionalLight(0xffffff, 2.6);
  sol.position.set(3, 6, 7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 });
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.015;
  sol.shadow.radius = 5;
  escena.add(sol);

  const conjunto = new THREE.Group();
  escena.add(conjunto);

  const franjas = { value: 0 };
  const linea = { value: 0 };
  const colorMeta = new THREE.Color(ASPECTO.pvc.color);
  // El PPL tiene sus propios tubos: otras medidas, rosca e interior claro.
  const piezas = [...DIAMETROS, ...MATERIALES.ppl.diametros].map((d) => {
    const esPpl = MATERIALES.ppl.diametros.includes(d);
    const r = d * ESCALA;
    const material = conProfundidad(
      new THREE.MeshStandardMaterial({ color: ASPECTO.pvc.color, roughness: 0.34 }),
      { radio: r, caida: 0.75, fondoExterior: 0, franjas, linea, interior: esPpl ? COLORES.pplInterior : null },
    );
    const malla = new THREE.Mesh(
      geometriaTubo({ ro: r, ri: r * 0.918, largo: LARGO, segmentos: 96, bisel: r * 0.022, filetes: esPpl ? 6 : 0 }),
      material,
    );
    malla.castShadow = malla.receiveShadow = true;
    conjunto.add(malla);
    return { d, r, malla, z: RETIRO };
  });

  let clave = 'pvc';
  const elegido = Object.fromEntries(Object.entries(MATERIALES).map(([k, m]) => [k, m.inicial]));
  let foco = 1.5;
  let centroZ = 0;
  let rugosidad = 0.34;
  let activo = false;
  let cuadro = 0;
  let previo = 0;
  let primera = true;
  let seguido = false;
  const puntero = { x: 0, y: 0 };
  const giro = { x: 0, y: 0 };

  function metas() {
    const { diametros } = MATERIALES[clave];
    const visibles = piezas.filter((p) => diametros.includes(p.d));
    const sel = visibles.findIndex((p) => p.d === elegido[clave]);
    const rMax = visibles.at(-1).r;
    const mayores = visibles.length - 1 - sel;
    const paso = mayores ? Math.min(rMax * 0.36, (rMax * 2.3) / mayores) : 0;
    const frente = (paso * mayores) / 2;
    for (const p of piezas) {
      const i = visibles.indexOf(p);
      if (i < 0) p.meta = RETIRO;
      else if (i >= sel) p.meta = frente - (i - sel) * paso;
      else p.meta = frente - rMax * 0.1 - (sel - i) * rMax * 0.09;
    }
    return { rMax, frente };
  }

  function dibujar(ahora) {
    cuadro = 0;
    if (!activo) return;
    const dt = Math.min(0.05, segundos(ahora, previo));
    if (seguido) calidad.medir(ahora - previo);
    previo = ahora;
    const k = reducido || primera ? 1e4 : 1;
    const { rMax, frente } = metas();
    let movio = 0;

    for (const p of piezas) {
      const z = acercar(p.z, p.meta, 5.5 * k, dt);
      movio += Math.abs(z - p.z);
      p.z = z;
      p.malla.position.z = z;
      p.malla.visible = z > RETIRO + 2.7;
      p.malla.material.color.lerp(colorMeta, 1 - Math.exp(-6 * k * dt));
      p.malla.material.roughness = rugosidad;
    }
    const a = ASPECTO[clave];
    rugosidad = acercar(rugosidad, a.rugosidad, 6 * k, dt);
    const f = acercar(franjas.value, a.franjas, 6 * k, dt);
    const l = acercar(linea.value, a.linea, 6 * k, dt);
    movio += Math.abs(f - franjas.value) + Math.abs(l - linea.value);
    franjas.value = f;
    linea.value = l;

    const nuevoFoco = acercar(foco, rMax, 3.6 * k, dt);
    const nuevoCentro = acercar(centroZ, frente * 0.35, 4 * k, dt);
    movio += Math.abs(nuevoFoco - foco) + Math.abs(nuevoCentro - centroZ);
    foco = nuevoFoco;
    centroZ = nuevoCentro;

    const gx = acercar(giro.x, puntero.x * 0.16, 4, dt);
    const gy = acercar(giro.y, puntero.y * 0.1, 4, dt);
    movio += Math.abs(gx - giro.x) + Math.abs(gy - giro.y);
    giro.x = gx;
    giro.y = gy;

    // En visores anchos el tubo se ve más de costado y sale por el borde.
    const perfil = 0.66 + Math.min(1, Math.max(0, (camara.aspect - 1.3) / 1.7)) * 0.44;
    conjunto.rotation.set(0.26 + gy, perfil + gx, 0);
    // En pantallas angostas la cámara se aleja para que el tubo entre completo.
    const ajuste = camara.aspect < 1 ? 1 / Math.max(0.6, camara.aspect) : 1;
    const dist = foco * 7.1 * ajuste;
    camara.position.set(0, 0, dist);
    camara.lookAt(0, 0, 0);
    conjunto.position.set(foco * (0.16 - Math.max(0, camara.aspect - 3) * 1.4) - Math.sin(perfil) * centroZ * 0.5, foco * 0.1, 0);
    const s = Math.max(0.6, foco * 2.4);
    Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
    sol.shadow.camera.updateProjectionMatrix();

    renderer.shadowMap.needsUpdate = true;
    renderer.render(escena, camara);
    primera = false;
    seguido = movio > 0.0006;
    if (seguido) pedir();
    else calidad.reiniciar();
  }

  function pedir() {
    if (activo && !cuadro) cuadro = requestAnimationFrame(dibujar);
  }

  if (!liviano && !reducido) {
    window.addEventListener('pointermove', (ev) => {
      if (!activo) return;
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
      pedir();
    }, { passive: true });
  }
  function medir() {
    ajustarTamano(renderer, camara, canvas, calidad.dpr);
    pedir();
  }
  const calidad = crearCalidad(1.5, medir);
  new ResizeObserver(medir).observe(canvas);
  medir();
  await renderer.compileAsync(escena, camara);

  return {
    material(nueva) {
      clave = nueva;
      colorMeta.setHex(ASPECTO[nueva].color);
      pedir();
    },
    diametro(material, d) {
      elegido[material] = d;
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
