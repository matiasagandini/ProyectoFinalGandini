const STORAGE_CART = "ostoich_cart";
const STORAGE_USER = "ostoich_user";
const STORAGE_ORDERS = "ostoich_orders";

const WHATSAPP_OWNER = "1151213145";

let servicios = [];
let carrito = [];

const $ = (sel) => document.querySelector(sel);

const ui = {
    catalogo: $("#catalogo"),
    carritoBody: $("#carrito-body"),
    totales: $("#totales"),
    badge: $("#badge-count"),

    search: $("#search"),
    categoria: $("#categoria"),
    orden: $("#orden"),

    btnVaciar: $("#btn-vaciar"),
    formCheckout: $("#form-checkout"),
    btnWsp: $("#btn-wsp"),

    nombre: $("#nombre"),
    telefono: $("#telefono"),
    fecha: $("#fecha"),
    hora: $("#hora"),

    errNombre: $("#err-nombre"),
    errTelefono: $("#err-telefono"),
    errFecha: $("#err-fecha"),
    errHora: $("#err-hora"),
};

// ====== sstorage ====== //
function guardarCarrito() {
    localStorage.setItem(STORAGE_CART, JSON.stringify(carrito));
}

function cargarCarrito() {
    const data = localStorage.getItem(STORAGE_CART);
    if (!data) return;
    try {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) carrito = parsed;
    } catch {
        carrito = [];
    }
}

function guardarUsuario() {
    const user = {
        nombre: ui.nombre.value.trim(),
        telefono: ui.telefono.value.trim(),
        fecha: ui.fecha.value,
        hora: ui.hora.value,
    };
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
}

function precargarUsuario() {
    const data = localStorage.getItem(STORAGE_USER);
    if (!data) {
        ui.nombre.value = "Matías";
        ui.telefono.value = "11";
        return;
    }

    try {
        const user = JSON.parse(data);
        ui.nombre.value = user.nombre || "Matías";
        ui.telefono.value = user.telefono || "11";
        ui.fecha.value = user.fecha || "";
        ui.hora.value = user.hora || "";
    } catch {
        ui.nombre.value = "Matías";
        ui.telefono.value = "11";
    }
}

function guardarOrden(orden) {
    const data = localStorage.getItem(STORAGE_ORDERS);
    let orders = [];
    try {
        orders = data ? JSON.parse(data) : [];
        if (!Array.isArray(orders)) orders = [];
    } catch {
        orders = [];
    }
    orders.push(orden);
    localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
}

// ====== datos JSON ====== //
async function cargarServicios() {
    const res = await fetch("data/servicios.json");
    if (!res.ok) throw new Error("No se pudieron cargar los servicios.");
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("JSON inválido.");
    servicios = data;
}

// ====== utilidades ====== //
function formatMoney(n) {
    return `$${n}`;
}

function getServicioById(id) {
    return servicios.find((s) => s.id === id) || null;
}

function limpiarErroresCheckout() {
    ui.errNombre.textContent = "";
    ui.errTelefono.textContent = "";
    ui.errFecha.textContent = "";
    ui.errHora.textContent = "";
}

function validarCheckout() {
    limpiarErroresCheckout();

    let ok = true;
    const nombre = ui.nombre.value.trim();
    const telefono = ui.telefono.value.trim();
    const fecha = ui.fecha.value;
    const hora = ui.hora.value;

    if (!nombre) {
        ui.errNombre.textContent = "Ingresá tu nombre.";
        ok = false;
    }
    if (!telefono || telefono.length < 6) {
        ui.errTelefono.textContent = "Ingresá un teléfono válido.";
        ok = false;
    }
    if (!fecha) {
        ui.errFecha.textContent = "Elegí una fecha.";
        ok = false;
    }
    if (!hora) {
        ui.errHora.textContent = "Elegí un horario.";
        ok = false;
    }
    if (carrito.length === 0) {
        ok = false;
        Swal.fire({
            icon: "warning",
            title: "Tu carrito está vacío",
            text: "Agregá al menos un servicio para continuar.",
            confirmButtonText: "Entendido",
        });
    }

    return ok;
}

function calcularTotales() {
    let total = 0;
    carrito.forEach((item) => {
        total += item.precio * item.cantidad;
    });

    const descuento = total >= 30000 ? total * 0.10 : 0;
    const totalFinal = total - descuento;

    return { total, descuento, totalFinal };
}

function actualizarBadge() {
    const count = carrito.reduce((acc, it) => acc + it.cantidad, 0);
    ui.badge.textContent = String(count);
}

// ====== render ====== //
function renderCategorias() {
    const cats = ["Todas", ...new Set(servicios.map((s) => s.categoria))];
    ui.categoria.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join("");
}

function filtrarYOrdenarServicios() {
    const q = ui.search.value.trim().toLowerCase();
    const cat = ui.categoria.value;
    const orden = ui.orden.value;

    let lista = [...servicios];

    if (cat !== "Todas") {
        lista = lista.filter((s) => s.categoria === cat);
    }

    if (q) {
        lista = lista.filter((s) => s.nombre.toLowerCase().includes(q));
    }

    if (orden === "precio-asc") lista.sort((a, b) => a.precio - b.precio);
    if (orden === "precio-desc") lista.sort((a, b) => b.precio - a.precio);

    return lista;
}

function renderCatalogo() {
    const lista = filtrarYOrdenarServicios();

    ui.catalogo.innerHTML = lista.map((s) => {
        return `
        <article class="product">
        <span class="chip">${s.categoria} · ${s.duracion} min</span>
        <h3>${s.nombre}</h3>
        <p class="muted">Servicio profesional en ${s.duracion} minutos.</p>

        <div class="priceRow">
        <span class="price">${formatMoney(s.precio)}</span>
        <button class="btn" data-add="${s.id}" type="button">Agregar</button>
        </div>
        </article>
    `;
    }).join("");
}

function renderCarrito() {
    if (carrito.length === 0) {
        ui.carritoBody.innerHTML = `
    <tr>
        <td colspan="5" class="muted">No agregaste servicios todavía.</td>
    </tr>
    `;
        ui.totales.innerHTML = "";
        actualizarBadge();
        return;
    }

    ui.carritoBody.innerHTML = carrito.map((item) => {
        const subtotal = item.precio * item.cantidad;
        return `
    <tr>
        <td>${item.nombre}</td>
        <td class="num">${formatMoney(item.precio)}</td>
        <td class="num">${item.cantidad}</td>
        <td class="num">${formatMoney(subtotal)}</td>
        <td class="num">
        <div class="actionsRow">
            <button class="smallBtn" data-act="minus" data-id="${item.id}" type="button">-</button>
            <button class="smallBtn" data-act="plus" data-id="${item.id}" type="button">+</button>
            <button class="smallBtn smallBtn--danger" data-act="remove" data-id="${item.id}" type="button">x</button>
        </div>
        </td>
    </tr>
    `;
    }).join("");

    const t = calcularTotales();
    ui.totales.innerHTML = `
    <div><strong>Total:</strong> ${formatMoney(t.total)}</div>
    <div><strong>Descuento:</strong> ${formatMoney(t.descuento)}</div>
    <div><strong>Total final:</strong> ${formatMoney(t.totalFinal)}</div>
    <div class="muted">
    ${t.total >= 30000
            ? "✔ Se aplicó 10% de descuento por superar $30.000"
            : "💡 Sumá servicios para llegar al descuento (≥ $30.000)"}
    </div>
`;

    actualizarBadge();
}

// ====== movs del carrito ====== //
function agregarAlCarrito(idServicio) {
    const servicio = getServicioById(idServicio);
    if (!servicio) return;

    const existente = carrito.find((it) => it.id === idServicio);

    if (existente) {
        existente.cantidad += 1;
    } else {
        carrito.push({
            id: servicio.id,
            nombre: servicio.nombre,
            precio: servicio.precio,
            cantidad: 1,
        });
    }

    guardarCarrito();
    renderCarrito();

    Swal.fire({
        icon: "success",
        title: "Agregado",
        text: `${servicio.nombre} se agregó al carrito.`,
        timer: 1100,
        showConfirmButton: false,
    });
}

function cambiarCantidad(idServicio, delta) {
    const item = carrito.find((it) => it.id === idServicio);
    if (!item) return;

    item.cantidad += delta;

    if (item.cantidad <= 0) {
        carrito = carrito.filter((it) => it.id !== idServicio);
    }

    guardarCarrito();
    renderCarrito();
}

async function vaciarCarrito() {
    if (carrito.length === 0) {
        Swal.fire({ icon: "info", title: "Carrito vacío", text: "No hay nada para vaciar." });
        return;
    }

    const result = await Swal.fire({
        icon: "question",
        title: "¿Vaciar carrito?",
        text: "Se eliminarán todos los servicios.",
        showCancelButton: true,
        confirmButtonText: "Sí, vaciar",
        cancelButtonText: "Cancelar",
    });

    if (result.isConfirmed) {
        carrito = [];
        guardarCarrito();
        renderCarrito();
        Swal.fire({ icon: "success", title: "Listo", text: "Carrito vaciado." });
    }
}

// ====== chekout ====== //
function crearOrden() {
    const t = calcularTotales();
    return {
        id: Date.now(),
        fechaCreacion: new Date().toISOString(),
        cliente: {
            nombre: ui.nombre.value.trim(),
            telefono: ui.telefono.value.trim(),
            fechaPreferida: ui.fecha.value,
            horaPreferida: ui.hora.value,
        },
        items: carrito.map((it) => ({ ...it })),
        totales: { ...t },
        estado: "pendiente",
    };
}

async function finalizarReserva(e) {
    e.preventDefault();

    if (!validarCheckout()) return;

    guardarUsuario();

    const orden = crearOrden();
    guardarOrden(orden);

    carrito = [];
    guardarCarrito();
    renderCarrito();

    await Swal.fire({
        icon: "success",
        title: "Reserva generada",
        html: `Tu reserva quedó registrada con ID <strong>${orden.id}</strong>.`,
        confirmButtonText: "OK",
    });
}

// ====== wsp ====== //
function generarMensajeWhatsApp() {
    if (!validarCheckout()) return;

    const orden = crearOrden();
    const { totalFinal, descuento } = orden.totales;

    let msg = `Hola! 👋 Quiero reservar en Ostoich Estética.\n\n`;
    msg += `Cliente: ${orden.cliente.nombre}\n`;
    msg += `Tel: ${orden.cliente.telefono}\n`;
    msg += `Fecha preferida: ${orden.cliente.fechaPreferida}\n`;
    msg += `Hora preferida: ${orden.cliente.horaPreferida}\n\n`;

    msg += `Servicios:\n`;
    orden.items.forEach((it) => {
        msg += `• ${it.nombre} x${it.cantidad} (${formatMoney(it.precio)} c/u)\n`;
    });

    msg += `\nTotal final: ${formatMoney(totalFinal)}\n`;
    if (descuento > 0) msg += `Incluye 10% de descuento\n`;

    msg += `\nGracias! 😊`;

    const url = `https://wa.me/${WHATSAPP_OWNER}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
}

// ====== eventos ====== //
function onCatalogoClick(e) {
    const btn = e.target.closest("button[data-add]");
    if (!btn) return;
    const id = Number(btn.dataset.add);
    if (Number.isNaN(id)) return;
    agregarAlCarrito(id);
}

function onCarritoClick(e) {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;

    const act = btn.dataset.act;
    const id = Number(btn.dataset.id);
    if (Number.isNaN(id)) return;

    if (act === "minus") cambiarCantidad(id, -1);
    if (act === "plus") cambiarCantidad(id, 1);
    if (act === "remove") cambiarCantidad(id, -9999);
}

function onFiltersChange() {
    renderCatalogo();
}

// ====== init ====== //
async function init() {
    try {
        await cargarServicios();
        cargarCarrito();
        precargarUsuario();

        renderCategorias();
        renderCatalogo();
        renderCarrito();

        ui.catalogo.addEventListener("click", onCatalogoClick);
        ui.carritoBody.addEventListener("click", onCarritoClick);

        ui.search.addEventListener("input", onFiltersChange);
        ui.categoria.addEventListener("change", onFiltersChange);
        ui.orden.addEventListener("change", onFiltersChange);

        ui.btnVaciar.addEventListener("click", vaciarCarrito);
        ui.formCheckout.addEventListener("submit", finalizarReserva);
        ui.btnWsp.addEventListener("click", generarMensajeWhatsApp);
    } catch {
        Swal.fire({
            icon: "error",
            title: "Error",
            text: "No se pudieron cargar los datos (JSON). Usá Live Server y verificá la ruta data/servicios.json.",
        });
    }
}

document.addEventListener("DOMContentLoaded", init);
