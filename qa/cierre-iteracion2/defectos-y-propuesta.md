# Defectos y propuesta de actualización documental

## Registro de defectos

| ID | Severidad | Estado | Hallazgo y verificación | Dependencia |
| --- | --- | --- | --- | --- |
| DEF-01 | Alta | Corregido en demo | El borrado físico podía romper relaciones. Escuelas y Carreras aplican baja lógica. HTTP verifica el rechazo de DELETE y conserva referencias históricas. | Repetir en MongoDB con la API integrada |
| DEF-02 | Alta | Corregido en demo | Se admitían asociaciones a escuelas o directores inactivos. Validación de actividad, pertenencia y dependencias en el servidor y en los selectores ejercitados. | Revisar con Santiago reglas de Cursos y vigencia |
| DEF-03 | Alta | Corregido para nuevas asignaciones | El nombre de escuela podía identificar a más de un director. Ahora se usa ID para asignaciones nuevas y se conserva el nombre para consumidores y registros anteriores. | Acordar la migración de nombres históricos con el equipo |
| DEF-04 | Media | Corregido en demo | La edición administrativa no ofrecía identificación. Se incorporó y se comprobó el rechazo de duplicados. | Restringir el cambio al rol administrativo en servidor |
| DEF-05 | Media | Corregido en demo | La interfaz permitía abrir el formulario de registro como usuario local sin rol administrativo. Agregado control local coherente con edición. | Autorización de servidor con Sebastián |
| DEF-06 | Media | Corregido en vistas ejercitadas | Contraste de texto secundario mejorado de 4,15:1 a 4,93:1 sobre el fondo institucional. Se comprobó retorno de foco de modales curriculares. | Completar WCAG y lector de pantalla |
| DEF-07 | Media | Corregido en seed | La moneda `CRC` no existe como valor del formulario. Ahora se siembra `Colones`. Comprobado en MongoDB aislado. | Repetir edición en el portal conectado a MongoDB |
| DEF-08 | Alta | Corregido en la integración local | La API utiliza los modelos, `db.js` y `almacen.js`. El seed usa la misma capa y sus cinco usuarios pueden iniciar sesión. El fallo inicial de saneamiento de filtros del seed se corrigió y se repitió la prueba de idempotencia. | Evaluación final en el entorno autorizado |
| DEF-09 | Alta | Corregido para Usuarios, Escuelas y Carreras | Sesión real, permisos de servidor, restricciones de perfil, mensaje uniforme y revocación probados con MongoDB. | Matriz completa de Cursos y Catálogos y almacén de sesión para producción |
| DEF-10 | Alta | Abierto | Cursos escribe en la API y Revisión consulta Local Storage y otro estado. | Santiago para contratos de Cursos y Revisión |
| DEF-11 | Alta | Abierto | Cambiar el código del curso usa dos escrituras. Puede perder autor o metodología y dejar datos intermedios si una escritura falla. | Santiago y adaptador MongoDB |
| DEF-12 | Media | Abierto | Reportes, Gemini y notificaciones del sistema operativo no tienen un flujo completo comprobado en esta rama. | Responsables por confirmar en el equipo |
| DEF-13 | Alta | Corregido y verificado en MongoDB local | La cuenta del último administrador podía perder permisos al editar su propio rol. El servidor rechaza con 409 el cambio de rol y la inactivación del último administrador activo. La interfaz deshabilita ambos controles y explica la condición. El registro sigue editable en los demás campos. Se restauró el rol de la cuenta solicitada en la demo local. | La coordinación entre escrituras concurrentes se comprobó dentro de un proceso API. Un futuro despliegue con varios escritores requiere una garantía compartida. |
| DEF-14 | Media | Corregido | El enlace de registro se mostraba antes de comprobar los permisos y las acciones quedaban desiguales en escritorio. El enlace aparece tras confirmar la sesión administrativa y el permiso de listado. Editar, Ver perfil y Activar/Inactivar usan dimensiones uniformes y una sola fila en escritorio. | Regresión Chrome y verificación en el entorno de entrega |
| DEF-15 | Media | Corregido | En Escuelas las acciones quedaban desniveladas y el espaciado de los tres listados era distinto. Las acciones comparten altura, tipografía, separación y alineación. En móvil la tabla se puede enfocar y desplazar. | Chrome y Edge, escritorio y móvil |
| DEF-16 | Alta | Corregido | Escuelas y Carreras perdían la acción al desactivar. La interfaz conserva el botón, cambia su etiqueta y color, confirma ambas acciones y explica el bloqueo de una carrera con escuela inactiva. La API mantiene sus restricciones. | QA-11 y QA-12. MongoDB conserva códigos, directores y referencias al recargar. |
| DEF-17 | Media | Corregido en el alcance de esta entrega | El selector English no cambiaba la interfaz. Se tradujeron los textos comunes, Inicio, Login, Usuarios, Perfil, Escuelas y Carreras y se conserva la preferencia. | QA-13. Coordinar el contenido de Cursos, Revisión y Catálogos con sus responsables. |

### Coordinación de idiomas y reactivación

El ERS, Diseño v2 y Excel especifican la **baja lógica** y la exclusión de registros inactivos de nuevas asociaciones. La reactivación no tiene un caso oficial propio. Se incorpora como operación complementaria por el contrato de actualización de estado ya existente. Usa los mismos permisos y conserva los identificadores y relaciones. Registrar QA-11 y QA-12 como casos complementarios de D-HU-13 y D-HU-17.

Los documentos oficiales revisados no establecen un requisito bilingüe. QA-13 verifica la corrección del selector como criterio adicional. Cursos, Revisión y Catálogos reciben el encabezado y el menú traducidos. Para traducir sus páginas, Santiago y Sebastián deben incorporar sus textos estáticos y llamar a `I18n.t` con parámetros para mensajes dinámicos, sin traducir datos de cursos, estados de persistencia ni códigos de catálogos. Los mensajes compartidos de API y modales ya admiten traducción. Cambiar idioma recarga la vista y conserva la preferencia para futuras páginas.

## Cambios de Cursos sujetos a revisión de Santiago

- En `src/controllers/cursos.controller.js`, validar altas y reasignaciones contra escuela y carrera activas y compatibles. Mantener la relación anterior en ediciones históricas y coordinar esta regla con la futura autorización territorial.
- En `public/modulos/cursos/cursos.js`, reponer opciones históricas solo al abrir el curso que ya las tiene y retirarlas al cambiar la selección. Verificar la edición de cursos sembrados cuando la API use MongoDB.
- Las escrituras de Usuarios, Escuelas, Carreras y Cursos comparten una cola en el proceso actual para coordinar bajas con nuevas asociaciones. Definir con el equipo cómo mantener esas garantías en MongoDB. Confirmar la representación de curso activo o archivado antes de cerrar el criterio que bloquea una baja curricular.
- Acordar el contrato de `methodology`, `creadoPor`, ID, tipos de fechas y cambio de código. Cerrar el flujo de revisión con un estado persistido común. La regresión actual ejercita borradores, detalle, edición y relaciones, con alcance distinto al de un envío completo.

## Propuesta para Diseño v2

| Sección | Cambio propuesto | Evidencia o condición para aprobarlo |
| --- | --- | --- |
| §§3–4 · Arquitectura y base de datos | Anotar la diferencia entre el modo JSON y el destino MongoDB. Registrar la convención final de IDs, fechas, claves de catálogos y estado de cursos. Añadir la estrategia de datos ficticios. | Aprobación del equipo sobre mapeo y verificación del adaptador con la API. |
| §4 · Escuelas y Carreras | Definir `directorId`, el nombre de respaldo y el tratamiento de homónimos, directores inactivos y registros históricos. Especificar baja lógica y validación de dependencias. | DEF-01 a DEF-03 y confirmación de vigencia de cursos por Santiago. |
| §§5–6 · Interfaz y lógica | Incluir estados visibles, modal de baja, retorno de foco, mensajes de campo y validación en servidor. Documentar control administrativo y perfil propio cuando se implemente la autorización. | Resultados de interfaz y sesión de servidor según rol. |
| §8 · Casos de prueba | Conservar la numeración del Diseño. Incorporar resultados de demo con entorno y enlace a evidencia. Añadir escenarios con ID nuevo para baja, búsqueda sin coincidencias, históricos, concurrencia y seed. | Usar el [informe de ejecución](ejecucion-final.md). Mantener como pendientes los casos bloqueados. |
| §9 · Historias y responsabilidades | Añadir el cruce con el ERS y Excel. Separar HU de sesión y permisos de las operaciones CRUD. Añadir aceptación del seed y de la cuenta administrativa ficticia. | [Matriz](matriz-trazabilidad.md) y acuerdo de responsables. |

## Propuesta para Casos de prueba v2

- Conservar los IDs del Excel. Añadir columnas para HU Diseño v2, RF ERS, criterio, entorno, resultado obtenido, estado, evidencia y dependencia. Incorporar el identificador de la ejecución en lugar de duplicar resultados entre dos casos homónimos.
- En CP-07, separar la decisión de acceso del mensaje público. Usuario inactivo y credenciales incorrectas deben denegar acceso. Aplicar el contrato de mensaje de HU-02 Diseño v2 acordado con Sebastián. En CP-11, separar persistencia del estado y efecto sobre la sesión.
- En CP-18 y CP-24, cubrir dependencias activas, conservación histórica y rechazo de nuevas asociaciones. En CP-20, agregar homónimos y directores inactivos. En CP-21, documentar filtro vacío y recuperación al limpiar.
- Agregar escenarios de seed para primera ejecución, repetición, colisión, administrador inactivo, hashes y relaciones. Los cinco perfiles requieren ejecución de login y autorización en la API integrada.
- Usar los resultados HTTP y Chrome/Edge para los escenarios realmente ejercitados. Registrar Firefox, lector de pantalla, HTTPS, autorización definitiva y MongoDB en la API con su dependencia.
