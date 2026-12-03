const auditoriaModel = require('../Models/auditoriaModel');

async function listar(req, res) {
    try {
        const usuario = typeof req.query.usuario === 'string' ? req.query.usuario.trim() : '';
        const fecha = /^\d{4}-\d{2}-\d{2}$/.test(req.query.fecha) ? req.query.fecha : '';
        const busqueda = typeof req.query.busqueda === 'string' ? req.query.busqueda.trim().slice(0, 80) : '';
        const pagina = Math.max(1, Number.parseInt(req.query.pagina, 10) || 1);

        const resultado = await auditoriaModel.listar({ usuario, fecha, busqueda, pagina });
        res.json(resultado);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
}

module.exports = { listar };