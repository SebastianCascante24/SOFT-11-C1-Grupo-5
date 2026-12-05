const express = require('express');
const controlador = require('../controllers/cursos.controller');
const { requiereRol } = require('../middleware/autenticacion');

const router = express.Router();

router.get('/', controlador.listar);
router.get('/pendientes', requiereRol('dc', 'admin'), controlador.pendientes);
router.get('/:codigo', controlador.buscar);
router.post('/', controlador.crear);
router.put('/:codigo', controlador.actualizar);
router.put('/:codigo/aprobar', requiereRol('dc', 'admin'), controlador.aprobar);
router.put('/:codigo/devolver', requiereRol('dc', 'admin'), controlador.devolver);

module.exports = router;
