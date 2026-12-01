// configuracion y arranque del API

require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const rutasCursos = require('./routes/cursos.routes');
const rutasRecursos = require('./routes/recursos.routes');
const rutasUsuarios = require('./routes/usuarios.routes');

const app = express();
const demoLocal = process.env.NODE_ENV !== 'production' &&
    process.env.DEMO_LOCAL_CATALOGO === '1';

const hostsLocales = ['localhost', '127.0.0.1'];
const origenLocal = process.env.ORIGEN_FRONTEND || 'http://localhost:3000';

function permitirDemoLocal(req, res, next) {
    if (!demoLocal) {
        return res.status(403).json({ mensaje: 'El módulo requiere autenticación de servidor.' });
    }
    const origen = req.headers.origin;
    const navegadorLocal = !origen ||
        (origen === origenLocal && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origen));
    if (!hostsLocales.includes(req.hostname) || !navegadorLocal) {
        return res.status(403).json({ mensaje: 'Acceso disponible solo para pruebas locales.' });
    }
    next();
}

app.use(cors({
    origin: demoLocal ? origenLocal : process.env.ORIGEN_FRONTEND,
    credentials: true
}));

app.use(express.json());

app.get('/api', (req, res) => {
    res.json({ mensaje: 'API funcionando' });
});

// agregar rutas aca (dejando esta generica de ultima)
app.use('/api/usuarios', permitirDemoLocal, rutasUsuarios);
app.use('/api/cursos', rutasCursos);

// La validación registrada en recursos.routes.js asigna req.config primero.
rutasRecursos.param('recurso', (req, res, next) => {
    if (['escuelas', 'carreras'].includes(req.config.coleccion)) {
        return permitirDemoLocal(req, res, next);
    }
    next();
});
app.use('/api', rutasRecursos);

// Si la ruta no existe
app.use('/api', (req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

const puerto = process.env.PORT || 4000;
app.listen(puerto, demoLocal ? '127.0.0.1' : undefined, () => {
    console.log(`API en http://localhost:${puerto}`);
});
