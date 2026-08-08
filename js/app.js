'use strict';

/**
 * GuitarLA - Aplicación Principal
 * Manejo de catálogo de productos y carrito de compras
 * 
 * Utiliza manipulación segura del DOM con document.createElement()
 * Los datos provienen del array global `db` definido en data/db.js
 */

// ═══════════════════════════════════════════════
//  ESTADO DEL CARRITO
// ═══════════════════════════════════════════════

/** @type {Array<{id: number, name: string, image: string, price: number, quantity: number}>} */
let carrito = [];

// ═══════════════════════════════════════════════
//  REFERENCIAS AL DOM
// ═══════════════════════════════════════════════

const productosGrid = document.getElementById('productos-grid');
const cartIcon = document.getElementById('cart-icon');
const cartDropdown = document.getElementById('cart-dropdown');
const cartOverlay = document.getElementById('cart-overlay');
const cartClose = document.getElementById('cart-close');
const cartItemsContainer = document.getElementById('cart-items');
const cartBadge = document.getElementById('cart-badge');
const cartTotalEl = document.getElementById('cart-total');
const cartEmpty = document.getElementById('cart-empty');
const toastEl = document.getElementById('toast');

// ═══════════════════════════════════════════════
//  UTILIDADES DOM
// ═══════════════════════════════════════════════

/**
 * Crea un elemento HTML con atributos, clases y texto opcionales
 * @param {string} tag - Nombre del elemento HTML
 * @param {Object} [opciones] - Opciones de configuración
 * @param {string|string[]} [opciones.clase] - Clase(s) CSS
 * @param {string} [opciones.texto] - Contenido textual
 * @param {Object} [opciones.atributos] - Atributos HTML adicionales
 * @returns {HTMLElement}
 */
const crearElemento = (tag, opciones = {}) => {
    const el = document.createElement(tag);

    if (opciones.clase) {
        const clases = Array.isArray(opciones.clase) ? opciones.clase : [opciones.clase];
        clases.forEach(c => el.classList.add(c));
    }

    if (opciones.texto !== undefined) {
        el.textContent = opciones.texto;
    }

    if (opciones.atributos) {
        Object.entries(opciones.atributos).forEach(([key, value]) => {
            el.setAttribute(key, value);
        });
    }

    return el;
};

/**
 * Elimina todos los nodos hijos de un elemento
 * @param {HTMLElement} contenedor
 */
const limpiarContenedor = (contenedor) => {
    while (contenedor.firstChild) {
        contenedor.removeChild(contenedor.firstChild);
    }
};

// ═══════════════════════════════════════════════
//  RENDERIZAR CATÁLOGO DE PRODUCTOS
// ═══════════════════════════════════════════════

/**
 * Renderiza todos los productos del catálogo en el grid
 * Genera tarjetas dinámicamente usando document.createElement()
 * a partir del array global `db` definido en data/db.js
 */
const renderProductos = () => {
    if (!productosGrid || typeof db === 'undefined') return;

    // Limpiar el grid antes de renderizar
    limpiarContenedor(productosGrid);

    db.forEach(guitarra => {
        // ── Crear tarjeta (article) ──
        const articulo = crearElemento('article', {
            clase: 'producto',
            atributos: { 'data-id': guitarra.id }
        });

        // ── Contenedor de imagen ──
        const divImagen = crearElemento('div', { clase: 'producto__imagen' });
        const img = crearElemento('img', {
            atributos: {
                src: `img/${guitarra.image}.jpg`,
                alt: `Guitarra ${guitarra.name}`,
                loading: 'lazy'
            }
        });
        divImagen.appendChild(img);

        // ── Información del producto ──
        const divInfo = crearElemento('div', { clase: 'producto__info' });

        const nombre = crearElemento('h3', {
            clase: 'producto__nombre',
            texto: guitarra.name
        });

        const descripcion = crearElemento('p', {
            clase: 'producto__descripcion',
            texto: guitarra.description
        });

        // ── Footer: precio + botón ──
        const divFooter = crearElemento('div', { clase: 'producto__footer' });

        const precio = crearElemento('p', {
            clase: 'producto__precio',
            texto: `$${guitarra.price}`
        });

        const boton = crearElemento('button', {
            clase: 'producto__btn',
            texto: 'Agregar al Carrito',
            atributos: { 'data-id': guitarra.id }
        });

        // Event listener para agregar al carrito
        boton.addEventListener('click', () => {
            agregarAlCarrito(guitarra.id);
        });

        // ── Ensamblar tarjeta ──
        divFooter.appendChild(precio);
        divFooter.appendChild(boton);

        divInfo.appendChild(nombre);
        divInfo.appendChild(descripcion);
        divInfo.appendChild(divFooter);

        articulo.appendChild(divImagen);
        articulo.appendChild(divInfo);

        // ── Insertar en el grid ──
        productosGrid.appendChild(articulo);
    });
};

// ═══════════════════════════════════════════════
//  FUNCIONES DEL CARRITO
// ═══════════════════════════════════════════════

/**
 * Agrega un producto al carrito o incrementa su cantidad si ya existe
 * @param {number} guitarraId - ID del producto a agregar
 */
const agregarAlCarrito = (guitarraId) => {
    // Buscar el producto en la base de datos
    const guitarra = db.find(g => g.id === guitarraId);
    if (!guitarra) return;

    // Verificar si ya existe en el carrito
    const itemExistente = carrito.find(item => item.id === guitarraId);

    if (itemExistente) {
        // Si existe, incrementar cantidad (NO duplicar)
        itemExistente.quantity++;
    } else {
        // Si no existe, agregarlo con quantity = 1
        carrito.push({
            id: guitarra.id,
            name: guitarra.name,
            image: guitarra.image,
            price: guitarra.price,
            quantity: 1
        });
    }

    renderCarrito();
    actualizarContadorCarrito();
    showToast();
};

/**
 * Incrementa la cantidad de un producto en el carrito
 * @param {number} guitarraId - ID del producto
 */
const actualizarCantidad = (guitarraId, operacion) => {
    const item = carrito.find(i => i.id === guitarraId);
    if (!item) return;

    if (operacion === 'incrementar') {
        item.quantity++;
    } else if (operacion === 'decrementar') {
        if (item.quantity > 1) {
            item.quantity--;
        } else {
            // Eliminar del carrito si la cantidad llega a 0
            eliminarProducto(guitarraId);
            return;
        }
    }

    renderCarrito();
    actualizarContadorCarrito();
};

/**
 * Elimina completamente un producto del carrito
 * @param {number} guitarraId - ID del producto a eliminar
 */
const eliminarProducto = (guitarraId) => {
    carrito = carrito.filter(item => item.id !== guitarraId);
    renderCarrito();
    actualizarContadorCarrito();
};

// ═══════════════════════════════════════════════
//  CALCULAR TOTAL
// ═══════════════════════════════════════════════

/**
 * Calcula el total a pagar sumando precio × cantidad de cada producto
 * @returns {number} Total calculado
 */
const calcularTotal = () => {
    return carrito.reduce((suma, item) => suma + (item.price * item.quantity), 0);
};

// ═══════════════════════════════════════════════
//  ACTUALIZAR CONTADOR DEL CARRITO (BADGE)
// ═══════════════════════════════════════════════

/**
 * Actualiza el badge del carrito con el total de artículos
 * Suma todas las cantidades, no solo productos distintos
 */
const actualizarContadorCarrito = () => {
    const totalArticulos = carrito.reduce((suma, item) => suma + item.quantity, 0);

    if (totalArticulos > 0) {
        cartBadge.textContent = totalArticulos;
        cartBadge.classList.remove('hidden');
    } else {
        cartBadge.classList.add('hidden');
    }
};

// ═══════════════════════════════════════════════
//  RENDERIZAR CARRITO
// ═══════════════════════════════════════════════

/**
 * Renderiza la interfaz del carrito usando document.createElement()
 * Muestra cada producto con imagen, nombre, precio, controles +/- y cantidad
 * Calcula y muestra el total dinámicamente
 */
const renderCarrito = () => {
    // Limpiar contenedor de items
    limpiarContenedor(cartItemsContainer);

    if (carrito.length === 0) {
        // Mostrar mensaje de carrito vacío
        cartEmpty.classList.remove('hidden');
        cartItemsContainer.appendChild(cartEmpty);
        cartTotalEl.textContent = '$0';
        return;
    }

    // Ocultar mensaje de vacío
    cartEmpty.classList.add('hidden');

    // Crear cada item del carrito con createElement
    carrito.forEach(item => {
        // ── Contenedor del item ──
        const divItem = crearElemento('div', {
            clase: 'cart-item',
            atributos: { 'data-id': item.id }
        });

        // ── Imagen del producto ──
        const imgItem = crearElemento('img', {
            atributos: {
                src: `img/${item.image}.jpg`,
                alt: item.name
            }
        });

        // ── Detalles del producto ──
        const divDetalles = crearElemento('div', { clase: 'cart-item__details' });

        const nombreItem = crearElemento('h4', {
            clase: 'cart-item__name',
            texto: item.name
        });

        const precioItem = crearElemento('p', {
            clase: 'cart-item__price',
            texto: `$${item.price}`
        });

        // ── Controles de cantidad ──
        const divCantidad = crearElemento('div', { clase: 'cart-item__quantity' });

        // Botón decrementar (−)
        const btnDecrementar = crearElemento('button', {
            clase: 'cart-item__btn-decrease',
            texto: '−',
            atributos: {
                'data-id': item.id,
                'aria-label': 'Disminuir cantidad'
            }
        });
        btnDecrementar.addEventListener('click', () => {
            actualizarCantidad(item.id, 'decrementar');
        });

        // Cantidad actual
        const spanCantidad = crearElemento('span', {
            texto: String(item.quantity)
        });

        // Botón incrementar (+)
        const btnIncrementar = crearElemento('button', {
            clase: 'cart-item__btn-increase',
            texto: '+',
            atributos: {
                'data-id': item.id,
                'aria-label': 'Aumentar cantidad'
            }
        });
        btnIncrementar.addEventListener('click', () => {
            actualizarCantidad(item.id, 'incrementar');
        });

        // ── Ensamblar controles de cantidad ──
        divCantidad.appendChild(btnDecrementar);
        divCantidad.appendChild(spanCantidad);
        divCantidad.appendChild(btnIncrementar);

        // ── Ensamblar detalles ──
        divDetalles.appendChild(nombreItem);
        divDetalles.appendChild(precioItem);
        divDetalles.appendChild(divCantidad);

        // ── Ensamblar item ──
        divItem.appendChild(imgItem);
        divItem.appendChild(divDetalles);

        // ── Insertar en el contenedor ──
        cartItemsContainer.appendChild(divItem);
    });

    // ── Actualizar total ──
    const total = calcularTotal();
    cartTotalEl.textContent = `$${total}`;
};

// ═══════════════════════════════════════════════
//  FUNCIONES DE UI
// ═══════════════════════════════════════════════

/**
 * Abre el panel lateral del carrito
 */
const openCart = () => {
    cartDropdown.classList.add('active');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
};

/**
 * Cierra el panel lateral del carrito
 */
const closeCartPanel = () => {
    cartDropdown.classList.remove('active');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
};

/**
 * Muestra una notificación toast temporalmente
 */
let toastTimeout = null;
const showToast = () => {
    // Limpiar timeout previo si existe
    if (toastTimeout) {
        clearTimeout(toastTimeout);
    }

    toastEl.classList.add('active');

    toastTimeout = setTimeout(() => {
        toastEl.classList.remove('active');
        toastTimeout = null;
    }, 2500);
};

// ═══════════════════════════════════════════════
//  EVENT LISTENERS
// ═══════════════════════════════════════════════

// Abrir carrito
cartIcon.addEventListener('click', openCart);

// Cerrar carrito con botón X
cartClose.addEventListener('click', closeCartPanel);

// Cerrar carrito al hacer clic en el overlay
cartOverlay.addEventListener('click', closeCartPanel);

// Cerrar carrito con tecla Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeCartPanel();
    }
});

// ═══════════════════════════════════════════════
//  INICIALIZACIÓN
// ═══════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    renderProductos();
    renderCarrito();
    actualizarContadorCarrito();
});
