# Tabla de actualización para Jira

La clave de Jira queda por asociar a cada historia existente. Los estados son recomendaciones para trasladar al tablero. «Lista para revisión» indica que el trabajo individual y las pruebas de demo están disponibles para revisión del equipo.

| Historia de Diseño v2 o ERS | Estado recomendado | Trabajo realizado | Pruebas | Bloqueos o revisión pendiente |
| --- | --- | --- | --- | --- |
| D-HU-01 · Registrar usuarios | Lista para revisión | Alta en API, duplicados y validaciones, política de contraseña | D-CP-01 a 07, E-CP-01/02/75 en demo | Adaptador MongoDB y autorización administrativa |
| D-HU-02 · Iniciar sesión | Bloqueada por integración | Formato de hash compatible con el avance de Sebastián | E-CP-07 pendiente. Hash verificado en seed | Login integrado, acceso con cuenta inactiva y formato de mensaje |
| D-HU-03 · Cerrar sesión | Bloqueada por integración | Dependencia documentada | E-CP-08 pendiente | Revocación, cookie y rutas protegidas |
| D-HU-04 · Listar usuarios | Lista para revisión | Listado de API y búsqueda, incluido estado vacío | D-CP-07, E-CP-09 parcial, QA-04 | Denegación por rol en servidor |
| D-HU-05 · Editar usuarios | Lista para revisión | Edición, identificación y validación con duplicados | D-CP-08, E-CP-10 | Permisos y falla de persistencia en MongoDB |
| D-HU-06 · Activar e inactivar usuarios | Lista para revisión del cambio de estado | Modal, acción y conservación del historial | E-CP-11 parcial | Inhabilitar y recuperar acceso real. Acordar tratamiento del último administrador |
| D-HU-07 · Asignar rol | Lista para revisión de datos | Asignación a registro previo sin rol comprobada | E-CP-12 parcial | Permisos asociados al iniciar sesión |
| D-HU-08 · Modificar rol | Lista para revisión de datos | Cambio válido persistente y valores inválidos rechazados | E-CP-13 parcial | Aplicación del nuevo rol en sesión |
| D-HU-09 · Control de acceso por rol | Bloqueada por autorización | Controles locales de formulario y perfil | E-CP-09/14/77 a 79 parciales o pendientes | Matriz, menú y API por rol con Sebastián |
| D-HU-10 · Registrar escuela | Lista para revisión | Alta, código único, director por ID y campos obligatorios | D-CP-11 a 13, E-CP-15, QA-02 | MongoDB y autorización |
| D-HU-11 · Consultar escuelas | Lista para revisión | Código, nombre, director, estado y búsqueda | E-CP-16, QA-04 | Consulta autorizada en API |
| D-HU-12 · Editar escuela | Lista para revisión | Edición con código conservado y asignación histórica | D-CP-14, E-CP-17 | Falla de persistencia, D-CP-29 |
| D-HU-13 · Desactivar escuela | Lista para revisión | Baja lógica, confirmación, dependencias y exclusión de nuevas relaciones | E-CP-18/40, QA-03/05 | Regla final de vigencia de Cursos y MongoDB |
| D-HU-14 · Registrar carrera | Lista para revisión | Campos, director y escuela activa; códigos únicos | D-CP-15 a 17, E-CP-19, QA-02 | MongoDB y autorización |
| D-HU-15 · Consultar y filtrar carreras | Lista para revisión | Estado, búsqueda y filtro por escuela, incluido estado vacío | D-CP-18, E-CP-21, QA-04 | Consulta autorizada en API |
| D-HU-16 · Editar carrera | Lista para revisión | Edición y cambio de director activo por ID | D-CP-19, E-CP-20/22 | Falla de persistencia y alcance de cambios con cursos activos |
| D-HU-17 · Desactivar carrera | Lista para revisión | Baja lógica, validación de cursos activos y preservación de historial | E-CP-24/40, QA-03 | Confirmación de Santiago y MongoDB |
| RF-02 · Google institucional | Por conciliar alcance | Diferencia entre ERS y Diseño v2 documentada | E-CP-03 pendiente | Sebastián y decisión de alcance |
| RF-03 · Avatar | Lista para revisión | Cambio y persistencia del avatar en demo | E-CP-04 | Integración del avatar con sesión |
| RF-04 · Consultar perfil | Lista para revisión de interfaz | Perfil propio, redirección sin sesión y bloqueo local de perfil ajeno | E-CP-05 parcial | Identidad y privacidad de servidor |
| RF-05 · Editar perfil | Lista para revisión | Edición propia y errores de campo en demo | E-CP-06 parcial | Permisos de atributos en servidor |
| RF-23 / RF-45 · Cursos por carrera y asociación | Revisión de Santiago | Relaciones nuevas activas y preservación de vínculos históricos | E-CP-23 pendiente y E-CP-40 en demo | Alcance territorial, estados y contrato al integrar |
| Seed de evaluación | Lista para revisión | Cinco roles, administrador activo, hashes, relaciones y moneda corregida | QA-07 aprobado en MongoDB aislado | Validar login y acceso efectivo de cada rol |

Consultar el [informe de ejecución](ejecucion-final.md) para resultados y evidencias y el [registro de defectos](defectos-y-propuesta.md) para dependencias de integración.
