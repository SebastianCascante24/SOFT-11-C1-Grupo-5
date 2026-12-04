const catalogos = require('./catalogos.model');
const Escuela = require('./escuela.model');
const Carrera = require('./carrera.model');
const Usuario = require('./usuario.model');
const Curso = require('./curso.model');

module.exports = {
    'areas-sfia': catalogos.AreaSfia,
    'tematicas': catalogos.Tematica,
    'metodologias': catalogos.Metodologia,
    'casas-certificadoras': catalogos.CasaCertificadora,
    'niveles-complejidad': catalogos.NivelComplejidad,
    'escuelas': Escuela,
    'carreras': Carrera,
    'usuarios': Usuario,
    'cursos': Curso
};