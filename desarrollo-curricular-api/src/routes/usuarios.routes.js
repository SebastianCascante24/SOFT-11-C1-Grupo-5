const express = require('express');
const controlador = require('../controllers/usuarios.controller');
const encolarOperacionCurricular = require('../data/operaciones-curriculares');

const router = express.Router();

router.get('/', controlador.listar);
router.get('/directores', controlador.listarDirectores);
router.get('/:id', controlador.buscar);
function encolar(controlador) {
    return (req, res, next) => encolarOperacionCurricular(() => controlador(req, res)).catch(next);
}

router.post('/', encolar(controlador.crear));
router.put('/:id', encolar(controlador.actualizar));
router.put('/:id/estado', encolar(controlador.cambiarEstado));

module.exports = router;
