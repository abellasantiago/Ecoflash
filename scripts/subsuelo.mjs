// Dibuja la ilustración del subsuelo. Salida: src/subsuelo.svg
// Uso: npm run subsuelo
import { writeFile } from 'node:fs/promises';

// Los tubos usan los colores de docs/diseno.md, ajustados para que se vean sobre la tierra.
const C = {
  azul: '#2B84CF', // PVC a presión UNIT 215
  azulLuz: '#A5D2F7',
  blanco: '#C6CBCB', // PVC de saneamiento
  blancoLuz: '#F3F5F4',
  gris: '#9FB0C6', // PVC UNIT 206
  grisLuz: '#DCE6F3',
  lima: '#B4DB2A',
  naranja: '#F2913D',
  pe: '#0A1210',
  ppr: '#468449',
  pprLuz: '#A3CFA4',
  hondo: '#06341E',
};
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// Cada tramo: cuerpo del tubo, reflejo y agua o señal en movimiento.
const tramo = (d, ancho, color, luz, flujo = '#fff') => `
  <path d="${d}" stroke="${color}" stroke-width="${ancho}"/>
  <path d="${d}" stroke="${luz}" stroke-width="${Math.max(1.5, ancho * 0.16)}" opacity=".75"/>
  <path class="flujo" d="${d}" stroke="${flujo}" stroke-width="${Math.max(2, ancho * 0.26)}"/>`;

// El polietileno es negro: lleva un borde claro para verse sobre la tierra.
const tramoPe = (d, ancho) =>
  `<path d="${d}" stroke="#A9C9B6" stroke-width="${ancho + 3}"/>${tramo(d, ancho, C.pe, '#3F95D6', '#E3EEFF')}`;

const red = (id, contenido) =>
  `<g class="red" data-red="${id}" fill="none" stroke-linecap="round" stroke-linejoin="round">${contenido}</g>`;

const piedras = [
  [90, 610, 20, 11], [250, 800, 34, 17], [470, 600, 15, 9], [690, 845, 30, 14],
  [905, 610, 18, 10], [1010, 840, 38, 18], [1330, 640, 22, 12], [1500, 770, 34, 16],
  [1420, 560, 13, 8], [400, 850, 22, 10], [1240, 735, 16, 9], [60, 745, 16, 9],
]
  .map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#fff" opacity=".055"/>`)
  .join('');

const cultivo = rep(17, (i) => {
  const x = 1325 + i * 16;
  return `<path d="M${x} 430v-20m0 8c-6 0-8-5-8-10m8 5c6 0 8-5 8-10"/>`;
});

const ventanas = rep(4, (f) =>
  rep(2, (c) => `<rect x="${596 + c * 70}" y="${112 + f * 84}" width="46" height="${f === 3 ? 72 : 44}" rx="2"/>`),
);

const aspas = rep(12, (i) => {
  const x = (1160 + Math.cos((i * Math.PI) / 6) * 46).toFixed(1);
  const y = (216 + Math.sin((i * Math.PI) / 6) * 46).toFixed(1);
  return `<path d="M1160 216 ${x} ${y}"/>`;
});

const tritubo = [0, 1, 2]
  .map((i) => {
    const d = `M${936 + i * 8} 432V${462 + i * 8}q0 12-12 12H${592 - i * 8}q-12 0-12-12V437`;
    return tramo(d, 5.5, C.lima, '#EEFBB8');
  })
  .join('');

const riego = [1380, 1462, 1545]
  .map(
    (x) => `${tramoPe(`M${x} 492V392`, 7)}
  <g class="riego" stroke="${C.azul}" stroke-width="3">
    <path d="M${x} 386q-18-28-38 4"/><path d="M${x} 386q18-28 38 4"/>
    <path d="M${x} 386q-8-36-22-18"/><path d="M${x} 386q8-36 22-18"/>
  </g>`,
  )
  .join('');

const svg = `<svg class="subsuelo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-labelledby="subsuelo-t" xmlns="http://www.w3.org/2000/svg">
<title id="subsuelo-t">Corte del terreno con una casa, un edificio, una calle y un campo, y las redes de tuberías que pasan por debajo</title>
<defs>
  <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE6F2"/><stop offset="1" stop-color="#F1F8E4"/></linearGradient>
  <linearGradient id="t1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14693F"/><stop offset="1" stop-color="#0F5836"/></linearGradient>
  <linearGradient id="t2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C4B2D"/><stop offset="1" stop-color="#093D25"/></linearGradient>
  <linearGradient id="t3" gradientUnits="userSpaceOnUse" x1="0" y1="715" x2="0" y2="815"><stop offset="0" stop-color="#07321E"/><stop offset="1" stop-color="#042414"/></linearGradient>
  <linearGradient id="muro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E7EFEA"/></linearGradient>
</defs>

<rect x="-600" y="-600" width="2800" height="1040" fill="url(#cielo)"/>
<g fill="none" stroke-width="17">
  <path d="M1463 92a50 50 0 0 0-70 70" stroke="#008F36"/>
  <path d="M1400 170a50 50 0 0 0 70-70" stroke="#96BD0D"/>
</g>
<path d="M-600 430V360q300-70 620-30t560-20 520 10 640-40 460 50V430Z" fill="#BFDDA6"/>
<path d="M-600 430V395q420-50 820-15t760-20 1220 10V430Z" fill="#98C673"/>

<rect x="-600" y="430" width="2800" height="140" fill="url(#t1)"/>
<path d="M-600 560q300-18 640 0t620 4 560-8 980 4V760H-600Z" fill="url(#t2)"/>
<path d="M-600 715q360 20 720 2t640 6 620-8 820 4V1500H-600Z" fill="url(#t3)"/>
${piedras}
<rect x="-600" y="426" width="2800" height="9" fill="#5FA046"/>
<rect x="775" y="424" width="270" height="13" rx="2" fill="#4A565B"/>
<path d="M790 430.500h240" stroke="#E9EFEC" stroke-width="2" stroke-dasharray="22 16"/>

<!-- Casa en corte -->
<g>
  <path d="M92 258 248 150 404 258Z" fill="${C.hondo}"/>
  <rect x="112" y="250" width="272" height="178" fill="url(#muro)"/>
  <path d="M112 250h272v178H112z" fill="none" stroke="${C.hondo}" stroke-width="7"/>
  <path d="M262 254v174" stroke="${C.hondo}" stroke-width="5"/>
  <g fill="none" stroke="#8AA396" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">
    <path d="M166 428v-46h84v46M166 382h84M192 382v9h30v-9"/>
    <path d="M283 428v-18h86v18M283 410h86"/>
    <path d="M150 278h30v34h-30zM165 278v34M150 295h30"/>
  </g>
</g>

<!-- Edificio -->
<g>
  <rect x="520" y="92" width="226" height="336" fill="url(#muro)" stroke="${C.hondo}" stroke-width="7"/>
  <rect x="508" y="80" width="250" height="17" rx="3" fill="${C.hondo}"/>
  <path d="M520 176h226M520 260h226M520 344h226" stroke="${C.hondo}" stroke-width="5"/>
  <g fill="#C9DFEA">${ventanas}</g>
</g>

<!-- Calle: alumbrado, gabinete y antena -->
<g fill="none" stroke="${C.hondo}" stroke-linecap="round" stroke-linejoin="round">
  <path d="M826 424V246q0-22 22-22h34" stroke-width="7"/><path d="M872 226h30" stroke-width="11"/>
  <path d="M985 424 1010 170l25 254M989 386h42M993 340h34M998 292h24M1002 244h16M989 386l38-46M1031 386l-38-46M993 340l29-48M1027 340l-29-48" stroke-width="4"/>
  <path d="M1010 170v-26M994 158a22 22 0 0 1 0-30M1026 158a22 22 0 0 0 0-30M984 168a36 36 0 0 1 0-50M1036 168a36 36 0 0 0 0-50" stroke-width="4"/>
</g>
<rect x="922" y="374" width="42" height="52" rx="4" fill="#DDE7E1" stroke="${C.hondo}" stroke-width="4"/>
<path d="M931 388h24M931 398h24" stroke="${C.hondo}" stroke-width="3"/>

<!-- Campo: molino, tanque y cultivo -->
<g fill="none" stroke="${C.hondo}" stroke-linecap="round" stroke-linejoin="round">
  <path d="M1134 426 1160 232l26 194M1139 388h42M1144 344h32M1150 298h20M1139 388l37-44M1181 388l-37-44" stroke-width="4"/>
  <path d="M1160 216h60l14-14v28l-14-14" stroke-width="4"/>
  <g class="molino" stroke-width="5">${aspas}<circle cx="1160" cy="216" r="32" stroke-width="3"/></g>
  <circle cx="1160" cy="216" r="7" fill="${C.hondo}"/>
</g>
<path d="M1212 388h92v38h-92z" fill="#C4CFC9" stroke="${C.hondo}" stroke-width="4"/>
<path d="M1212 388h92" stroke="${C.azul}" stroke-width="7"/>
<path d="M1235 390v36M1258 390v36M1281 390v36" stroke="${C.hondo}" stroke-width="2" opacity=".45"/>
<g fill="none" stroke="#2C7A34" stroke-width="3.500" stroke-linecap="round">${cultivo}</g>

<!-- Boca de registro -->
<path d="M848 437h44v290h-44z" fill="#12211A" stroke="#6F7F77" stroke-width="5"/>
<rect x="842" y="424" width="56" height="11" rx="3" fill="#2B3438"/>
<path d="M858 470h24M858 505h24M858 540h24M858 575h24M858 610h24M858 645h24" stroke="#6F7F77" stroke-width="4"/>

<!-- Redes -->
${red('saneamiento', `
  ${tramo('M330 437V640q0 34 34 37L560 692', 22, C.blanco, C.blancoLuz, '#5F7480')}
  ${tramo('M-600 640 1080 742', 44, C.blanco, C.blancoLuz, '#5F7480')}
  <circle cx="1080" cy="742" r="25" fill="${C.blancoLuz}" stroke="${C.blanco}" stroke-width="8"/>
  <circle cx="1080" cy="742" r="13" fill="#0A1A12"/>`)}
${red('agua', `
  ${tramo('M-600 548H1080', 24, C.azul, C.azulLuz)}
  ${tramo('M134 548V437', 13, C.azul, C.azulLuz)}
  ${tramo('M718 548V437', 13, C.azul, C.azulLuz)}
  <circle cx="1080" cy="548" r="15" fill="${C.azulLuz}" stroke="${C.azul}" stroke-width="6"/>
  <circle cx="1080" cy="548" r="7" fill="#0A1A12"/>`)}
${red('electricidad', tramo('M678 437V486q0 18 18 18H808q18 0 18-18V437', 12, C.naranja, '#FFD2A6', '#FFF7E8'))}
${red('telecomunicaciones', `${tritubo}
  ${tramo('M1010 432V466q0 10-10 10H968', 5.5, C.lima, '#EEFBB8')}`)}
${red('agro', `
  <path d="M1050 786q60-26 120-8t150-4 120 12q10 34-190 34t-200-34Z" fill="${C.azul}" opacity=".5" stroke="none"/>
  ${tramoPe('M1160 800V437', 15)}
  ${tramoPe('M1172 478H1218q20 0 20-20V437', 11)}
  ${tramoPe('M1282 437V472q0 20 20 20H1545', 13)}
  ${riego}`)}
${red('edificacion', `
  ${tramo('M552 106V437', 15, C.gris, C.grisLuz)}
  ${[150, 234, 318, 402].map((y) => tramo(`M584 ${y - 8} 556 ${y}`, 9, C.gris, C.grisLuz)).join('')}
  ${tramo('M552 437V688', 18, C.gris, C.grisLuz)}
  ${tramo('M718 437V110', 9, C.azul, C.azulLuz)}
  ${[148, 232, 316, 400].map((y) => tramo(`M718 ${y}H736`, 7, C.azul, C.azulLuz)).join('')}`)}
${red('hogar', `
  ${tramo('M134 437V352H238', 8, C.ppr, C.pprLuz)}
  ${tramo('M207 352V366', 6, C.ppr, C.pprLuz)}
  ${tramo('M238 352H326V284H346V298', 8, C.ppr, C.pprLuz)}
  <path d="M332 301h28" stroke="${C.hondo}" stroke-width="6"/>
  <g class="riego" stroke="${C.azul}" stroke-width="2.500"><path d="M337 310v78M346 310v78M355 310v78" stroke-dasharray="7 9"/></g>`)}
</svg>`;

const limpio = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><');
await writeFile('src/subsuelo.svg', limpio);
console.log('subsuelo.svg', Math.round(limpio.length / 1024), 'KB');
