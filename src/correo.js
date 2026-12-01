const DESTINO = 'info@ecoflash.com.uy';

/** Arma el enlace que abre el programa de correo con la consulta lista. */
export function armarCorreo({ producto, diametro, pulgadas, nombre, correo, mensaje }) {
  const medida = pulgadas || (diametro ? `${diametro} mm` : '');
  const asunto = ['Consulta', producto, medida].filter(Boolean).join(' - ');
  const detalle = [
    producto && `Producto: ${producto}`,
    medida && `Diámetro: ${medida}`,
    `Nombre: ${nombre}`,
    `Correo: ${correo}`,
  ].filter(Boolean);
  // El estándar mailto pide CRLF; el campo de texto entrega solo LF.
  const cuerpo = [mensaje.replace(/\r?\n/g, '\r\n'), '', ...detalle].join('\r\n');
  return `mailto:${DESTINO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
