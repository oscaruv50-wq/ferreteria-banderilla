/* ============================================
   FERRETERÍA BANDERILLA — carrito.js
   ============================================ */

const WHATSAPP_NUMERO = "522288112579";

// ── Estado del carrito (persiste en localStorage) ──
let carrito = JSON.parse(localStorage.getItem("carrito_ferreteria") || "{}");

// ── Catálogo de productos ──
let productos = [];

// ── Paginación y búsqueda ──
const POR_PAGINA = 24;
let paginaActual = 1;
let productosFiltrados = [];

// ============================================
// GUARDAR CARRITO EN LOCALSTORAGE
// ============================================

function guardarCarrito() {
    localStorage.setItem("carrito_ferreteria", JSON.stringify(carrito));
}

// ============================================
// CARGA DE PRODUCTOS DESDE JSON
// ============================================

fetch('data/productos.json')
    .then(res => res.json())
    .then(data => {
        productos = data;
        aplicarBusqueda();
        // Avisar a producto.js que los datos ya están listos
        document.dispatchEvent(new CustomEvent('productosListos'));
    })
    .catch(err => {
        console.error('Error cargando productos.json:', err);
        const grid = document.getElementById('grid-productos');
        if (grid) grid.innerHTML = '<p style="color:#a0aec0; text-align:center; padding:40px; grid-column:1/-1;">Error cargando productos.</p>';
    });

// ============================================
// BUSCADOR
// ============================================

// Quita acentos y mayúsculas: "Tubería" → "tuberia"
function normalizar(texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Palabras que no ayudan a buscar
const PALABRAS_VACIAS = ['de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'y', 'en'];

// Busca por palabras sueltas, en cualquier orden, y acepta plurales
function buscarProductos(texto) {
    const todas = normalizar(texto).split(/\s+/).filter(Boolean);
    const utiles = todas.filter(p => !PALABRAS_VACIAS.includes(p));
    const palabras = utiles.length > 0 ? utiles : todas;
    if (palabras.length === 0) return [...productos];

    // "brocas" → también "broca"; "conectores" → también "conector"
    const variantes = palabras.map(p => {
        const v = [p];
        if (p.length > 3 && p.endsWith('s')) v.push(p.slice(0, -1));
        if (p.length > 5 && p.endsWith('es')) v.push(p.slice(0, -2));
        return v;
    });

    const resultados = [];
    productos.forEach(p => {
        const nombre = ' ' + normalizar(p.nombre);
        const todo = nombre + ' ' + normalizar(p.categoria) + ' ' + normalizar(p.sku);
        if (!variantes.every(v => v.some(x => todo.includes(x)))) return;

        // Primero los que empiezan con lo buscado, luego palabra completa, luego el resto
        let orden = 2;
        if (variantes.every(v => v.some(x => todo.includes(' ' + x)))) orden = 1;
        if (orden === 1 && variantes[0].some(x => nombre.startsWith(' ' + x))) orden = 0;
        resultados.push({ p, orden });
    });

    return resultados.sort((a, b) => a.orden - b.orden).map(r => r.p);
}

function aplicarBusqueda() {
    const input = document.getElementById('buscador');
    productosFiltrados = buscarProductos(input ? input.value : '');
    paginaActual = 1;
    renderizarCatalogo();
    renderizarPaginacion();
}

function iniciarBuscador() {
    const input = document.getElementById('buscador');
    if (input) input.addEventListener('input', aplicarBusqueda);
}

// ============================================
// RENDERIZADO DEL CATÁLOGO
// ============================================

function renderizarCatalogo(hacerScroll = false) {
    const grid = document.getElementById('grid-productos');
    if (!grid) return;

    const inicio = (paginaActual - 1) * POR_PAGINA;
    const pagina = productosFiltrados.slice(inicio, inicio + POR_PAGINA);

    if (pagina.length === 0) {
        grid.innerHTML = '<p style="color:#a0aec0; text-align:center; padding:40px; grid-column:1/-1;">No se encontraron productos.</p>';
        return;
    }

    grid.innerHTML = pagina.map(p => `
        <div class="tarjeta-producto">
            <a href="producto.html?id=${p.id}" class="imagen-producto">
                <img src="${p.imagen || 'placeholder.png'}" alt="${p.nombre}" class="foto-catalogo"
                     onerror="this.style.display='none'">
            </a>
            <h3>${p.nombre}</h3>
            <p class="descripcion">${p.descripcion || 'Sin descripción disponible.'}</p>
            <div class="precio">$${p.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</div>
            <div class="tarjeta-acciones">
                <a href="producto.html?id=${p.id}" class="btn-ver-detalle">Ver detalle</a>
                <button class="btn-cotizar" id="btn-${p.id}" onclick="agregarAlCarrito(${p.id})">
                    + Carrito
                </button>
            </div>
        </div>
    `).join('');

    if (hacerScroll) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================
// PAGINACIÓN
// ============================================

function renderizarPaginacion() {
    const contenedor = document.getElementById('paginacion');
    if (!contenedor) return;

    const totalPaginas = Math.ceil(productosFiltrados.length / POR_PAGINA);
    if (totalPaginas <= 1) { contenedor.innerHTML = ''; return; }

    const inicio = (paginaActual - 1) * POR_PAGINA + 1;
    const fin = Math.min(paginaActual * POR_PAGINA, productosFiltrados.length);
    const info = `<span class="pag-info">Mostrando ${inicio}–${fin} de ${productosFiltrados.length} productos</span>`;

    let rangoInicio = Math.max(1, paginaActual - 2);
    let rangoFin = Math.min(totalPaginas, rangoInicio + 4);
    if (rangoFin - rangoInicio < 4) rangoInicio = Math.max(1, rangoFin - 4);

    const numeros = [];
    for (let i = rangoInicio; i <= rangoFin; i++) numeros.push(i);

    const primera = rangoInicio > 1 ? `<button class="pag-btn" onclick="irAPagina(1)">1</button><span class="pag-puntos">…</span>` : '';
    const ultima = rangoFin < totalPaginas ? `<span class="pag-puntos">…</span><button class="pag-btn" onclick="irAPagina(${totalPaginas})">${totalPaginas}</button>` : '';

    contenedor.innerHTML = `
        ${info}
        <div class="pag-botones">
            <button class="pag-btn" onclick="irAPagina(${paginaActual - 1})" ${paginaActual === 1 ? 'disabled' : ''}>‹</button>
            ${primera}
            ${numeros.map(n => `<button class="pag-btn ${n === paginaActual ? 'activo' : ''}" onclick="irAPagina(${n})">${n}</button>`).join('')}
            ${ultima}
            <button class="pag-btn" onclick="irAPagina(${paginaActual + 1})" ${paginaActual === totalPaginas ? 'disabled' : ''}>›</button>
        </div>
    `;
}

function irAPagina(n) {
    const totalPaginas = Math.ceil(productosFiltrados.length / POR_PAGINA);
    if (n < 1 || n > totalPaginas) return;
    paginaActual = n;
    renderizarCatalogo(true);
    renderizarPaginacion();
}

// ============================================
// LÓGICA DEL CARRITO
// ============================================

function agregarAlCarrito(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto) return;

    if (carrito[id]) {
        carrito[id].cantidad += 1;
    } else {
        carrito[id] = { ...producto, cantidad: 1 };
    }

    guardarCarrito();
    actualizarUI();
    mostrarToast(`${producto.nombre} agregado`);

    const btn = document.getElementById('btn-' + id);
    if (btn) {
        btn.textContent = '✓ Agregado';
        btn.classList.add('agregado');
        setTimeout(() => {
            btn.textContent = '+ Carrito';
            btn.classList.remove('agregado');
        }, 1200);
    }
}

function cambiarCantidad(id, delta) {
    if (!carrito[id]) return;
    carrito[id].cantidad += delta;
    if (carrito[id].cantidad <= 0) delete carrito[id];
    guardarCarrito();
    actualizarUI();
}

function eliminarItem(id) {
    delete carrito[id];
    guardarCarrito();
    actualizarUI();
}

function vaciarCarrito() {
    carrito = {};
    guardarCarrito();
    actualizarUI();
}

// ============================================
// ACTUALIZACIÓN DE LA INTERFAZ
// ============================================

function actualizarUI() {
    const items = Object.values(carrito);
    const totalArticulos = items.reduce((sum, i) => sum + i.cantidad, 0);
    const totalPrecio = items.reduce((sum, i) => sum + i.precio * i.cantidad, 0);

    const badge = document.getElementById('carrito-badge');
    if (badge) {
        badge.textContent = totalArticulos;
        badge.classList.add('bump');
        setTimeout(() => badge.classList.remove('bump'), 200);
    }

    const contenedor = document.getElementById('carrito-items');
    const footer = document.getElementById('carrito-footer');
    if (!contenedor) return;

    if (items.length === 0) {
        contenedor.innerHTML = '<p class="carrito-vacio">Tu carrito está vacío.<br>Agrega productos del catálogo.</p>';
        if (footer) footer.style.display = 'none';
    } else {
        contenedor.innerHTML = items.map(item => `
            <div class="carrito-item">
                <div class="carrito-item-info">
                    <div class="carrito-item-nombre">${item.nombre}</div>
                    <div class="carrito-item-subtotal">
                        ${item.cantidad} × $${item.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        = <strong>$${(item.precio * item.cantidad).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</strong>
                    </div>
                </div>
                <div class="qty-ctrl">
                    <button class="qty-btn" onclick="cambiarCantidad(${item.id}, -1)" aria-label="Quitar uno">−</button>
                    <span class="qty-numero">${item.cantidad}</span>
                    <button class="qty-btn" onclick="cambiarCantidad(${item.id}, 1)" aria-label="Agregar uno">+</button>
                </div>
                <button class="btn-eliminar" onclick="eliminarItem(${item.id})" aria-label="Eliminar">✕</button>
            </div>
        `).join('');

        if (footer) {
            footer.style.display = 'block';
            const totalEl = document.getElementById('carrito-total');
            if (totalEl) totalEl.textContent = '$' + totalPrecio.toLocaleString('es-MX', { minimumFractionDigits: 2 });
        }
    }
}

// ============================================
// PANEL DEL CARRITO
// ============================================

function toggleCarrito() {
    const panel = document.getElementById('carrito-panel');
    const overlay = document.getElementById('carrito-overlay');
    if (!panel) return;
    const abierto = panel.classList.contains('abierto');
    panel.classList.toggle('abierto', !abierto);
    overlay.classList.toggle('visible', !abierto);
}

// ============================================
// TOAST
// ============================================

let toastTimer = null;

function mostrarToast(mensaje) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2000);
}

// ============================================
// GENERAR PEDIDO
// ============================================

function generarPedido() {
    const items = Object.values(carrito);
    if (!items.length) return;

    const total = items.reduce((sum, i) => sum + i.precio * i.cantidad, 0);
    const filas = items.map(i => `
        <tr>
            <td>${i.nombre}</td>
            <td style="text-align:center;">${i.cantidad}</td>
            <td>$${(i.precio * i.cantidad).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</td>
        </tr>
    `).join('');

    document.getElementById('modal-body').innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Producto</th>
                    <th style="text-align:center;">Cant.</th>
                    <th style="text-align:right;">Subtotal</th>
                </tr>
            </thead>
            <tbody>${filas}</tbody>
        </table>
        <div class="modal-total">
            <span class="modal-total-label">Total</span>
            <span class="modal-total-valor">$${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
        </div>
        <p style="color:#a0aec0; font-size:0.82rem; margin-top:16px;">
            Pago en efectivo en tienda. Presenta este resumen al llegar.
        </p>
    `;

    document.getElementById('modal-overlay').style.display = 'flex';
    document.getElementById('carrito-panel').classList.remove('abierto');
    document.getElementById('carrito-overlay').classList.remove('visible');
}

function cerrarModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

// ============================================
// WHATSAPP
// ============================================

function compartirWhatsApp() {
    const items = Object.values(carrito);
    if (!items.length) return;

    const total = items.reduce((sum, i) => sum + i.precio * i.cantidad, 0);
    const fecha = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
    const lineas = items.map(i =>
        `• ${i.nombre} x${i.cantidad} = $${(i.precio * i.cantidad).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
    ).join('\n');

    const mensaje =
        `*Pedido - Ferretería Banderilla*\n` +
        `Fecha: ${fecha}\n\n` +
        `${lineas}\n\n` +
        `*Total: $${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}*\n\n` +
        `Pago en efectivo en tienda.`;

    window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`, '_blank');
}

// ============================================
// INICIALIZAR
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    iniciarBuscador();
    actualizarUI();
});