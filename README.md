# SOFT-11-C1-Grupo-5

Proyecto Integrador 1 · Sistema de gestión para el Departamento de Desarrollo Curricular y Docente de la Universidad CENFOTEC.
 
## Objetivo
 
Centralizar en un sistema propio el registro, la validación y la consulta de los cursos de la universidad, reemplazando el uso de hojas de Excel y formularios de Google. El sistema busca:
 
- Eliminar la duplicidad de códigos de curso mediante validación automática al registrar.
- Reducir el tiempo de aprobación de un curso, con una bandeja de revisión para Desarrollo Curricular.
- Permitir a los directores ingresar un curso por etapas, guardándolo como borrador aunque falte información.
## Funcionalidades
 
- **Inicio y cierre de sesión:** el acceso se valida contra los usuarios registrados. Las páginas del sistema solo se muestran con una sesión iniciada.
- **Usuarios:** registro y listado de usuarios.
- **Escuelas y carreras:** formulario y listado.
- **Cursos:** formulario de registro (con borrador o envío a revisión), listado y detalle del curso.
- **Catálogos:** áreas SFIA, temáticas, metodologías de aprendizaje, casas certificadoras y niveles de complejidad, con listado (filtros y paginación), creación y modificación de registros.
- **Revisión de cursos:** bandeja de cursos pendientes y pantalla de revisión para aprobar un curso o devolverlo con observaciones obligatorias.
## Tecnologías

- Frontend con HTML, JavaScript y Bootstrap, servido por Express.
- API Node.js y Express con persistencia MongoDB mediante Mongoose.
- Inicio de sesión con `express-session` y cookie HttpOnly. El navegador consulta
  al servidor para obtener la identidad, el rol y el avatar actuales.

## Ejecución local con MongoDB y sesión

Usar Node.js 20.19 o superior e iniciar una instancia de MongoDB aislada para pruebas.
Crear un archivo `desarrollo-curricular-api/.env` local, excluido de Git, con:

```dotenv
PORT=4000
NODE_ENV=development
ORIGEN_FRONTEND=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/desarrollo_curricular_demo
SESION_SECRETO=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO_PRIVADO
```

Reemplazar el marcador de `SESION_SECRETO` por un valor de al menos 32 bytes, único
para este entorno. PowerShell permite generar un valor aleatorio para la sesión
de la terminal sin imprimirlo con
`$env:SESION_SECRETO = node -p "require('node:crypto').randomBytes(32).toString('hex')"`.
Para usar el archivo `.env` en ejecuciones futuras, guardar el valor en ese archivo
desde un editor local. Mantener el secreto y cualquier URI con credenciales fuera de Git.

La URI de ejemplo apunta solamente a MongoDB local. Si se usa una URI institucional
autorizada para otro entorno, conservar TLS y sus verificaciones. La cookie local
permite HTTP para las pruebas en `localhost`. En producción el origen debe ser
HTTPS y la cookie usa `Secure`. Configurar `CONFIAR_PROXY_LOCAL=1` únicamente si
Express recibe las solicitudes mediante un proxy HTTPS en loopback. La sesión usa
el almacén en memoria del avance de Sebastián. Para un despliegue de producción
con múltiples procesos o persistencia tras reinicios queda por acordar su almacén.

Desde la raíz del repositorio, iniciar ambos procesos en terminales separadas.

```powershell
Set-Location desarrollo-curricular-api
npm ci
npm start
```

```powershell
Set-Location desarrollo-curricular-frontend
npm ci
npm start
```

Comprobar `http://localhost:4000/api` y abrir
`http://localhost:3000/modulos/autenticacion/login.html`. Antes de iniciar sesión,
preparar las cuentas ficticias con el seed usando **la misma instancia y base**
que selecciona `MONGODB_URI`. Mantener `localhost` en la URL del frontend para
que coincida con el origen autorizado y el host del cliente API.

### Datos ficticios para la evaluación en MongoDB

El seed prepara una base aislada con cinco cuentas activas, una escuela y una carrera
con un director activo, cinco registros de catálogo y dos cursos relacionados. Uno
queda como borrador y el otro como pendiente de revisión. El seed conecta a
través de `src/db.js` y realiza sus consultas e inserciones mediante
`src/data/almacen.js`, donde se aplican los modelos de Mongoose. La cuenta
ficticia antigua que estaba en Local Storage ya no concede acceso al portal.

Ejecutar desde `desarrollo-curricular-api` con una instancia MongoDB aislada y
el usuario de la base autorizado para leer e insertar en ella. El ejemplo apunta a
una instancia local. Elegir otro puerto si el habitual pertenece a una instancia
compartida. La base seleccionada debe terminar en `_demo`.

```powershell
npm ci
$env:SEED_MONGODB_URI = 'mongodb://127.0.0.1:27017'
$env:SEED_MONGODB_DATABASE = 'desarrollo_curricular_demo'
$env:SEED_DEMO_PASSWORD = Read-Host 'Contraseña exclusiva para los usuarios de evaluación'
npm run seed:demo
```

Elegir una contraseña de 8 a 15 caracteres, sin espacios, con mayúsculas,
minúsculas, números y símbolos. Los cinco usuarios de la instancia usan el valor
elegido. Entregarlo al evaluador por el canal acordado. Las direcciones `.test`
son identificadores ficticios para el acceso por contraseña.

| Rol | Usuario de evaluación | Verificación cuando esté disponible el login de servidor |
| --- | --- | --- |
| Administrador (`admin`) | `evaluacion.admin@grupo5.test` | Administrar cuentas y estructura académica según la matriz. |
| Rectoría (`rectoria`) | `evaluacion.rectoria@grupo5.test` | Consultar el reporte de cursos con su alcance autorizado. |
| Vicerrectoría (`vice`) | `evaluacion.vice@grupo5.test` | Consultar el reporte de cursos aprobados. |
| Desarrollo Curricular (`dc`) | `evaluacion.dc@grupo5.test` | Consultar pendientes y registrar decisiones de revisión. |
| Dirección (`dir`) | `evaluacion.dir@grupo5.test` | Gestionar y consultar cursos dentro de la carrera asignada. |

Para repetir la inicialización, usar la misma base y contraseña. El script inserta
solo los documentos faltantes. Conserva los existentes y detiene la ejecución
si encuentra una colisión de identidad o una cuenta de demostración modificada
que ya no cumple su configuración de acceso. Una cuenta desactivada nunca se
reactiva por ejecutar el seed. En ese caso, usar la vía administrativa acordada
o preparar otra base aislada.

#### Plan y criterios de aceptación del seed

1. **Persistencia del equipo.** Confirmar el mapeo de `_id` de MongoDB y de los
   identificadores públicos `id`. Conservar las referencias a director por ID
   público y las relaciones académicas por código del contrato actual. Probar
   en una base aislada que la primera ejecución inserta 14 documentos, que la
   segunda inserta cero y que los registros ajenos y las ediciones existentes
   se conservan. Si la estructura final de Cursos cambia, ajustar el seed al
   contrato acordado antes de la evaluación.
2. **Sesión de servidor.** Usar el correo normalizado como identificador de
   acceso con el verificador compartido en `src/data/contrasenas.js`.
   Aceptar el seed cuando cada documento de usuario tenga un `passwordHash`
   compatible con el registro, sin contraseña en texto plano, y haya un
   administrador de demostración activo. Los hashes y las contraseñas deben
   quedar fuera de las respuestas y registros de la API.
3. **Evaluación por rol.** Con el frontend y la API conectados a la misma base
   de demostración, abrir el inicio de sesión, usar un correo de la tabla y la
   contraseña configurada. Para cada rol, verificar una operación permitida,
   el menú visible, una ruta de pantalla no autorizada y la denegación de la
   operación equivalente por la API. Confirmar el alcance por carrera para
   Dirección y el acceso a las vistas de reportes y Revisión según la matriz
   aprobada. Registrar resultados por módulo. El login de los cinco roles no acredita los permisos pendientes en Cursos y Catálogos.

### Activación e inactivación de usuarios

En el listado administrativo, la columna Estado muestra si cada cuenta está activa.
Las acciones Activar e Inactivar solicitan confirmación en un modal y actualizan la fila
sin perder la búsqueda. La API admite `PUT /api/usuarios/:id/estado` con
`{ "activo": true }` o `{ "activo": false }`. Responde `400` si falta el booleano o su
tipo es incorrecto y `404` si no existe el usuario. La edición de perfil utiliza su ruta
habitual. El cambio conserva el registro, su fecha de alta y las referencias existentes.

- La API rechaza con `409` un cambio de rol o la inactivación que dejaría el sistema
  sin un administrador activo. La interfaz identifica la cuenta protegida y explica
  cómo habilitar la acción. Cuando existe otro administrador, una inactivación propia
  revoca la sesión y un cambio de rol aplica los permisos nuevos.
- Si se inactiva un director asignado, la escuela o carrera conserva su referencia.
  La inactivación no reasigna directores. Acordar si se exige reasignación y si los
  directores inactivos deben excluirse de nuevas asignaciones en ambos módulos.

### Sesión, perfil y roles

- El login consulta usuarios activos en MongoDB y verifica `passwordHash` con
  `scrypt`. El mensaje público es el mismo para una cuenta inactiva o credenciales
  inválidas.
- La API ejecuta las operaciones administrativas de Usuarios y las escrituras de
  Escuelas y Carreras solo con rol `admin`. La consulta curricular requiere
  sesión. Los usuarios autenticados consultan y editan su propio perfil en
  `/api/usuarios/perfil`, incluyendo su avatar. Cambiar rol, estado, identificación
  o correo institucional exige la función administrativa correspondiente.
- La inactivación invalida cookies anteriores, incluso después de reactivar la
  cuenta. Tras reactivar, el usuario tiene que iniciar sesión otra vez.
- El seed de evaluación es explícito. El arranque de la API nunca ejecuta un seed.

### Contratos curriculares y dependencias

- Escuelas conserva el nombre del director y agrega `directorId` en nuevas
  asignaciones. Carreras usa `escuelaCodigo` y `directorId`. Conservar ambos
  contratos hasta acordar la migración de los registros anteriores.
- Cursos carga escuelas, carreras y catálogos desde la API. La validación de
  escuela y carrera y el tratamiento de referencias históricas requieren revisión
  de Santiago antes de integrar estos cambios.
- Queda pendiente el alcance por carrera de Cursos y su flujo de Revisión.
  Validar con Santiago los estados, los autores y las relaciones históricas.

## Referencia histórica

La primera iteración fue un prototipo estático con Local Storage, sin servidor ni
comprobación de contraseña. Las instrucciones antiguas de servirlo por el puerto
8000 y crear una cuenta en el navegador pertenecen a ese prototipo.

## Equipo
 
- Sebastián Cascante Badilla (Soporte Técnico)
- Santiago Martínez Ramírez (Coordinador)
- Manuela Arce Elizondo (Calidad)
**Institución:** Universidad CENFOTEC
**Curso:** SOFT-11-C1, Grupo 5
**Profesor:** Álvaro Cordero Peña
**Período lectivo:** C3/2026
 
## Estado del producto

- Integración local de Mongoose y sesión de servidor para Usuarios, Perfil,
  Avatar, Escuelas y Carreras. Los datos ficticios se cargan por separado.
- Pendientes de la integración del equipo: autorización específica de Cursos
  y Catálogos por operación, alcance de cursos por director, Revisión persistida,
  Google institucional, Gemini, notificaciones del sistema operativo y reportes.
  La recuperación de contraseña está fuera del alcance del Diseño v2.

[Documentación de Calidad](qa/cierre-iteracion2/matriz-trazabilidad.md).

## JavaScript reutilizables

Los archivos de **js/nucleo**, **js/utilidades** y **js/componentes** los puede usar cualquier pagina, **NO MODIFICAR**: si hace falta algo nuevo, lo agregan y me avisan (Sebastian) o abren el PR, como prefieran, todo lo que sea propio de un modulo va en el js de ese modulo

Son scripts normales, no modulos no tienen que importar o exportar nada

### Como usarlos/llamarlos

Se cargan como DOM normales, y el JS del modulo va siempre de ultimo, el orden entre ellos no importa siempre y cuando el js del modulo vaya de **ULTIMO**, Pueden cargarlos todos de una vez o los van agregando conforme los necesiten

```html
<script src="../../js/nucleo/almacenamiento.js"></script>
<script src="../../js/nucleo/enrutador.js"></script>
<script src="../../js/utilidades/validadores.js"></script>
<script src="../../js/utilidades/formateadores.js"></script>
<script src="../../js/componentes/notificacion.js"></script>
<script src="../../js/componentes/modal.js"></script>
<script src="catalogos.js"></script>
```

Los nombres de los objetos globales son **Almacenamiento**, **Enrutador**, **Validadores**, **Formateadores**, **Notificacion** y **Modal**, no se debe declarar otra variable con esos nombres en ningun otro archivo, porque puede chocar

### Almacenamiento (js/nucleo/almacenamiento.js)

Lee y escribe en localstorage guarda JSONs, no pertenece a ningun modulo, solo recibe una clave y un valor - ver catalogos.js para referencia de uso

```javascript
Almacenamiento.obtener(clave, valorPorDefecto = null)
Almacenamiento.guardar(clave, valor)
```

**obtener** devuelve el valor guardado, o **valorPorDefecto** si la clave no existe o no se pudo leer, **guardar** devuelve **true** si funciona y **false** si falla, y en ese caso dejan el error en la consola, en localstorage no existe modificar, para cambiar parte de un valor se lee, se cambia y se vuelve a guardar completo con **guardar**

ejemplo de uso - para ver como lo implemente yo pueden ver catalogos.js
```javascript
const registros = Almacenamiento.obtener('catalogo_areas-sfia', []);
registros.push({ codigo: 1, nombre: 'Ejemplo', activo: true });
if (!Almacenamiento.guardar('catalogo_areas-sfia', registros)) {
  // avisar que no se pudo guardar
}
```

Las claves de cada modulo deben llevar un prefijo propio para no chocar con las de otros modulos - ejemplo: catalogo_areas-sfia siendo catalogo el prefijo y area-sfia el modulo

### Enrutador (js/nucleo/enrutador.js)

Lee los parametros de la URL y navega

```javascript
Enrutador.obtenerParametro(nombre)
Enrutador.irA(ruta)
```

**obtenerParametro** devuelve el texto del parametro, o **null** si no viene en la URL, **irA** cambia de pagina, la ruta es relativa a la pagina actual

```javascript
// URL: formulario.html?catalogo=areas-sfia&codigo=7
const idCatalogo = Enrutador.obtenerParametro('catalogo');   // 'areas-sfia'
const codigo = Enrutador.obtenerParametro('codigo');         // '7'
const otro = Enrutador.obtenerParametro('otro');             // null

Enrutador.irA('listado.html?catalogo=areas-sfia');
```

Todo valor que llegue por la URL hay que validarlo antes de usarlo, no se debe asumir que es correcto - para mas referencia de como lo use vean catalogos.js

### Validadores (js/utilidades/validadores.js)

Reglas genericas que devuelven **true** o **false**, no muestran mensajes ni saben que campo se esta validando, el texto del error y la decision de que regla aplica a cada campo van en el JS de cada modulo

```javascript
Validadores.estaVacio(valor)                  // vacio, null, undefined o solo espacios
Validadores.tieneLongitudMinima(valor, minimo)
Validadores.superaLongitudMaxima(valor, maximo)
Validadores.esEnteroPositivo(valor)           // solo digitos y mayor que 0
```

Todas ignoran los espacios al inicio y al final del texto - ejemplo:

```javascript
if (Validadores.estaVacio(campo.value)) {
  // mensaje: 'Ingrese el nombre.'
} else if (!Validadores.tieneLongitudMinima(campo.value, 3)) {
  // mensaje: 'El nombre debe tener al menos 3 caracteres.'
}
```

### Formateadores (js/utilidades/formateadores.js)

Normalizador para el texto

```javascript
Formateadores.normalizarTexto(texto)
```

Devuelve el texto sin espacios en los extremos, en minusculas y sin tildes, sirve para comparar y filtrar: "Gestión" y "gestion" serian un match

```javascript
const coincide = Formateadores.normalizarTexto(registro.nombre)
  .includes(Formateadores.normalizarTexto(textoBuscado));
```
**ver catalogos.js para mas referencia**

### Notificacion (js/componentes/notificacion.js)

Muestra mensajes, no valida nada y no depende de otros archivos, solo muestra el texto que le pasen

```javascript
Notificacion.mostrar(tipo, mensaje, duracion = 4000)
Notificacion.mostrarErrorCampo(campo, mensaje)
Notificacion.limpiarErrorCampo(campo)
Notificacion.mostrarErrorGeneral(contenedor, mensaje)
Notificacion.limpiarErrorGeneral(contenedor)
```

Aviso temporal, **tipo** es **'exito'**, **'error'**, **'advertencia'** o **'info'**, aparece flotando y desaparece solo despues de **duracion** en milisegundos, no necesita nada en el HTML, el contenedor se crea la primera vez que se usa - ejemplo:

```javascript
Notificacion.mostrar('exito', 'Registro guardado correctamente.');
```

Error debajo de un campo, el campo necesita un **id** y debe estar dentro de un contenedor **.campo**, porque el mensaje se inserta como el elemento siguiente al campo, con el id `error-<id del campo>`

```html
<div class="campo">
  <label for="mi-codigo">Codigo</label>
  <input type="text" id="mi-codigo" name="codigo">
</div>
```

```javascript
const campo = document.getElementById('mi-codigo');
Notificacion.mostrarErrorCampo(campo, 'Ingrese el codigo.');
Notificacion.limpiarErrorCampo(campo);
```

mensaje general del formulario, necesita un elemento que ya exista en el HTML, oculto al inicio, dentro del formulario y arriba de los campos, a los metodos se les pasa el elemento, no el id, el mensaje se queda hasta que se limpie - ejemplo:

```html
<div id="mi-error-general" class="alerta alerta-error" role="alert" hidden></div>
```

```javascript
const errorGeneral = document.getElementById('mi-error-general');
Notificacion.mostrarErrorGeneral(errorGeneral, 'Hay datos que necesitan revision.');
Notificacion.limpiarErrorGeneral(errorGeneral);
```

El `<form>` debe llevar el atributo **novalidate**, para que el navegador no muestre sus propios mensajes antes que estos

Los estilos que usa (en **alertas.css** y **formularios.css**): **.alerta**, **.alerta-error**, **.alerta-exito**, **.alerta-advertencia**, **.alerta-info**, **.mensaje-error**, el contenedor **#contenedor-notificaciones** y **input[aria-invalid="true"]**

Uso en un formulario: al salir de un campo se valida con **Validadores** y se llama a **mostrarErrorCampo** o **limpiarErrorCampo**, al enviar, si algun campo falla, se llama a **mostrarErrorGeneral** y se manda el foco al primer campo invalido, si todo esta bien y se guarda, **mostrar('exito', ...)**, un fallo del sistema al guardar se avisa con **mostrar('error', ...)**, no con el mensaje general

### Modal (js/componentes/modal.js)

Ventana de confirmacion, no necesita nada en el HTML, se crea con js al usarla y se elimina al cerrarse

```javascript
Modal.confirmar({ titulo, mensaje, textoConfirmar = 'Aceptar', textoCancelar = 'Cancelar' })
```

Devuelve true si se confirma y false si se cancela o cierra con esc, el focus empieza en el boton de cancelar

```javascript
const confirmado = await Modal.confirmar({
  titulo: 'Desactivar registro',
  mensaje: '¿Desactivar este registro?',
  textoConfirmar: 'Desactivar'
});
if (!confirmado) return;
```

**IMPORTANTE:**
La funcion que la use tiene que ser **async** para poder usar **await**, los estilos estan en **alertas.css**: **.modal**, **.modal::backdrop**, **.modal-acciones**, el boton de cancelar lleva la clase **boton-secundario**
