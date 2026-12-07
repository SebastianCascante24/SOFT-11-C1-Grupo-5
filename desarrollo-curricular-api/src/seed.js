// crea el primer administrador si no existe ninguno
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const conectarDB = require('./db');

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const almacen = require('./data/almacen.js');

const scrypt = promisify(crypto.scrypt);

async function main() {
    await conectarDB();
    const usuarios = await almacen.listar('usuarios');
    if (usuarios.some((usuario) => usuario.rol === 'admin')) {
        console.log('Ya existe un administrador.');
        return;
    }

    const correo = process.env.ADMIN_CORREO;
    const password = process.env.ADMIN_PASSWORD;
    if (!correo || !password) {
        console.log('Defina ADMIN_CORREO y ADMIN_PASSWORD en el .env');
        return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(password, salt, 64);

    await almacen.crear('usuarios', {
        id: crypto.randomUUID(),
        identificacion: 'ADMIN-001',
        nombre: 'Administrador',
        telefono: '88888888',
        correo: correo.toLowerCase(),
        correoPersonal: correo.toLowerCase(),
        nacimiento: '1990-01-01',
        genero: 'o',
        rol: 'admin',
        passwordHash: `scrypt:${salt}:${hash.toString('hex')}`,
        activo: true,
        avatar: '👤',
        fechaRegistro: new Date().toISOString()
    });

    console.log('Administrador creado.');
}

main().catch(console.error).finally(() => mongoose.disconnect());