# Conservar los datos de los niños

**Estado:** BORRADOR (2026-12-24). Pendiente de tu aprobación.

## Intención

Que Belén y Simón no pierdan su progreso si la tablet borra los datos del navegador. Hoy solo protege «Guardar copia», si un adulto se acuerda, y nada dice cuándo se hizo la última.

## Metas y no metas

- Meta: pedir al navegador que no borre los datos por falta de espacio.
- Meta: que un adulto vea en la zona de padres cuándo guardó la última copia y si el navegador protege los datos (así se sabe qué hace la Fire).
- No meta: copias automáticas, servidor o sincronización.
- No meta: avisos, ventanas o recordatorios que vean los niños.
- No sería aceptable: que el juego deje de arrancar en un navegador sin `navigator.storage`.

## Enfoques

| Enfoque                                                  | A cambio                                                       | Decisión    |
| -------------------------------------------------------- | -------------------------------------------------------------- | ----------- |
| A. Descargar la copia dañada (H-30)                      | La copia casi nunca se puede restaurar y el caso no se ha dado | Descartado  |
| B. Almacenamiento persistente y fecha de la última copia | No es una garantía ni impide un borrado manual                 | **Elegido** |
| C. No hacer nada                                         | El riesgo queda igual                                          | Descartado  |

## Diseño

- **Cuándo se pide:** al entrar en la zona de padres, no al arrancar; si el navegador pregunta, contesta un adulto. Si `navigator.storage.persisted()` ya es cierto, no se vuelve a pedir.
- **Fecha de la copia:** al pulsar «Guardar copia» se guarda el día en la clave `ms_backup_date`, fuera del almacén de perfiles. Cargar una copia no la cambia. El navegador no confirma que la descarga terminara: se anota al pulsar.
- **Qué se ve**, bajo los botones de «Copia de seguridad»:

  ```
  [ Guardar copia ]  [ Cargar copia ]
  Última copia en este aparato: 24 dic 2026
  El navegador protege los datos: sí
  ```

  Sin copia: «Aún no has guardado ninguna copia». Sin protección: «… protege los datos: no. Guarda una copia de vez en cuando.» Si el navegador no tiene `navigator.storage`, la segunda línea no sale.

- **Textos:** claves nuevas en `es` y `en`. La fecha se escribe en el idioma de la app.
- **Archivos:** `app.js`, `i18n.js`, `index.html`, `tests/browser.test.js` y `CACHE_VERSION`.

## Pruebas

Navegador: sin copia, el aviso de que no hay ninguna; tras «Guardar copia», la fecha de hoy y sigue al recargar; `persist` simulado concedido, negado e inexistente.

## Queda a criterio de quien implemente

Estilo de las dos líneas (tokens de `theme.css`, como `.muted`) y nombres de las claves de texto.
