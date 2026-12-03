const fs = require('fs');
const path = require('path');
const CambiarDatosModel = require('../Models/cambiarDatosModel');
const auditoriaModel = require('../Models/auditoriaModel');

const cambiarDatosController = {
    async actualizar(req, res) {
        try {
            const idSesion = req.session?.usuario?.id;
            if (!idSesion) {
                return res.status(401).json({ error: 'Sesión no iniciada' });
            }

            const { username, edad, contActual, contNueva, fotoBase64 } = req.body;

            //Verificador que edad y username no esten vacios
            const usernameLimpio = typeof username === 'string' ? username.trim() : '';
            const edadNumero = Number(edad);

            if (!usernameLimpio) {
                return res.status(400).json({ error: 'El nombre de usuario (username) es obligatorio.' });
            }

            if (edad === undefined || edad === null || String(edad).trim() === '' || Number.isNaN(edadNumero) || edadNumero < 1 || edadNumero > 120) {
                return res.status(400).json({ error: 'La edad es obligatoria y debe ser un número válido.' });
            }

            // 1. Validar que venga la contraseña actual y coincida con la BD
            if (!contActual) {
                return res.status(400).json({ error: 'Debes ingresar tu contraseña actual.' });
            }

            const esValida = await CambiarDatosModel.verificarContrasena(idSesion, contActual);
            if (!esValida) {
                return res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
            }

            let fotoPerfil = null;

            // Si viene una imagen en Base64, la guardamos físicamente en BackEnd/Updates
            if (fotoBase64) {
                const coincidencia = fotoBase64.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
                if (!coincidencia) {
                    return res.status(400).json({ error: 'Formato de imagen no válido (usa PNG, JPG o WEBP)' });
                }

                const extension = coincidencia[1] === 'jpeg' ? 'jpg' : coincidencia[1];
                const buffer = Buffer.from(coincidencia[2], 'base64');

                const carpetaUpdates = path.join(__dirname, '../Updates');
                // Crea la carpeta Updates automáticamente si no existe
                if (!fs.existsSync(carpetaUpdates)) {
                    fs.mkdirSync(carpetaUpdates, { recursive: true });
                }

                const nombreArchivo = `perfil_${idSesion}_${Date.now()}.${extension}`;
                fs.writeFileSync(path.join(carpetaUpdates, nombreArchivo), buffer);

                // Esta es la ruta de texto que se guarda en la columna Foto_Perfil de MySQL
                fotoPerfil = `/Updates/${nombreArchivo}`;
            }

            const usuarioAnterior = req.session.usuario.usuario || req.usuario || usernameLimpio;

            //guardar los datos en la BD
            await CambiarDatosModel.guardarCambio({
                idSesion,
                username: usernameLimpio,
                edad,
                fotoPerfil,
                contActual,
                contNueva
            });

            if (usernameLimpio) req.session.usuario.usuario = usernameLimpio;
            if (fotoPerfil) req.session.usuario.foto = fotoPerfil;

            await auditoriaModel.registrar({
                usuario: usuarioAnterior,
                accion: `Editó perfil «${usernameLimpio}»`
            });

            res.json({
                mensaje: 'Datos actualizados correctamente',
                fotoPerfil
            });
        } catch (error) {
            console.error('Error al cambiar datos:', error);
            res.status(500).json({ error: 'Error interno al guardar los cambios' });
        }
    }
};

module.exports = cambiarDatosController;