# Tesoros y tienda de tablas (H-17): diseño

**Estado:** APROBADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-17 en `docs/BACKLOG.md`.

## 1. Intención

H-17 reúne cuatro detalles de los tesoros y de la tienda. Tres son defectos objetivos y uno depende de una decisión de producto, que el usuario tomó (opción A): **la tienda del modo tablas no vende compañeros**.

Razón: en el modo tablas ya hay un loro que acompaña y un personaje por tabla que se llena. Los compañeros compiten con los cosméticos por las mismas monedas, y en móvil la tienda es larga. Sin compañeros la tienda se acorta y las monedas van a cosméticos y melodías.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- El contador de tesoros del cofre y el de «Mis tesoros» siempre coinciden, aunque la colección tenga ids que ya no existen.
- El total de tesoros sale de `TREASURES.length`, no está escrito en el texto.
- Las tarjetas de compañeros usan la fuente de la aplicación.
- En un perfil de modo tablas, la tienda no muestra la sección de compañeros.

**No objetivos**

- No se tocan los compañeros del modo clásico ni su tienda.
- No se quitan ni se devuelven compañeros ya comprados o equipados: el compañero equipado sigue como figura del mapa.
- No se borran ids huérfanos de la colección.
- No se rediseña la tienda ni se añaden pestañas.

**Anti-objetivos**

- Que una niña pierda el compañero que ya tenía equipado.
- Que el modo clásico cambie.

## 3. Enfoques para la tienda de tablas

|                 | Qué hace                               | Coste                                                 |
| --------------- | -------------------------------------- | ----------------------------------------------------- |
| **A (elegido)** | Sin compañeros en la tienda de tablas. | Una niña de tablas no puede cambiar de compañero.     |
| B               | Compañeros en una pestaña aparte.      | Más interfaz y más pantallas para una niña de 8 años. |
| C               | Dejar la tienda como está.             | Sigue larga y con monedas repartidas.                 |

## 4. Diseño

### 4.1 Conteo de tesoros (`app.js`)

Una función pura `countTreasures(collection)` devuelve cuántos ids distintos de la colección existen en `TREASURES`. `revealTreasure` la usa en lugar de `collection.length`, y `renderTreasures` también (hoy ya cuenta solo los válidos, pero con otra lógica). Se exporta para probarla en Node. La colección no se modifica.

### 4.2 Total de tesoros (`app.js`)

`treasure_count` pasa a `"{n} of {total} treasures"` en inglés y `"{n} de {total} tesoros"` en español. Los dos sitios que lo usan pasan `total: TREASURES.length`.

### 4.3 Fuente de las tarjetas (`styles.css`)

`.buddy-card` añade `font: inherit`.

### 4.4 Tienda del modo tablas (`app.js`)

`renderShop` oculta el encabezado `.shop-h-buddy` y el contenedor `els.shopBuddies` cuando `state.settings.mainMode === "tables"`, igual que ya hace con los potenciadores. El compañero equipado no cambia, y `applyBuddy` sigue poniéndolo en el mapa.

### 4.5 Datos y compatibilidad

Sin campos nuevos ni cambios de formato.

## 5. Decisiones que tomé yo (a revisar)

1. Los ids huérfanos se ignoran al contar, pero no se borran.
2. Una niña de modo tablas que ya tenía un compañero lo conserva, y no puede cambiarlo mientras su perfil esté en modo tablas. Si hace falta, se puede cambiar el modo del perfil en la zona de padres.
3. El total sale de `TREASURES.length` también en el texto en inglés.

## 6. Pruebas

- Unitarias: `countTreasures` con una colección con ids válidos, duplicados y desconocidos; con `undefined`; y con una colección vacía.
- Navegador: un perfil clásico con `collection: ["ghost-id"]` y un tesoro válido muestra «1 of 50» al abrir el cofre (el conteo no incluye al huérfano); «Mis tesoros» muestra lo mismo. La tienda de un perfil de tablas no tiene `.buddy-card` ni el encabezado de compañeros, y sí cosméticos. La tienda de un perfil clásico sigue teniendo compañeros, y su fuente coincide con la del cuerpo de la página.
- `npm test`, `npm run validate` y `npm run test:browser` en verde.

## 7. Documentos y detalles

- `service-worker.js`: subir `CACHE_VERSION` (v9).
- `BACKLOG.md`: H-17 a `hecho`. `PLANNING_LOG.md`: D14.19 (la tienda de tablas no vende compañeros).
