const express = require('express');
const controlador = require('../controllers/usuarios.controller');

const router = express.Router();

router.get('/', controlador.listar);
router.get('/directores', controlador.listarDirectores);
router.get('/:id', controlador.buscar);
// El almacén de archivos realiza lecturas y escrituras separadas.
let escrituras = Promise.resolve();
function encolar(controlador) {
    return (req, res, next) => {
        const operacion = escrituras.then(() => controlador(req, res));
        escrituras = operacion.catch(() => {});
        return operacion.catch(next);
    };
}

router.post('/', encolar(controlador.crear));
router.put('/:id', encolar(controlador.actualizar));
router.put('/:id/estado', encolar(controlador.cambiarEstado));

module.exports = router;
