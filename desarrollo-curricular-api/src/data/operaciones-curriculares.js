// El almacén JSON realiza la lectura y la escritura en pasos separados.
let pendiente = Promise.resolve();

module.exports = function encolarOperacionCurricular(ejecutar) {
    const operacion = pendiente.then(ejecutar);
    pendiente = operacion.catch(() => {});
    return operacion;
};
