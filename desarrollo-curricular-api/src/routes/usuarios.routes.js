const express = require('express');
const controlador = require('../controllers/usuarios.controller');
const encolarOperacionCurricular = require('../data/operaciones-curriculares');
const { requiereRol } = require('../middleware/autenticacion');

const router = express.Router();
const admin = requiereRol('admin');

router.get('/', admin, controlador.listar);
router.get('/directores', controlador.listarDirectores);
router.get('/perfil', controlador.consultarPerfil);
router.get('/:id', admin, controlador.buscar);
function encolar(controlador) {
    return (req, res, next) => encolarOperacionCurricular(() => controlador(req, res)).catch(next);
}

router.post('/', admin, encolar(controlador.crear));
router.put('/perfil', encolar(controlador.actualizarPerfil));
router.put('/:id', admin, encolar(controlador.actualizar));
router.put('/:id/estado', admin, encolar(controlador.cambiarEstado));

module.exports = router;
