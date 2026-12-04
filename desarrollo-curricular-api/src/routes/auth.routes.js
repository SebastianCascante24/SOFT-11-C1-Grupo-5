const express = require('express');
const controlador = require('../controllers/auth.controller');
const { requiereSesion } = require('../middleware/autenticacion');

const router = express.Router();

router.post('/auth/login', controlador.login);
router.get('/auth/sesion', requiereSesion, controlador.sesion);
router.post('/auth/logout', controlador.logout);

module.exports = router;