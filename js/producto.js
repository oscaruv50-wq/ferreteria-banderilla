/* ============================================
   FERRETERÍA BANDERILLA — producto.js
   ============================================ */

let cantidadSeleccionada = 1;

function obtenerIdDeURL() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id === null || id === '') return null;
    return parseInt(id);
}

function cargarProducto() {
    const id = obtenerIdDeURL();
    if (id === null || isNaN(id)) {
        document.getElementById('det-nombre').textContent = 'Producto no encontrado';
        return;
    }

    // Reintentar hasta que productos[] esté lleno por carrito.js
    let intentos = 0;
    const intervalo = setInterval(() => {
        intentos++;
        if (typeof productos !== 'undefined' && productos.length > 0) {
            clearInterval(intervalo);
            const producto = productos.find(p => p.id === id);
            if (!producto) {
                document.getElementById('det-nombre').textContent = 'Producto no encontrado';
                return;
            }
            mostrarProducto(producto);
        } else if (intentos > 50) {
            clearInterval(intervalo);
            document.getElementById('det-nombre').textContent = 'Error cargando producto';
        }
    }, 100);
}

function mostrarProducto(producto) {
    // Breadcrumb
    document.getElementById('bc-categoria').textContent = producto.categoria || 'Herramientas';
    document.getElementById('bc-nombre').textContent = producto.nombre;

    // Título
    document.title = producto.nombre + ' — Ferretería Banderilla';

    // Galería de imágenes
    const imagenes = producto.imagenes && producto.imagenes.length > 0
        ? producto.imagenes
        : (producto.imagen ? [producto.imagen] : []);

    if (imagenes.length > 0) {
        cambiarImagenPrincipal(imagenes[0], 0);
        const contenedorMiniaturas = document.getElementById('galeria-miniaturas');
        if (imagenes.length > 1) {
            contenedorMiniaturas.innerHTML = imagenes.map((ruta, i) => `
                <div class="miniatura ${i === 0 ? 'activa' : ''}"
                     onclick="cambiarImagenPrincipal('${ruta}', ${i})"
                     id="miniatura-${i}">
                    <img src="${ruta}" alt="Vista ${i + 1}"
                         onerror="this.parentElement.style.display='none'">
                </div>
            `).join('');
        } else {
            contenedorMiniaturas.innerHTML = '';
        }
    }

    // Datos principales
    document.getElementById('det-categoria').textContent = producto.categoria || 'Herramienta';
    document.getElementById('det-nombre').textContent = producto.nombre;
    document.getElementById('det-sku').textContent = 'SKU: ' + (producto.sku || 'N/A');
    document.getElementById('det-precio').textContent =
        '$' + producto.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 });

    // Especificaciones
    const tabla = document.getElementById('det-specs');
    if (producto.specs && producto.specs.length > 0) {
        tabla.innerHTML = producto.specs
            .map(([clave, valor]) => `<tr><td>${clave}</td><td>${valor}</td></tr>`)
            .join('');
    } else {
        tabla.innerHTML = '<tr><td colspan="2" style="color:#a0aec0;">Sin especificaciones disponibles.</td></tr>';
    }
}

function cambiarImagenPrincipal(ruta, indice) {
    const img = document.getElementById('img-producto');
    const placeholder = document.getElementById('img-placeholder');

    img.style.opacity = '0';
    img.src = ruta;
    img.onload = () => {
        img.classList.add('visible');
        placeholder.style.display = 'none';
        img.style.opacity = '1';
    };
    img.onerror = () => {
        img.style.display = 'none';
        placeholder.style.display = 'block';
    };

    document.querySelectorAll('.miniatura').forEach(m => m.classList.remove('activa'));
    const mini = document.getElementById('miniatura-' + indice);
    if (mini) mini.classList.add('activa');
}

function cambiarCantidadDetalle(delta) {
    cantidadSeleccionada = Math.max(1, cantidadSeleccionada + delta);
    document.getElementById('det-cantidad').textContent = cantidadSeleccionada;
}

function agregarAlCarrito() {
    const id = obtenerIdDeURL();
    if (!id) return;
    const producto = productos.find(p => p.id === id);
    if (!producto) return;

    if (carrito[id]) {
        carrito[id].cantidad += cantidadSeleccionada;
    } else {
        carrito[id] = { ...producto, cantidad: cantidadSeleccionada };
    }

    guardarCarrito();
    actualizarUI();
    mostrarToast(`${cantidadSeleccionada > 1 ? cantidadSeleccionada + 'x ' : ''}${producto.nombre} agregado`);

    const btn = document.getElementById('btn-agregar');
    if (btn) {
        btn.textContent = '✓ Agregado al carrito';
        btn.classList.add('agregado');
        setTimeout(() => {
            btn.textContent = 'Agregar al carrito';
            btn.classList.remove('agregado');
        }, 1500);
    }
}

document.addEventListener('DOMContentLoaded', cargarProducto);