# Auditoría de diseño, UX y responsive

Fecha: 30 de noviembre de 2026. El sitio tiene una sola página. Se revisaron 22 posiciones del recorrido en 12 tamaños.

## Evidencia

- **Tests:** [`tests/auditoria.spec.js`](../../tests/auditoria.spec.js). Antes de corregir, en Chromium fallaron 21 de 25. De esas fallas, 20 eran problemas reales y 1 (R7) era un error del test.
- **Resultado final:** los 28 tests pasan en Chromium. En Firefox y WebKit pasan 26, y 2 se saltean a propósito: F3 podría abrir el programa de correo y V3 mide algo que solo informa Chromium. E1 y E2 se agregaron al final y se corrieron aparte.
- **Capturas:** carpetas [`antes`](antes) y [`despues`](despues). Las de Firefox y WebKit son solo de "después", a 375 y 1440 px.
- **Estados:** [menú, entrada al tubo, errores y confirmación](estados-antes-arriba-despues-abajo.jpg). La fila de arriba es "antes" y la de abajo, "después".

Tamaños: 320×568, 375×812, 414×896, 768×1024, 568×320, 812×375, 896×414, 1024×768, 1024×700, 1280×720, 1440×900 y 1920×1080.

## Corregidos

| Código | Tipo | Problema demostrado | Corrección |
|---|---|---|---|
| R1 | Responsive | A 320 px, la página sobraba 13 px y se cortaba un título. Después del primer arreglo, todavía invadía 13 px del margen | Título más chico solo en pantallas muy angostas |
| R2 | Responsive | A 568×320, el botón de la portada quedaba fuera de la pantalla | Portada compacta en pantallas bajas |
| R3 | Responsive | Había textos de 13 a 15 px | Mínimo de 16 px |
| R4 | Responsive | El logo y tres enlaces medían entre 27 y 33 px de alto | Zonas táctiles de al menos 44 px |
| R5 | Responsive | A 320 px, las medidas ocupaban dos renglones | Un solo renglón |
| R8 | Responsive | A 568×320, el título tocaba el logo al entrar en el tubo. Apareció al revisar las capturas de "después" | El tamaño también depende del alto |
| N1 | UX | En horizontal, el menú llegaba a 430 px en una pantalla de 320 | El menú tiene desplazamiento propio |
| N2 | UX | La página se podía desplazar detrás del menú abierto | Se bloquea mientras está abierto |
| N3 | UX | El menú quedaba abierto cuando el foco salía de él | Se cierra |
| N4 | UX | No se indicaba la sección actual | Se marca con `aria-current` y un subrayado |
| N5 | UX | A 375 px, nada mostraba que había más usos | Borde difuminado |
| A1 | UX | Dos acciones competían en la portada | Una sola: "Pedir cotización" |
| A2 | UX | Al consultar por un producto, los datos cargados quedaban fuera de la vista | Lleva directo al formulario |
| A3 | UX | En celulares y tablets no se aclaraba que las imágenes eran ilustrativas | La aclaración se ve en todos los tamaños |
| F1 | UX | Los errores eran los del navegador. En la captura se ve uno en inglés y cortado | Mensajes propios junto a cada campo |
| F2 | UX | No había avisos propios al salir de un campo | Aparecen al salir y se borran al corregir el dato |
| F3 | Visual | La confirmación casi no se notaba | Ahora resalta |
| F4 | Responsive | A 1024 px, los campos estaban desalineados por 24 px y el producto se leía cortado. **El primer arreglo creó tres columnas** a 812, 896 y 1920 px | Una o dos columnas, según el espacio |
| F5 | Visual | La flecha del selector quedaba pegada al borde | Flecha propia, con espacio |
| V1 | Consistencia | Dos colores y un radio se repetían sin variables | `--noche`, `--claro` y `--pildora` |
| V4 | Consistencia | Algunos enlaces no cambiaban al pasar el cursor | El subrayado desaparece |
| V5 | Visual | En horizontal, el número tapaba el tubo y se veía el final. Se demostró con capturas (568×320 y 812×375) | Número a la derecha y tubo hasta el borde |

## Descartados

| Código | Sospecha | Resultado |
|---|---|---|
| R6 | Renglones demasiado largos | No superan los 85 caracteres |
| R7 | Uso de `100vh` y zoom en iOS | No se usa `100vh` y los campos miden al menos 16 px. El test inicial confundía un `8vh` inofensivo |
| F6 | Etiquetas o teclado incorrectos | Correctos. No hay campo de teléfono |
| V2 | Imágenes deformadas o sin espacio reservado | Correctas |
| V3 | Saltos al cargar | Menos de 0,1. Se midió sin 3D |
| - | Tablas, carruseles y modales | No hay |
| - | Estados desactivado, cargando y vacío | No hay componentes que los usen |

También se comprobaron el modo de menos movimiento (E1) y el sitio con JavaScript desactivado (E2).

## Pendientes

1. **Color de los errores:** usan texto, ícono y un borde más grueso. Agregar rojo cambiaría la paleta y necesita aprobación.
2. **Envío real:** si la persona no tiene un programa de correo, la consulta no se envía sola. Hay que conectar un servicio de envío.
3. **Dispositivos reales:** WebKit en Windows no reemplaza a Safari en un iPhone. Falta probar sus barras, teclado y zoom, y también un Android.
4. **Fluidez en celulares reales:** no se midió.

## Calificación

| Área | Antes | Después | Brecha |
|---|:-:|:-:|---|
| Jerarquía visual | 8 | 10 | A1 |
| Consistencia | 8 | 10 | V1 y V4 |
| Navegación | 6 | 10 | N1 a N5 |
| Formularios | 5 | 9 | Falta un servicio de envío; no se puede resolver sin Ecoflash |
| Responsive en celular | 6 | 9 | Falta probar en celulares reales |
| Responsive en tablet y escritorio | 8 | 10 | F4 |
| Pulido general | 8 | 9 | Falta definir el color de los errores |

Hicieron falta dos vueltas. En la segunda se corrigieron R8 y lo que faltaba de R1 y F4.
