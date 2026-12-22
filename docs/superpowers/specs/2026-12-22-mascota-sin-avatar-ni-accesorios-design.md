# La mascota como única identidad, sin accesorios: diseño

**Estado:** BORRADOR (pendiente de aprobación del usuario).
**Fecha:** 2026-12-22.

## 1. Intención

Hoy cada niño tiene dos identidades sin relación: un **avatar** (10 emojis, lo elige un adulto, se ve en «¿Quién juega?» y en la zona de padres) y una **mascota** (21 animales que reaccionan, la elige el niño). Las dos empiezan en zorro y se confunden. Además la tienda vende accesorios que no tienen propósito de aprendizaje y nunca se ven en la mascota.

Queda una sola identidad, la mascota, y se dejan de vender accesorios.

## 2. Objetivos y no objetivos

**Objetivos**

- La mascota sigue donde está hoy (los inicios, el juego, «Cambiar mascota») y además ocupa el sitio del avatar.
- Desaparecen el avatar y los cuatro accesorios (sombrero, gafas, bufanda, corona), también de los personajes de las tablas.
- Nadie pierde monedas: se devuelve lo pagado por accesorios.

**No objetivos**

- No se añade nada nuevo que comprar (H-55).
- No se dan accesorios como premio por dominar una tabla (H-56).
- No cambian los temas de mapa, las melodías, las ayudas del modo clásico, los tesoros ni el llenado de los personajes.

**Anti-objetivos**

- Que un niño vea la mascota de otro en su botón.
- Que la devolución se aplique dos veces.

## 3. Enfoques

|                 | Qué hace                                                        | Coste                                                      |
| --------------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| **A (elegido)** | La mascota es el avatar; accesorios fuera y monedas devueltas. | El catálogo de tablas baja de 760 a 490 monedas.          |
| B               | Igual, con los accesorios dibujados sobre la mascota.          | Ajustar 4 accesorios a 21 animales con varias expresiones. |
| C               | Mantener avatar y mascota.                                     | La confusión sigue.                                        |

Un consejo de cuatro revisores coincidió en quitar el avatar. Sobre los accesorios, tres apoyaron quitarlos y el defensor propuso observar antes. Ninguno halló evidencia de que ayuden a aprender ni de que dañen: es una decisión de simplicidad. El usuario eligió A.

## 4. Cómo queda

### 4.1 Mascota en lugar del avatar

- **«¿Quién juega?»**: cada botón muestra la mascota de **ese** perfil (imagen quieta, con cara tranquila) y el nombre.
- **Zona de padres, lista de jugadores**: igual.
- **Pantalla «Jugador»**: desaparece la fila «Avatar». La mascota la sigue eligiendo el niño desde su inicio.
- Las imágenes del selector no usan `data-mascot-view`, porque `applyMascot` las pintaría todas con la mascota activa.

### 4.2 Elegir mascota una vez

- La app no distingue quién eligió el zorro y quién nunca eligió. Por eso cada perfil, nuevo o existente, ve **una vez** «Elige tu mascota» al entrar, con su mascota actual marcada.
- Tocar cualquiera, también la marcada, la deja elegida y lleva al inicio.
- Se guarda como `settings.mascotChosen` (por defecto `false`). Elegir desde «Cambiar mascota» también lo marca.
- *Decisión de Claude:* salir con «Atrás» cuenta como quedarse con la actual y no se vuelve a preguntar.

### 4.3 Devolución de monedas

- Al cargar un perfil (o importar una copia), por cada accesorio comprado se suma su precio a las monedas: sombrero 40, gafas 50, bufanda 60, corona 120. Máximo 270.
- El identificador del accesorio se borra en el mismo paso, así que no se repite. Importar una copia antigua reemplaza todo y devuelve sobre esa copia, no sobre lo actual.
- El niño ve una vez: «Los accesorios ya no están. Te devolvimos {n} monedas» (es y en). La cantidad queda pendiente en el progreso hasta que se muestra.
- *Decisión de Claude:* el aviso sale al llegar al inicio, después de elegir mascota, con el aviso emergente que ya usa la app.
- Sin accesorios comprados no cambia nada ni hay aviso.

### 4.4 Lo que se borra

- Avatar: la lista de emojis, el campo `avatar` del perfil, su selector y sus estilos. Las copias antiguas se siguen importando y el campo se ignora.
- Accesorios: los artículos `acc-*`, `equipped.accessory`, su dibujo en `characters.js` y en la tienda.
- El título de la tienda «Para tus personajes y tu mapa» pasa a hablar solo de mapa y música (es y en).
- De paso, `CLAUDE.md` deja de mencionar `SHOP_BUDDIES` y `buyOrEquipBuddy`, que ya no existen.

## 5. Pruebas

- Devolución: con uno y con varios accesorios, una sola vez al recargar, con una copia antigua importada y sin accesorios.
- «¿Quién juega?» con dos perfiles de mascotas distintas, cada uno con la suya.
- Elegir mascota: aparece una vez, tocar la marcada basta, no vuelve a salir.
- `npm test`, `npm run validate`, `npm run test:browser`, subir `CACHE_VERSION`.

## 6. Queda a quien construya

- Tamaño y encuadre de la mascota en los botones.
- Dónde guardar la cantidad pendiente del aviso.

## 7. Riesgos aceptados

- Dos niños pueden elegir la misma mascota; los distingue el nombre.
- En modo tablas las monedas se quedan antes sin uso (H-55).
