// configuracion y arranque del API

require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const { conectarDB } = require('./db');
const session = require('express-session');
const rutasAuth = require('./routes/auth.routes');
const rutasCursos = require('./routes/cursos.routes');
const rutasRecursos = require('./routes/recursos.routes');
const rutasUsuarios = require('./routes/usuarios.routes');
const { requiereSesion, requiereRol } = require('./middleware/autenticacion');

const app = express();
const origen = process.env.ORIGEN_FRONTEND || 'http://localhost:3000';
const produccion = process.env.NODE_ENV === 'production';
const secreto = process.env.SESION_SECRETO;
const escritura = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

if (produccion && process.env.CONFIAR_PROXY_LOCAL === '1') {
    app.set('trust proxy', 'loopback');
}

app.use(cors({
    origin: origen,
    credentials: true
}));

app.use(express.json());

app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origenPeticion = req.get('Origin');
    if (escritura.has(req.method) && origenPeticion && origenPeticion !== origen) {
        return res.status(403).json({ mensaje: 'Origen no autorizado.' });
    }
    next();
});

app.use(session({
    name: 'dcd.sid',
    secret: secreto,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,     // el JavaScript del navegador no puede leer la cookie
        sameSite: 'lax',
        secure: produccion || origen.startsWith('https:'),
        maxAge: 1000 * 60 * 60 * 8   // 8 horas
    }
}));

// publico: no exige sesion
app.get('/api', (req, res) => {
    res.json({ mensaje: 'API funcionando' });
});
app.use('/api', rutasAuth);

// desde aqui todo exige sesion
app.use('/api', requiereSesion);

// agregar rutas aca (dejando esta generica de ultima)
app.use('/api/usuarios', rutasUsuarios);
app.use('/api/cursos', rutasCursos);
const requiereAdmin = requiereRol('admin');
rutasRecursos.param('recurso', (req, res, next) => {
    const curricular = ['escuelas', 'carreras'].includes(req.config.coleccion);
    if (curricular && escritura.has(req.method)) return requiereAdmin(req, res, next);
    next();
});
app.use('/api', rutasRecursos);

// Si la ruta no existe
app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

async function iniciar() {
    if (!secreto || Buffer.byteLength(secreto) < 32 || !process.env.MONGODB_URI ||
        (produccion && !origen.startsWith('https:'))) {
        console.error('Configure MONGODB_URI, SESION_SECRETO (al menos 32 bytes) y un origen HTTPS en producción.');
        process.exitCode = 1;
        return;
    }
    try {
        await conectarDB();
    } catch (error) {
        console.error('No se pudo conectar con MongoDB. Revise la URI, la red y los certificados.');
        process.exit(1);
    }

    const puerto = process.env.PORT || 4000;
    app.listen(puerto, produccion ? undefined : '127.0.0.1', () => {
        console.log(`API en http://localhost:${puerto}`);
    });
}

iniciar();
