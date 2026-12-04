# Tabla de actualización para Jira

La clave de Jira queda por asociar a cada historia existente. Los estados son recomendaciones para trasladar al tablero. «Lista para revisión» indica que el trabajo individual y las pruebas de demo están disponibles para revisión del equipo.

| Historia de Diseño v2 o ERS | Estado recomendado | Trabajo realizado | Pruebas | Bloqueos o revisión pendiente |
| --- | --- | --- | --- | --- |
| D-HU-01 · Registrar usuarios | Lista para revisión integrada | Alta en API, duplicados y política de contraseña | D-CP-01 a 07, E-CP-01/02/75 en MongoDB | Revisión de otro integrante |
| D-HU-02 · Iniciar sesión | Lista para revisión integrada | Login para los cinco roles y mensaje uniforme | E-CP-07 con sesión real | Evaluación autorizada de entrega |
| D-HU-03 · Cerrar sesión | Lista para revisión integrada | Logout de servidor y revocación de cookie | E-CP-08, API y navegador | Almacén de sesión para producción |
| D-HU-04 · Listar usuarios | Lista para revisión | Listado de API y búsqueda, incluido estado vacío | D-CP-07, E-CP-09, QA-04 | Revisión de otro integrante |
| D-HU-05 · Editar usuarios | Lista para revisión | Edición, identificación y validación con duplicados | D-CP-08, E-CP-10 y prueba de falla MongoDB en perfil | Revisión de otro integrante |
| D-HU-06 · Activar e inactivar usuarios | Lista para revisión integrada | Modal, historial, revocación y protección del último administrador activo | E-CP-11 y QA-08/10 | Revisión de otro integrante |
| D-HU-07 · Asignar rol | Lista para revisión de datos | Asignación a registro previo sin rol comprobada | E-CP-12 parcial | Permisos asociados al iniciar sesión |
| D-HU-08 · Modificar rol | Lista para revisión de datos | Cambio válido persistente y valores inválidos rechazados | E-CP-13 en sesión real | Revisión de otro integrante |
| D-HU-09 · Control de acceso por rol | Lista para revisión del alcance individual | Permisos de servidor y restricciones de perfil | E-CP-09/14/77 a 79 en el alcance probado | Autorización de Cursos y Catálogos pendiente |
| D-HU-10 · Registrar escuela | Lista para revisión | Alta, código único, director por ID y campos obligatorios | D-CP-11 a 13, E-CP-15, QA-02 | Revisión de otro integrante |
| D-HU-11 · Consultar escuelas | Lista para revisión | Código, nombre, director, estado y búsqueda | E-CP-16, QA-04 | Revisión de otro integrante |
| D-HU-12 · Editar escuela | Lista para revisión | Edición con código conservado y asignación histórica | D-CP-14, E-CP-17 | Falla de persistencia, D-CP-29 |
| D-HU-13 · Desactivar escuela | Lista para revisión | Baja lógica, confirmación, dependencias y exclusión de nuevas relaciones | E-CP-18/40, QA-03/05 | Regla final de vigencia de Cursos |
| D-HU-14 · Registrar carrera | Lista para revisión | Campos, director y escuela activa; códigos únicos | D-CP-15 a 17, E-CP-19, QA-02 | Revisión de otro integrante |
| D-HU-15 · Consultar y filtrar carreras | Lista para revisión | Estado, búsqueda y filtro por escuela, incluido estado vacío | D-CP-18, E-CP-21, QA-04 | Revisión de otro integrante |
| D-HU-16 · Editar carrera | Lista para revisión | Edición y cambio de director activo por ID | D-CP-19, E-CP-20/22 | Falla de persistencia y alcance de cambios con cursos activos |
| D-HU-17 · Desactivar carrera | Lista para revisión | Baja lógica, validación de cursos activos y preservación de historial | E-CP-24/40, QA-03 | Confirmación de Santiago |
| RF-02 · Google institucional | Por conciliar alcance | Diferencia entre ERS y Diseño v2 documentada | E-CP-03 pendiente | Sebastián y decisión de alcance |
| RF-03 · Avatar | Lista para revisión | Cambio y persistencia del avatar en demo | E-CP-04 | Integración del avatar con sesión |
| RF-04 · Consultar perfil | Lista para revisión integrada | Perfil propio y rechazo de acceso ajeno en servidor | E-CP-05 | Revisión de otro integrante |
| RF-05 · Editar perfil | Lista para revisión | Edición propia y restricciones de atributos en servidor | E-CP-06 | Revisión de otro integrante |
| RF-23 / RF-45 · Cursos por carrera y asociación | Revisión de Santiago | Relaciones nuevas activas y preservación de vínculos históricos | E-CP-23 pendiente y E-CP-40 en demo | Alcance territorial, estados y contrato al integrar |
| Seed de evaluación | Lista para revisión | Cinco roles, administrador activo, hashes, relaciones y moneda corregida | QA-07 aprobado y login efectivo de los cinco roles | Permisos de Cursos y Catálogos pendientes |

Consultar el [informe de ejecución](ejecucion-final.md) para resultados y evidencias y el [registro de defectos](defectos-y-propuesta.md) para dependencias de integración.

## Actualización tras probar MongoDB y sesión

| Historias | Estado recomendado | Evidencia reciente y dependencia |
| --- | --- | --- |
| D-HU-01 a 06 y D-HU-08 | Lista para revisión integrada | Alta, listado, edición, login, logout, revocación y cambio de rol comprobados con MongoDB. La evaluación final requiere revisión del equipo. |
| D-HU-07 | Lista para revisión de datos | La asignación a un registro sin rol se comprobó en la ejecución JSON anterior. El esquema MongoDB exige rol al crear. |
| D-HU-09 | Lista para revisión del alcance individual | Rutas y pantallas intervenidas probadas. La matriz de Cursos y Catálogos queda pendiente de acordar y ejecutar. |
| D-HU-10 a 17 | Lista para revisión integrada | Alta, edición, validación de director, restricciones, búsqueda y baja lógica en MongoDB. Queda por acordar la semántica de cursos archivados con Santiago. |
| RF-03 a 05 | Lista para revisión integrada | Perfil propio y avatar con cookie real, restricciones de campos y persistencia tras recarga. |
| Seed de evaluación | Lista para revisión integrada | Inicialización mediante el almacén común, repetición sin altas y login de los cinco roles. Los datos de la demo manual están en una instancia local aislada. |
