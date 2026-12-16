# Concepto de diseño

**Idea:** mirar el mundo a través de un tubo. La portada es una pila de tubos 3D vista de frente, inspirada en la foto real de los tubos azules. El tubo central usa los dos verdes de la "O" del logo y enmarca el título. Al bajar, la cámara entra en ese tubo y sale a la página.

## Principios

1. **Un solo momento espectacular:** la entrada al tubo. Lo demás acompaña.
2. **Las formas salen del producto y del logo:** círculos, cápsulas y el corte diagonal. No hay tarjetas genéricas.
3. **La letra también mide:** los números se ensanchan cuando aumenta el diámetro.
4. **El movimiento responde a la persona:** elegir un diámetro, unir dos tubos o seguir una red.
5. **Solo datos con fuente:** los datos salen de la web de Ecoflash, su certificado o UNIT.
6. **Accesible y resistente a fallas:** se puede usar con teclado. Un botón que cambia de texto, como "Unir los tubos" y "Separar los tubos", no se anuncia además como presionado.

## Colores

| Nombre | Valor | Uso |
|---|---|---|
| Verde Ecoflash | `#008F36` | Marca y gráficos grandes |
| Verde acción | `#007A30` | Botones y enlaces, con mejor contraste |
| Lima Ecoflash | `#96BD0D` | Detalles y estados activos |
| Verde profundo | `#06341E` | Textos y fondos oscuros |
| Azul | `#1C5CC8` | Foco del teclado y agua del esquema del aro |
| Niebla | `#E6F0EA` | Fondo de la sección de productos |
| Noche | `#04140C` | Pie y fondo de la portada |
| Claro | `#CFE3D7` | Textos secundarios sobre verde oscuro |

### Colores de los tubos

Salen de fotos de referencia. Son una guía visual: dependen de la luz de cada foto y no son colores técnicos.

| Tubo | Foto, tono medio | Dónde se usa |
|---|---|---|
| PVC blanco cálido | `#BDB9B0` | Producto PVC y portada |
| PVC de saneamiento, blanco grisáceo | `#BABEBF` | Saneamiento y esquema del aro. En la portada se usa el blanco cálido |
| PVC UNIT 206, gris azulado | `#A8B6C7` a `#BFCFE6` | Portada y desagües del edificio |
| PVC a presión UNIT 215, azul | `#1169AF` | Portada, suministro de agua y agua del edificio |
| PPR, verde con una línea blanca | `#468449` | Producto PPR, portada (sin la línea) e instalaciones internas |
| PPL, marrón rojizo con interior claro | `#A4554A` | Producto PPL, con rosca en la punta, y portada |
| PE, negro con franjas azules | `#161E24` a `#2C2D2E`, franjas `#3481BB` | Producto polietileno, portada (sin las franjas) y agro |

En el 3D, la luz cambia los colores. Por eso los de `COLORES` (`src/escenas/comun.js`) pueden ser distintos a los de la tabla. En el corte del suelo, algunos son más claros para que se vean sobre la tierra.

Las variables están al comienzo de `src/estilos.css`. Si un color o un radio se repite, tiene que ser una variable: lo controla el test V1.

## Componentes y reglas

- **Acción principal:** "Pedir cotización", tanto en el menú como en la portada.
- **Botones:** cápsula (`--pildora`). Al pasar el cursor, el lima avanza en diagonal.
- **Enlaces de texto:** subrayados. Al pasar el cursor, el subrayado desaparece.
- **Menú:** la sección actual lleva un subrayado lima. En celulares tiene desplazamiento propio y bloquea el de la página.
- **Foco del teclado:** contorno de al menos 3 px.
- **Errores:** texto, ícono y borde grueso, sin depender del color. Aparecen al salir del campo o al enviar.
- **Confirmación:** texto destacado sobre fondo Niebla.
- **Tamaños mínimos:** texto de 16 px y zonas táctiles de 44×44 px.
- **Formulario:** una o dos columnas, nunca tres.
- **Pantallas de hasta 480 px de alto:** portada compacta.

## Tipografía

**Archivo Variable**, de la fundición argentina Omnibus-Type. Uso una sola familia, pero cambio el ancho de la letra: amplia en los títulos, normal en los textos y variable en los diámetros.

## Recorrido

```
Portada: entrada al tubo
Empresa: quiénes son
Productos: texto con tubo 3D fijo al lado
Aplicaciones: corte del suelo interactivo
Desarrollos: aro integrado y tritubo
Calidad: principios y certificación
Forma de trabajo: flexibilidad, soluciones técnicas y atención
Planta: la foto aérea se abre desde un círculo
Clientes
Contacto
```

Los textos van alineados a la izquierda. Solo la portada va centrada, porque el título está dentro del tubo.

## Movimiento

Vive en `src/efectos.js`. Solo anima `transform`, `opacity` y `clip-path`, y cada efecto se detiene cuando sale de la pantalla.

- **Desplazamiento con inercia** (Lenis), solo con mouse. Los enlaces internos viajan con la misma curva y después llevan el foco al destino.
- **Títulos palabra por palabra:** cada palabra sube desde una ranura, como el agua que sale de un tubo. El resto entra escalonado.
- **Fotos:** las cápsulas se abren desde abajo, se inclinan hacia el cursor y tienen paralaje. La foto de calidad se descubre de izquierda a derecha.
- **Portada:** los tubos cercanos al cursor avanzan, giran la boca hacia él y rebotan como un resorte. Un clic manda una onda que recorre la pila. Los que tocan el aro central se mueven poco para no taparlo. Se usa el cursor del sistema.
- **Botones magnéticos:** siguen un poco al cursor. Los enlaces con forma de botón llevan una flecha que avanza.
- **Cifras:** cuentan al aparecer y, como en el visor, la letra se ensancha a medida que crece el número.
- **Cinta de usos:** se acelera con la velocidad del desplazamiento y cambia de sentido al subir. Los separadores son la "O" del logo.
- **Progreso:** un aro que se llena con el recorrido. Sirve para volver arriba.
- **Pie:** el lema se llena de lima a medida que aparece.

## Qué evité

Fondo crema con letra serif, negro con verde flúor, tarjetas redondeadas iguales, etiquetas en mayúscula arriba de cada título, numeración decorativa, carruseles automáticos y pantallas de carga.
