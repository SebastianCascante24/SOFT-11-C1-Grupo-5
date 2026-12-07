const almacen = require('../data/almacen');

const ESTADO_PENDIENTE = 'Pendiente de revisión';
const ESTADOS_REVISADOS = ['Aprobado', 'Rechazado'];

// Resumen de cursos por estado y lista de los ya revisados (aprobados y devueltos)
async function cursos(req, res) {
    try {
        const todos = await almacen.listar('cursos');

        const revisados = todos
            .filter((curso) => ESTADOS_REVISADOS.includes(curso.status))
            .map((curso) => ({
                code: curso.code,
                name: curso.name,
                school: curso.school,
                career: curso.career,
                status: curso.status,
                fechaRevision: curso.fechaRevision,
                revisadoPor: curso.revisadoPor,
                observaciones: curso.observaciones
            }));

        res.json({
            resumen: {
                aprobados: revisados.filter((curso) => curso.status === 'Aprobado').length,
                devueltos: revisados.filter((curso) => curso.status === 'Rechazado').length,
                pendientes: todos.filter((curso) => curso.status === ESTADO_PENDIENTE).length
            },
            cursos: revisados
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al generar el reporte.' });
    }
}

module.exports = { cursos };