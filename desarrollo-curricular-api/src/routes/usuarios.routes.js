const express = require('express');
const controlador = require('../controllers/usuarios.controller');

const { requiereRol } = require('../middleware/autenticacion');

const router = express.Router();
const admin = requiereRol('admin');

router.get('/', admin, controlador.listar);
router.get('/directores', controlador.listarDirectores);
router.get('/perfil', controlador.consultarPerfil);
router.get('/:id', admin, controlador.buscar);
// El almacén de archivos realiza lecturas y escrituras separadas.
let escrituras = Promise.resolve();
function encolar(controlador) {
    return (req, res, next) => {
        const operacion = escrituras.then(() => controlador(req, res));
        escrituras = operacion.catch(() => {});
        return operacion.catch(next);
    };
}

router.post('/', admin, encolar(controlador.crear));
router.put('/perfil', encolar(controlador.actualizarPerfil));
router.put('/:id', admin, encolar(controlador.actualizar));
router.put('/:id/estado', admin, encolar(controlador.cambiarEstado));

module.exports = router;
