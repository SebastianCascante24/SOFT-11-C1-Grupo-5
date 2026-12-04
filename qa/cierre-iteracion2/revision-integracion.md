# Integración de la segunda iteración en rama de revisión

**Fecha:** 4 de diciembre de 2026.

## Alcance

La rama `review/integracion-iteracion2` integra `origin/funcionalidades-iteracion2` en `b1fee67` sobre el cierre `1b71320`, que conserva el respaldo `9b39f08`. Al actualizar las referencias, el árbol de `origin/main` en `88dfb02` coincidía con el árbol publicado de Sebastián. El directorio de trabajo de la demo y sus ramas de origen quedaron intactos.

La prueba de solo lectura en Atlas confirmó un ping correcto con TLS, la base efectiva `desarrollo_curricular` y sus nueve colecciones: `usuarios`, `escuelas`, `carreras`, `cursos`, `areas-sfia`, `tematicas`, `metodologias`, `casas-certificadoras` y `niveles-complejidad`. La consulta se limitó a nombres y no arrancó la aplicación, el seed ni la inicialización de índices.

## Resolución de conflictos

| Archivos | Versión conservada y comprobación |
| --- | --- |
| `app.js`, `db.js`, `almacen.js`, `seed.js` | Conexión y modelos de Sebastián, consultas en el almacén, orden de rutas, inicialización explícita y seed idempotente. |
| `auth.controller.js`, `middleware/autenticacion.js` | Sesión y cookie del servidor, verificación de hash, mensaje uniforme y revocación comprobada. |
| `usuario.model.js`, `escuela.model.js`, `carrera.model.js`, `curso.model.js` | Esquemas de Sebastián más los campos incorporados en la implementación local para versión de sesión, director, historial y compatibilidad de Cursos con el seed. |
| `js/nucleo/autenticacion.js`, `modulos/autenticacion/login.html` | Sesión asíncrona, avatar, controles por rol y selector de idioma. |

Los 12 cruces se resolvieron con la versión reconciliada del cierre. Git combinó automáticamente el resto. La comparación del índice con `1b71320` confirmó que los archivos de API, frontend y CSV son idénticos a los ya aprobados. Esta integración añade la ascendencia remota y las evidencias de revisión.

## Resultados

- [Chrome](evidencias/revision-integracion-chrome.txt) y [Edge](evidencias/revision-integracion-edge.txt). 17 grupos aprobados por navegador, cero fallidos. Incluyen autenticación, permisos, privacidad de perfil, último administrador, Escuelas, Carreras, relaciones de Cursos, Catálogos, idioma y adaptación visual.
- [Seed local](evidencias/revision-integracion-seed.txt). Cinco grupos aprobados. La primera ejecución insertó 14 documentos y la segunda cero. Se comprobó la conservación de registros, las referencias y el rechazo de colisiones.
- 50 archivos JavaScript validaron la sintaxis. Los diffs no presentaron errores de espacios y no quedaron entradas sin resolver.
- Las pruebas de escritura se ejecutaron solo con MongoDB local aislado. La lectura de Atlas no acredita permisos de escritura.

## Pendientes

Revisar con Sebastián y Santiago la autorización específica de Cursos y Catálogos, el alcance por carrera y la integración persistida de Revisión. Coordinar la traducción de los módulos restantes, el almacén de sesiones para producción y la protección del último administrador si se despliegan varios procesos escritores. Validar en un entorno autorizado la política de publicación y los permisos definitivos de Atlas antes de llevar los cambios a `main`.

