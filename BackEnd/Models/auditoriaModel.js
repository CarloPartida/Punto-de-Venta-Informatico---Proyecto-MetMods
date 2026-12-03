const conexion = require('../database');

const POR_PAGINA = 15;

// Guarda la modificación con la fecha y hora exactas del servidor
async function registrar({ usuario, accion }) {
    const quien = typeof usuario === 'string' ? usuario.trim() : '';
    const que = typeof accion === 'string' ? accion.trim() : '';
    if (!quien || !que) throw new Error('La auditoría requiere usuario y acción');

    const db = await conexion();
    try {
        await db.execute(
            'INSERT INTO auditoria (Modificado_Por, Accion, Fecha_Hora) VALUES (?, ?, NOW())',
            [quien.slice(0, 100), que.slice(0, 255)]
        );
    } finally {
        await db.end();
    }
}

// Consulta filtrada y paginada
async function listar({ usuario = '', fecha = '', busqueda = '', pagina = 1 } = {}) {
    const db = await conexion();
    try {
        const condiciones = [];
        const parametros = [];

        if (usuario) {
            condiciones.push('Modificado_Por = ?');
            parametros.push(usuario);
        }
        if (fecha) {
            condiciones.push('DATE(Fecha_Hora) = ?');
            parametros.push(fecha);
        }
        if (busqueda) {
            condiciones.push('Accion LIKE ?');
            parametros.push(`%${busqueda}%`);
        }

        const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
        const pagActual = Math.max(1, Number(pagina) || 1);
        const offset = (pagActual - 1) * POR_PAGINA;

        // Total de registros para calcular páginas
        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total FROM auditoria ${where}`,
            parametros
        );

        // Registros de la página actual
        const [registros] = await db.query(`
            SELECT ID_Auditoria, Modificado_Por, Accion,
                   DATE_FORMAT(Fecha_Hora, '%d/%m/%Y %H:%i:%s') AS Fecha_Hora
            FROM auditoria
            ${where}
            ORDER BY ID_Auditoria DESC
            LIMIT ? OFFSET ?
        `, [...parametros, POR_PAGINA, offset]);

        // Lista distinta de usuarios para llenar el filtro <select>
        const [usuariosRows] = await db.query(
            'SELECT DISTINCT Modificado_Por FROM auditoria ORDER BY Modificado_Por ASC'
        );

        return {
            registros,
            usuarios: usuariosRows.map(u => u.Modificado_Por),
            pagina: pagActual,
            totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
            total
        };
    } finally {
        await db.end();
    }
}

module.exports = { registrar, listar };