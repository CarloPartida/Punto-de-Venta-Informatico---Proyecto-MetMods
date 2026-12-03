const ModalAuditoria = (() => {
    const API = '/api/auditoria';
    let dialog = null;
    let caja = null;
    let paginaActual = 1;
    let totalPaginas = 1;

    async function inicializar() {
        dialog = document.getElementById('modal-auditoria-contenedor');
        caja = document.getElementById('modal-auditoria-caja');
        if (!dialog || !caja) return;

        const res = await fetch('../Reg Auditoria/index/RegA.html');
        if (res.ok) caja.innerHTML = await res.text();

        configurarEventos();
    }

    function configurarEventos() {
        // Abrir modal con el botón del menú de perfil (usamos 'true' para capturar el clic antes del stopPropagation de Perfil.js)
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('#btn-auditoria, #contenedor-perfil button');
            if (btn && (btn.id === 'btn-auditoria' || btn.textContent.trim() === 'Registro de Auditoría')) {
                const panelPerfil = document.getElementById('panel-perfil');
                if (panelPerfil) panelPerfil.style.display = 'none';
                abrir();
            }
        }, true);

        // Filtros instantáneos
        caja.querySelector('#filtro-aud-usuario')?.addEventListener('change', () => consultar(1));
        caja.querySelector('#filtro-aud-accion')?.addEventListener('change', () => consultar(1));

        // Limpiar filtros
        caja.querySelector('#btn-limpiar-filtros')?.addEventListener('click', () => {
            caja.querySelector('#filtro-aud-usuario').value = '';
            caja.querySelector('#filtro-aud-accion').value = '';
            consultar(1);
        });

        // Paginación
        caja.querySelector('#btn-aud-anterior')?.addEventListener('click', () => {
            if (paginaActual > 1) consultar(paginaActual - 1);
        });
        caja.querySelector('#btn-aud-siguiente')?.addEventListener('click', () => {
            if (paginaActual < totalPaginas) consultar(paginaActual + 1);
        });

        // Cerrar modal con el botón de cierre o haciendo clic fuera
        caja.querySelector('#btn-cerrar-auditoria')?.addEventListener('click', cerrar);
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) cerrar();
        });
    }

    function abrir() {
        if (!dialog) return;
        dialog.showModal();
        consultar(1);
    }

    function cerrar() {
        if (dialog) dialog.close();
    }

    async function consultar(pagina = 1) {
        const tbody = caja.querySelector('#tabla-auditoria-body');
        const estado = caja.querySelector('#estado-auditoria');
        const selUsuario = caja.querySelector('#filtro-aud-usuario');
        const selAccion = caja.querySelector('#filtro-aud-accion');
        const btnAnt = caja.querySelector('#btn-aud-anterior');
        const btnSig = caja.querySelector('#btn-aud-siguiente');
        const infoPag = caja.querySelector('#info-pag-auditoria');
        if (!tbody || !estado) return;

        estado.textContent = 'Cargando registros...';

        try {
            const params = new URLSearchParams({
                pagina,
                usuario: selUsuario.value,
                busqueda: selAccion.value
            });

            const res = await fetch(`${API}?${params}`);
            const datos = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(datos.error || 'Error al cargar auditoría');

            // Llenar select de usuarios conservando la selección actual
            const seleccionado = selUsuario.value;
            selUsuario.replaceChildren(
                new Option('Todos los usuarios', ''),
                ...datos.usuarios.map(u => new Option(u, u))
            );
            selUsuario.value = seleccionado;

            // Renderizar filas usando textContent para evitar inyección HTML
            tbody.replaceChildren(...datos.registros.map(r => {
                const tr = document.createElement('tr');
                const tdUsuario = document.createElement('td');
                tdUsuario.className = 'fw-semibold';
                tdUsuario.textContent = r.Modificado_Por;

                const tdAccion = document.createElement('td');
                tdAccion.textContent = r.Accion;

                const tdFecha = document.createElement('td');
                tdFecha.className = 'text-end text-secondary small';
                tdFecha.textContent = r.Fecha_Hora;

                tr.append(tdUsuario, tdAccion, tdFecha);
                return tr;
            }));

            paginaActual = datos.pagina;
            totalPaginas = datos.totalPaginas;
            infoPag.textContent = `Página ${paginaActual} de ${totalPaginas} (${datos.total} registros)`;
            btnAnt.disabled = paginaActual <= 1;
            btnSig.disabled = paginaActual >= totalPaginas;
            estado.textContent = datos.registros.length ? '' : 'No se encontraron registros con esos filtros.';
        } catch (err) {
            estado.textContent = err.message;
        }
    }

    return { inicializar, abrir, cerrar };
})();

document.addEventListener('DOMContentLoaded', () => ModalAuditoria.inicializar());