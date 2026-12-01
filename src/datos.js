// Los rangos son los que publica Ecoflash y también figuran en index.html.
// Los diámetros intermedios son medidas nominales de referencia dentro de cada rango.
export const DIAMETROS = [20, 25, 32, 40, 50, 63, 75, 90, 110, 125, 140, 160, 180, 200, 225, 250, 280, 315, 355, 400];

const entre = (min, max) => DIAMETROS.filter((d) => d >= min && d <= max);

export const MATERIALES = {
  pvc: { nombre: 'PVC', min: 32, max: 400, inicial: 200, diametros: entre(32, 400) },
  pe: { nombre: 'Polietileno', min: 20, max: 400, inicial: 110, diametros: entre(20, 400) },
  ppr: { nombre: 'Polipropileno PPR', min: 20, max: 75, inicial: 40, diametros: entre(20, 75) },
  // El PPL se vende en pulgadas. Los milímetros son el diámetro de la rosca BSP,
  // solo para dibujar los tubos en proporción: no se muestran.
  ppl: {
    nombre: 'Polipropileno PPL',
    inicial: 26.4,
    diametros: [21, 26.4, 33.2, 41.9, 47.8, 59.6],
    pulgadas: ['½', '¾', '1', '1¼', '1½', '2'],
  },
};

/** Cómo se escribe y se lee en voz alta una medida de un material. */
export function medida(clave, d) {
  const { diametros, pulgadas } = MATERIALES[clave];
  if (!pulgadas) return { numero: String(d), unidad: 'mm', texto: `${d} mm`, voz: `${d} milímetros` };
  const n = pulgadas[diametros.indexOf(d)];
  return { numero: `${n}"`, unidad: '', texto: `${n}"`, voz: `${n} ${d > 33.2 ? 'pulgadas' : 'pulgada'}` };
}

// `region` es el encuadre del dibujo en pantallas angostas: [x, y, ancho, alto].
export const USOS = {
  agua: {
    titulo: 'Suministro de agua',
    texto: 'Redes que llevan el agua hasta cada conexión.',
    materiales: ['pvc', 'pe'],
    region: [0, 250, 800, 500],
  },
  saneamiento: {
    titulo: 'Saneamiento',
    texto: 'Redes que recogen y conducen los efluentes.',
    materiales: ['pvc'],
    region: [290, 330, 830, 500],
  },
  agro: {
    titulo: 'Agro',
    texto: 'Tuberías para el campo.',
    materiales: ['pvc', 'pe'],
    region: [1040, 200, 560, 660],
  },
  edificacion: {
    titulo: 'Edificación y construcción',
    texto: 'Tuberías para obras y edificios.',
    materiales: ['pvc', 'pe'],
    region: [420, 60, 480, 650],
  },
  telecomunicaciones: {
    titulo: 'Telecomunicaciones',
    texto: 'Conductos para cables de telecomunicaciones.',
    materiales: ['pe'],
    region: [480, 150, 640, 500],
  },
  electricidad: {
    titulo: 'Conductos eléctricos',
    texto: 'Conductos para cables eléctricos.',
    materiales: ['pe'],
    region: [560, 130, 480, 500],
  },
  hogar: {
    titulo: 'Instalaciones internas',
    texto: 'Cañerías dentro de los hogares.',
    materiales: ['ppr'],
    region: [50, 130, 400, 400],
  },
};
