require('dotenv').config({ quiet: true });

const { randomUUID } = require('node:crypto');
const { conectarDB, desconectarDB } = require('./db');
const almacen = require('./data/almacen');
const { contrasenaValida, protegerContrasena } = require('./data/contrasenas');

async function main() {
    const correo = process.env.ADMIN_CORREO?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo ?? '') || !contrasenaValida(password)) {
        console.error('Configure ADMIN_CORREO y ADMIN_PASSWORD con valores válidos.');
        process.exitCode = 1;
        return;
    }

    await conectarDB();
    if (await almacen.buscar('usuarios', 'rol', 'admin')) {
        console.log('Ya existe un administrador.');
        return;
    }

    await almacen.crear('usuarios', {
        id: randomUUID(),
        identificacion: 'ADMIN-001',
        nombre: 'Administración Inicial',
        telefono: '00000000',
        correo,
        nacimiento: '1990-01-01',
        genero: 'n',
        rol: 'admin',
        passwordHash: await protegerContrasena(password),
        activo: true
    });
    console.log('Administrador inicial creado.');
}

main().catch(() => {
    console.error('No se pudo inicializar el administrador.');
    process.exitCode = 1;
}).finally(desconectarDB);
