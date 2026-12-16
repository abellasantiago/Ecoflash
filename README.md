# Sitio web de Ecoflash (propuesta)

Sitio creado desde cero con HTML, CSS y JavaScript. El 3D usa three.js. No usa WordPress ni plantillas.

## Cómo verlo

Hace falta tener Node.js. La primera vez, instalá las dependencias:

```powershell
npm install
```

Para abrir el sitio:

```powershell
npm run dev -- --open
```

Para crear la versión que se sube al hosting, que queda en la carpeta `dist`:

```powershell
npm run build
```

Para ver esa versión antes de subirla:

```powershell
npm run preview -- --open
```

No abras `index.html` ni `dist/index.html` con doble clic: el sitio necesita un servidor.

## Dónde está cada cosa

| Archivo o carpeta | Contenido |
|---|---|
| `index.html` | Textos y estructura |
| `src/estilos.css` | Diseño |
| `src/datos.js` | Materiales, diámetros y usos |
| `src/main.js` | Interacciones |
| `src/efectos.js` | Movimiento: desplazamiento con inercia, apariciones, botones magnéticos, paralaje, cifras, cinta y progreso |
| `src/correo.js` | Armado del correo de consulta |
| `src/validacion.js` | Mensajes de error del formulario |
| `src/tritubo.js` | Dibujo del tritubo |
| `tests/` | Pruebas de diseño, uso y responsive |
| `src/subsuelo.svg` | Corte del suelo. Lo genera `scripts/subsuelo.mjs`; no lo edites a mano |
| `src/escenas/portada.js` | Portada 3D |
| `src/escenas/producto.js` | Tubos 3D de la sección de productos |
| `src/escenas/comun.js` | Lo que comparten las dos escenas: tubos, luz, tamaño y calidad |
| `src/escenas/empaque.json` | Posición de los tubos. Lo genera `scripts/empaque.mjs`; no lo edites a mano |
| `scripts/` | Generan las imágenes, la ilustración y la pila de tubos |
| `originales/` | Imágenes originales, que no se publican |
| `docs/` | Guía de diseño e [informe de auditoría](docs/auditoria/informe.md) |

**Si cambia el rango de medidas de un material**, actualizalo en `src/datos.js` y en `index.html`. Los textos están en el HTML para que se vean aunque no cargue el JavaScript.

Si cambiás algo en `originales/` o `scripts/`, volvé a generar lo que corresponda con `npm run imagenes`, `npm run subsuelo` o `npm run empaque`.

## Pruebas

La primera vez, instalá los navegadores de prueba:

```powershell
npx playwright install
```

Para compilar y probar en Chromium, Firefox y WebKit:

```powershell
npm test
```

Para sacar capturas, dejá abierto `npm run preview` y ejecutá esto en otra terminal. Se guardan en `docs/auditoria/actual`:

```powershell
npm run capturas -- actual
```

Vite permite una sola vista previa del proyecto a la vez.

## Cómo se comporta si algo falla

| Situación | Qué pasa |
|---|---|
| No hay 3D o falla la placa de video | La portada muestra una foto, y el visor, un anillo del color del material. Si la placa se recupera, vuelve el 3D |
| El equipo no llega a un movimiento fluido | Baja la resolución del 3D. Si eso no ayuda, la restaura |
| La persona pidió menos movimiento | No hay entrada al tubo, inercia ni animaciones |
| Pantalla táctil | Desplazamiento nativo, sin botón de progreso |
| Los efectos no cargan | A los 4 segundos se muestra todo el contenido igual |
| JavaScript está desactivado | Se ven los textos y se ocultan los controles que no funcionarían. El formulario usa el programa de correo |

El mensaje del formulario admite hasta 1.000 caracteres, porque algunos programas de correo no abren enlaces muy largos. Ese límite se puede revisar cuando se conecte un servicio de envío.

## Publicar en GitHub Pages

Con el repositorio público, cada push a `main` compila y publica el sitio con `.github/workflows/publicar.yml`. Si el repositorio es privado, no publica nada.

La primera vez, en GitHub:

1. En **Settings → Pages → Build and deployment → Source**, elegí **GitHub Actions**.
2. En **Actions → Publicar en GitHub Pages**, tocá **Run workflow**.

## Antes de publicar el sitio oficial

- [ ] Conectar el formulario a un servicio de envío. Por ahora abre el programa de correo del visitante. Al hacerlo, cambiá también el `action` del formulario en `index.html`.
- [ ] Probar el sitio en un iPhone con Safari y en un Android. Los motores de escritorio, el modo de menos movimiento y el sitio sin JavaScript ya tienen pruebas automáticas.
- [ ] Decidir si los errores del formulario usan rojo.
- [ ] Quitar la etiqueta `noindex` de `index.html` para que el sitio aparezca en buscadores.
