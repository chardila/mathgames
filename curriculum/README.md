# curriculum/

**BORRADOR.** Datos del currículo de matemáticas, independientes de la interfaz. Ver `docs/CURRICULUM_ARCHITECTURE.md`.

- `schema/`: forma de cada tipo de archivo (JSON Schema, solo documentación; el validador de ejecución es un módulo propio sin dependencias, pendiente).
- `domains/`: los seis dominios. Solo `number-sense` y `arithmetic` están activos.
- `skills/`: una habilidad por archivo, nombrada con su `id`.
- `exercises/`: plantillas de ejercicio ligadas a habilidades.

Todo lo que hay aquí está en `status: "draft"` hasta que alguien lo revise pedagógicamente. Las referencias a libros están parafraseadas; no se copia texto de ellos.
