# SOFT-11-C1-Grupo-5

Proyecto Integrador 1 · Sistema de gestión para el Departamento de Desarrollo Curricular y Docente de la Universidad CENFOTEC.
 
# Sistema de Registro de Cursos

## Dependencias

    cd desarrollo-curricular-api
    npm install
    cd desarrollo-curricular-frontend
    npm install

Paquetes que usa la API: express, cors, dotenv, mongoose y express-session.

## Archivo .env

Crear desarrollo-curricular-api/.env:

    PORT=4000
    ORIGEN_FRONTEND=http://localhost:3000
    SESION_SECRETO=una-frase-larga-y-aleatoria
    MONGODB_URI=mongodb+srv://USUARIO:CLAVE@CLUSTER.mongodb.net/NOMBRE_BASE
    ADMIN_CORREO=admin@ejemplo.com
    ADMIN_PASSWORD=Cambiar#2026

- ORIGEN_FRONTEND: dirección exacta del frontend, sin "/" al final.
- SESION_SECRETO: cualquier texto largo y aleatorio.
- MONGODB_URI: cadena de conexión de Atlas.
- ADMIN_CORREO y ADMIN_PASSWORD: solo para crear el primer administrador (la contraseña lleva mayúscula, minúscula, número y símbolo).

## Primer arranque

Crear el administrador (una sola vez):

    node src/seed.js

Iniciar la API:

    npm run dev

Iniciar el frontend:

    npm run dev

El frontend se abre desde http://localhost:3000