// configuracion y arranque del API

require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const conectarDB = require('./db');
const session = require('express-session');
const rutasAuth = require('./routes/auth.routes');
const rutasCursos = require('./routes/cursos.routes');
const rutasRecursos = require('./routes/recursos.routes');
const rutasReportes = require('./routes/reportes.routes');
const rutasUsuarios = require('./routes/usuarios.routes');
const { requiereSesion } = require('./middleware/autenticacion');

const app = express();

app.use(cors({
    origin: process.env.ORIGEN_FRONTEND,
    credentials: true
}));

app.use(express.json());

app.use(session({
    name: 'dcd.sid',
    secret: process.env.SESION_SECRETO,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,     // el JavaScript del navegador no puede leer la cookie
        sameSite: 'lax',
        secure: false,      // pasar a true cuando se use https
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
app.use('/api/reportes', rutasReportes);
app.use('/api', rutasRecursos);

// Si la ruta no existe
app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

async function iniciar() {
    try {
        await conectarDB();
    } catch (error) {
        console.error('No se pudo conectar con MongoDB:', error.message);
        process.exit(1);
    }

    const puerto = process.env.PORT || 4000;
    app.listen(puerto, () => {
        console.log(`API en http://localhost:${puerto}`);
    });
}

iniciar();