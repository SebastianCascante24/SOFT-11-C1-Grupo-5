const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const derivar = promisify(scrypt);

function contrasenaValida(password) {
    return typeof password === 'string' &&
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,15}$/.test(password);
}

async function protegerContrasena(password) {
    const sal = randomBytes(16).toString('hex');
    const hash = await derivar(password, sal, 64);
    return `scrypt:${sal}:${hash.toString('hex')}`;
}

async function verificarContrasena(password, almacenado) {
    const partes = typeof almacenado === 'string' &&
        /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(almacenado);
    if (!partes || typeof password !== 'string') return false;
    const [, sal, hash] = partes;
    return timingSafeEqual(await derivar(password, sal, 64), Buffer.from(hash, 'hex'));
}

module.exports = { contrasenaValida, protegerContrasena, verificarContrasena };
