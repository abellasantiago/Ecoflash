/** Devuelve el SVG de tres conductos paralelos unidos, con la boca hacia la izquierda. */
export function dibujarTritubo() {
  const X = 330;
  const LEJOS = 960;
  const centros = [92, 200, 308];
  const [RX, RY] = [24, 47];
  const [HX, HY] = [17, 36];
  const colores = ['#1c5cc8', '#e9822b', '#008f36', '#ffffff'];

  const uniones = centros
    .slice(1)
    .map((cy, i) => {
      const medio = (cy + centros[i]) / 2;
      return `<rect x="${X}" y="${medio - 13}" width="${LEJOS - X}" height="26" fill="#1a2328"/><path d="M${X} ${medio - 7}H${LEJOS}" stroke="#53626b" stroke-width="3"/>`;
    })
    .join('');

  const conductos = centros
    .map((cy, i) => {
      const cables = colores
        .map((color, n) => {
          const dy = (n - 1.5) * 11;
          const origen = 200 + (i - 1) * 46 + dy * 0.9;
          const d = `M-30 ${origen}C90 ${origen} 150 ${cy + dy} ${X + 30} ${cy + dy}`;
          return `<path d="${d}" stroke="#0b2e1d" stroke-width="9" pathLength="1"/><path d="${d}" stroke="${color}" stroke-width="6.5" pathLength="1"/>`;
        })
        .join('');
      return `
        <path d="M${X} ${cy - RY}H${LEJOS}V${cy + RY}H${X}A${RX} ${RY} 0 0 1 ${X} ${cy - RY}Z" fill="url(#negro)"/>
        <path d="M${X + 4} ${cy - 8}H${LEJOS}" stroke="#96bd0d" stroke-width="5"/>
        <ellipse cx="${X}" cy="${cy}" rx="${RX}" ry="${RY}" fill="#5b6a73"/>
        <ellipse cx="${X}" cy="${cy}" rx="${RX - 1.5}" ry="${RY - 1.5}" fill="none" stroke="#8d9ca5" stroke-width="2"/>
        <ellipse cx="${X}" cy="${cy}" rx="${HX}" ry="${HY}" fill="url(#hueco)"/>
        <clipPath id="boca${i}"><path d="M-40-20H${X}V${cy - HY}A${HX} ${HY} 0 0 1 ${X} ${cy + HY}V420H-40Z"/></clipPath>
        <g clip-path="url(#boca${i})"><g class="fibra" style="--i:${i}">${cables}</g></g>`;
    })
    .join('');
  return uniones + conductos;
}
