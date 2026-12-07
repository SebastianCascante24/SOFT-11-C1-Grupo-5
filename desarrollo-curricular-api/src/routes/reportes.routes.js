const express = require('express');
const controlador = require('../controllers/reportes.controller');
const { requiereRol } = require('../middleware/autenticacion');

const router = express.Router();

router.get('/cursos', requiereRol('rectoria', 'vice', 'dc', 'admin'), controlador.cursos);

module.exports = router;