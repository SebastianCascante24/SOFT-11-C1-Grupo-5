const express = require('express');
const controlador = require('../controllers/cursos.controller');

const router = express.Router();

router.get('/', controlador.listar);
router.get('/:codigo', controlador.buscar);
router.post('/', controlador.crear);
router.put('/:codigo', controlador.actualizar);

module.exports = router;
