const conexion = require('../database');
const bcrypt = require('bcryptjs');

const CambiarDatosModel = {
    async verificarContrasena(idSesion, contActual) {
        const db = await conexion();
        try {
            // Ajusta 'Contrasena' e 'ID_Sesion' a los nombres exactos de columnas en tu tabla 'login'
            const [rows] = await db.execute(
                'SELECT Contrasena FROM login WHERE ID_Sesion = ? LIMIT 1',
                [idSesion]
            );
            if (!rows.length) return false;

            // Si en tu login las guardas en texto plano:
            //return rows[0].Contrasena === contActual;
            return await bcrypt.compare(contActual, rows[0].Contrasena);

            // *(Si usas bcrypt en tu loginController, cambia la línea de arriba por:
            // return await bcrypt.compare(contActual, rows[0].Contrasena); )*
        } finally {
            await db.end();
        }
    },

    async guardarCambio({ idSesion, username, edad, fotoPerfil, contActual, contNueva }) {
        const db = await conexion();
        const hashNueva = contNueva && contNueva.trim() !== ''
            ? await bcrypt.hash(contNueva.trim(), 12)
            : null;
        try {
            // Obtenemos el hash actual de login para guardarlo encriptado en Cont_Actual (nunca en texto plano)
            const [actualRows] = await db.execute(
                'SELECT Contrasena FROM login WHERE ID_Sesion = ? LIMIT 1',
                [idSesion]
            );
            const hashAnterior = actualRows[0]?.Contrasena || null;

            const sql = `
                INSERT INTO cambiar_datos 
                (ID_Sesion, Username, Edad, Foto_Perfil, Cont_Actual, Cont_Nueva) 
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            const [resultado] = await db.execute(sql, [
                idSesion,
                username || null,
                edad || null,
                fotoPerfil || null,
                hashAnterior,
                hashNueva
            ]);

            // Actualiza también la tabla login si cambiaron usuario o contraseña
            if (username || contNueva) {
                await db.execute(
                    'UPDATE login SET nom_user = COALESCE(?, nom_user), Contrasena = COALESCE(?, Contrasena) WHERE ID_Sesion = ?',
                    [username || null, hashNueva, idSesion]
                );
            }

            return resultado;
        } finally {
            await db.end();
        }
    },

    async obtenerUltimoPorSesion(idSesion) {
        const db = await conexion();
        try {
            const [rows] = await db.execute(
                'SELECT * FROM cambiar_datos WHERE ID_Sesion = ? ORDER BY ID_Perfil DESC LIMIT 1',
                [idSesion]
            );
            return rows[0] || null;
        } finally {
            await db.end();
        }
    }
};

module.exports = CambiarDatosModel;