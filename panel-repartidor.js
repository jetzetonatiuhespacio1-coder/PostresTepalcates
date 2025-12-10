// Configuración de la API
const API_URL = "http://localhost:3000";

// ========================================
// VARIABLES GLOBALES
// ========================================

let repartidorID = null;
let nombreRepartidor = null;
let pedidosDisponibles = [];
let misPedidos = [];
let tabActual = "disponibles"; // 'disponibles' o 'mis-pedidos'

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  // Header
  nombreRepartidor: document.getElementById("nombreRepartidor"),
  btnCerrarSesion: document.getElementById("btnCerrarSesion"),

  // Tabs
  tabDisponibles: document.getElementById("tabDisponibles"),
  tabMisPedidos: document.getElementById("tabMisPedidos"),

  // Loading y errores
  loading: document.getElementById("loading"),
  errorGeneral: document.getElementById("errorGeneral"),
  errorMensaje: document.getElementById("errorMensaje"),

  // Sección Disponibles
  seccionDisponibles: document.getElementById("seccionDisponibles"),
  sinPedidosDisponibles: document.getElementById("sinPedidosDisponibles"),
  listaPedidosDisponibles: document.getElementById("listaPedidosDisponibles"),
  btnRefrescarDisponibles: document.getElementById("btnRefrescarDisponibles"),

  // Sección Mis Pedidos
  seccionMisPedidos: document.getElementById("seccionMisPedidos"),
  sinMisPedidos: document.getElementById("sinMisPedidos"),
  listaMisPedidos: document.getElementById("listaMisPedidos"),

  // Modal
  modalDetalles: document.getElementById("modalDetalles"),
  btnCerrarModal: document.getElementById("btnCerrarModal"),
  contenidoModal: document.getElementById("contenidoModal"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
  console.log("🚚 Iniciando Panel de Repartidor...");

  // Verificar sesión
  repartidorID = localStorage.getItem("usuarioID");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");
  nombreRepartidor = localStorage.getItem("nombreUsuario");

  if (!repartidorID || !sessionID || rol !== "REPARTIDOR") {
    console.log("⚠️ Acceso denegado - No es repartidor");
    alert("Acceso denegado. Debes iniciar sesión como repartidor.");
    window.location.href = "InicioSesion.html";
    return;
  }

  console.log("✅ Repartidor autenticado:", nombreRepartidor);

  // Mostrar nombre
  elementos.nombreRepartidor.textContent = nombreRepartidor;

  // Configurar event listeners
  configurarEventListeners();

  // Cargar pedidos disponibles
  await cargarPedidosDisponibles();

  // Ocultar loading
  elementos.loading.classList.add("hidden");
});

// ========================================
// CONFIGURAR EVENT LISTENERS
// ========================================

function configurarEventListeners() {
  // Tabs
  elementos.tabDisponibles.addEventListener("click", () =>
    cambiarTab("disponibles")
  );
  elementos.tabMisPedidos.addEventListener("click", () =>
    cambiarTab("mis-pedidos")
  );

  // Botón refrescar
  elementos.btnRefrescarDisponibles.addEventListener(
    "click",
    cargarPedidosDisponibles
  );

  // Cerrar sesión
  elementos.btnCerrarSesion.addEventListener("click", cerrarSesion);

  // Cerrar modal
  elementos.btnCerrarModal.addEventListener("click", cerrarModal);
  elementos.modalDetalles.addEventListener("click", (e) => {
    if (e.target === elementos.modalDetalles) {
      cerrarModal();
    }
  });
}

// ========================================
// CAMBIAR TAB
// ========================================

async function cambiarTab(tab) {
  console.log("📑 Cambiando a tab:", tab);

  tabActual = tab;

  if (tab === "disponibles") {
    // Activar tab disponibles
    elementos.tabDisponibles.classList.remove("tab-inactive");
    elementos.tabDisponibles.classList.add("tab-active");
    elementos.tabMisPedidos.classList.remove("tab-active");
    elementos.tabMisPedidos.classList.add("tab-inactive");

    // Mostrar sección
    elementos.seccionDisponibles.classList.remove("hidden");
    elementos.seccionMisPedidos.classList.add("hidden");

    // Cargar datos si es necesario
    if (pedidosDisponibles.length === 0) {
      await cargarPedidosDisponibles();
    }
  } else {
    // Activar tab mis pedidos
    elementos.tabMisPedidos.classList.remove("tab-inactive");
    elementos.tabMisPedidos.classList.add("tab-active");
    elementos.tabDisponibles.classList.remove("tab-active");
    elementos.tabDisponibles.classList.add("tab-inactive");

    // Mostrar sección
    elementos.seccionMisPedidos.classList.remove("hidden");
    elementos.seccionDisponibles.classList.add("hidden");

    // Cargar datos
    await cargarMisPedidos();
  }
}

// ========================================
// CARGAR PEDIDOS DISPONIBLES
// ========================================

async function cargarPedidosDisponibles() {
  console.log("📥 Cargando pedidos disponibles...");

  try {
    const response = await fetch(`${API_URL}/pedidos-disponibles`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message);
    }

    pedidosDisponibles = datos.pedidos;
    console.log(`✅ ${pedidosDisponibles.length} pedidos disponibles`);

    mostrarPedidosDisponibles();
  } catch (error) {
    console.error("❌ Error al cargar pedidos disponibles:", error);
    mostrarError("Error al cargar pedidos disponibles");
  }
}

// ========================================
// MOSTRAR PEDIDOS DISPONIBLES
// ========================================

function mostrarPedidosDisponibles() {
  elementos.listaPedidosDisponibles.innerHTML = "";

  if (pedidosDisponibles.length === 0) {
    elementos.sinPedidosDisponibles.classList.remove("hidden");
    elementos.listaPedidosDisponibles.classList.add("hidden");
    return;
  }

  elementos.sinPedidosDisponibles.classList.add("hidden");
  elementos.listaPedidosDisponibles.classList.remove("hidden");

  pedidosDisponibles.forEach((pedido) => {
    const card = crearCardDisponible(pedido);
    elementos.listaPedidosDisponibles.appendChild(card);
  });
}

// ========================================
// CREAR CARD DE PEDIDO DISPONIBLE
// ========================================

function crearCardDisponible(pedido) {
  const card = document.createElement("div");
  card.className =
    "bg-white rounded-xl shadow-lg hover:shadow-xl transition p-6";

  const fecha = new Date(pedido.fecha);
  const fechaFormateada = fecha.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });

  card.innerHTML = `
    <div class="flex items-start justify-between mb-4">
      <div>
        <span class="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
          NUEVO
        </span>
      </div>
      <div class="text-right">
        <p class="text-2xl font-bold text-blue-600">#${pedido.ventaID}</p>
        <p class="text-sm text-gray-500">${fechaFormateada} • ${pedido.hora}</p>
      </div>
    </div>

    <div class="mb-4">
      <p class="text-sm text-gray-500 mb-1">Cliente:</p>
      <p class="font-semibold text-gray-800 text-lg">${escaparHTML(
        pedido.nombreCliente
      )}</p>
    </div>

    <div class="mb-4">
      <p class="text-sm text-gray-500 mb-1">Dirección:</p>
      <p class="text-gray-700">
        ${escaparHTML(pedido.direccion.calle)} ${
    pedido.direccion.numeroExterior
  }
      </p>
      <p class="text-gray-700">${escaparHTML(pedido.direccion.colonia)}</p>
      <p class="text-gray-700">${escaparHTML(pedido.direccion.ciudad)}</p>
    </div>

    <div class="flex items-center justify-between mb-4 pb-4 border-b">
      <span class="text-gray-600">${pedido.cantidadItems} productos</span>
      <span class="text-2xl font-bold text-green-600">$${formatearPrecio(
        pedido.total
      )}</span>
    </div>

    <div class="flex gap-2">
      <button
        onclick="verDetallesPedido(${pedido.ventaID})"
        class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-semibold transition"
      >
        👁️ Ver
      </button>
      <button
        onclick="tomarPedido(${pedido.ventaID})"
        class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold transition"
      >
        ✋ Tomar
      </button>
    </div>
  `;

  return card;
}

// ========================================
// CARGAR MIS PEDIDOS
// ========================================

async function cargarMisPedidos() {
  console.log("📥 Cargando mis pedidos...");

  try {
    const response = await fetch(
      `${API_URL}/pedidos-repartidor/${repartidorID}`
    );

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message);
    }

    misPedidos = datos.pedidos;
    console.log(`✅ ${misPedidos.length} pedidos asignados`);

    mostrarMisPedidos();
  } catch (error) {
    console.error("❌ Error al cargar mis pedidos:", error);
    mostrarError("Error al cargar tus pedidos");
  }
}

// ========================================
// MOSTRAR MIS PEDIDOS
// ========================================

function mostrarMisPedidos() {
  elementos.listaMisPedidos.innerHTML = "";

  if (misPedidos.length === 0) {
    elementos.sinMisPedidos.classList.remove("hidden");
    elementos.listaMisPedidos.classList.add("hidden");
    return;
  }

  elementos.sinMisPedidos.classList.add("hidden");
  elementos.listaMisPedidos.classList.remove("hidden");

  misPedidos.forEach((pedido) => {
    const card = crearCardMiPedido(pedido);
    elementos.listaMisPedidos.appendChild(card);
  });
}

// ========================================
// CREAR CARD DE MI PEDIDO
// ========================================

function crearCardMiPedido(pedido) {
  const card = document.createElement("div");
  card.className = "bg-white rounded-xl shadow-lg p-6";

  const fecha = new Date(pedido.fecha);
  const fechaFormateada = fecha.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });

  const estadoInfo = obtenerInfoEstado(pedido.estado);

  card.innerHTML = `
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <!-- Info del pedido -->
      <div class="flex-1">
        <div class="flex items-center gap-3 mb-3">
          <span class="text-3xl">${estadoInfo.icono}</span>
          <div>
            <h3 class="text-2xl font-bold text-gray-800">Pedido #${
              pedido.ventaID
            }</h3>
            <p class="text-gray-600">${fechaFormateada} • ${pedido.hora}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <p class="text-sm text-gray-500">Cliente</p>
            <p class="font-semibold text-gray-800">${escaparHTML(
              pedido.nombreCliente
            )}</p>
            <p class="text-gray-600 text-sm">📱 ${
              pedido.telefono || "Sin teléfono"
            }</p>
          </div>
          
          <div>
            <p class="text-sm text-gray-500">Dirección</p>
            <p class="text-gray-700 text-sm">
              ${escaparHTML(pedido.direccion.calle)} ${
    pedido.direccion.numeroExterior
  }
            </p>
            <p class="text-gray-700 text-sm">${escaparHTML(
              pedido.direccion.colonia
            )}</p>
          </div>

          <div>
            <p class="text-sm text-gray-500">Total</p>
            <p class="text-2xl font-bold text-green-600">$${formatearPrecio(
              pedido.total
            )}</p>
          </div>

          <div>
            <p class="text-sm text-gray-500">Estado</p>
            <span class="${
              estadoInfo.clase
            } px-3 py-1 rounded-full text-sm font-semibold inline-flex items-center gap-1">
              <span>${estadoInfo.icono}</span>
              <span>${estadoInfo.texto}</span>
            </span>
          </div>
        </div>
      </div>

      <!-- Botones de acción -->
      <div class="flex flex-col gap-2 lg:w-48">
        <button
          onclick="verDetallesPedido(${pedido.ventaID})"
          class="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-semibold transition"
        >
          👁️ Ver Detalles
        </button>
        
        ${
          pedido.estado === "ASIGNADO"
            ? `<button
                onclick="cambiarEstado(${pedido.ventaID}, 'EN_CAMINO')"
                class="w-full bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-3 rounded-lg font-semibold transition"
              >
                🚚 En Camino
              </button>
              <button
                onclick="cambiarEstado(${pedido.ventaID}, 'ANULADO')"
                class="w-full bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-lg font-semibold transition"
              >
                ❌ Anular
              </button>`
            : ""
        }
        
        ${
          pedido.estado === "EN_CAMINO"
            ? `<button
                onclick="cambiarEstado(${pedido.ventaID}, 'ENTREGADO')"
                class="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-semibold transition"
              >
                ✅ Marcar Entregado
              </button>
              <button
                onclick="cambiarEstado(${pedido.ventaID}, 'ANULADO')"
                class="w-full bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-lg font-semibold transition"
              >
                ❌ Anular
              </button>`
            : ""
        }
        
        ${
          pedido.estado === "ENTREGADO" || pedido.estado === "ANULADO"
            ? `<div class="text-center text-gray-500 text-sm py-2">
                ${
                  pedido.estado === "ENTREGADO"
                    ? "✅ Pedido completado"
                    : "❌ Pedido anulado"
                }
              </div>`
            : ""
        }
      </div>
  `;

  return card;
}

// ========================================
// TOMAR PEDIDO
// ========================================

async function tomarPedido(ventaID) {
  console.log("✋ Tomando pedido:", ventaID);

  const confirmar = confirm(
    `¿Deseas tomar el pedido #${ventaID}?\n\nSerá asignado a ti.`
  );

  if (!confirmar) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/tomar-pedido`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ventaID: ventaID,
        repartidorID: parseInt(repartidorID),
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al tomar el pedido");
    }

    console.log("✅ Pedido tomado exitosamente");

    alert("✅ Pedido asignado exitosamente");

    // Recargar listas
    await cargarPedidosDisponibles();
    await cargarMisPedidos();

    // Cambiar a pestaña de mis pedidos
    cambiarTab("mis-pedidos");
  } catch (error) {
    console.error("❌ Error al tomar pedido:", error);
    alert(`Error: ${error.message}`);
  }
}

// ========================================
// CAMBIAR ESTADO
// ========================================

async function cambiarEstado(ventaID, nuevoEstado) {
  console.log("🔄 Cambiando estado:", { ventaID, nuevoEstado });

  const textos = {
    EN_CAMINO: "🚚 ¿Marcar pedido como EN CAMINO?",
    ENTREGADO: "✅ ¿Confirmar que el pedido fue ENTREGADO?",
    ANULADO:
      "❌ ¿Estás seguro de ANULAR este pedido?\n\nEsta acción no se puede deshacer.",
  };

  const confirmar = confirm(textos[nuevoEstado]);

  if (!confirmar) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/cambiar-estado-pedido`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ventaID: ventaID,
        repartidorID: parseInt(repartidorID),
        nuevoEstado: nuevoEstado,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al cambiar estado");
    }

    console.log("✅ Estado actualizado");

    alert("✅ Estado actualizado exitosamente");

    // Recargar mis pedidos
    await cargarMisPedidos();
  } catch (error) {
    console.error("❌ Error al cambiar estado:", error);
    alert(`Error: ${error.message}`);
  }
}

// ========================================
// VER DETALLES DEL PEDIDO
// ========================================

async function verDetallesPedido(ventaID) {
  console.log("👁️ Viendo detalles del pedido:", ventaID);

  try {
    const response = await fetch(`${API_URL}/venta/${ventaID}`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message);
    }

    mostrarModalDetalles(datos);
  } catch (error) {
    console.error("❌ Error al cargar detalles:", error);
    alert("Error al cargar detalles del pedido");
  }
}

// ========================================
// MOSTRAR MODAL DE DETALLES
// ========================================

function mostrarModalDetalles(datos) {
  const { venta, items } = datos;

  const fecha = new Date(venta.fecha);
  const fechaFormateada = fecha.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const estadoInfo = obtenerInfoEstado(venta.estado);

  let html = `
    <div class="space-y-6">
      <!-- Info general -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <p class="text-sm text-gray-500">Pedido</p>
          <p class="text-2xl font-bold text-blue-600">#${venta.ventaID}</p>
        </div>
        <div>
          <p class="text-sm text-gray-500">Estado</p>
          <span class="${
            estadoInfo.clase
          } px-3 py-1 rounded-full text-sm font-semibold inline-flex items-center gap-1">
            <span>${estadoInfo.icono}</span>
            <span>${estadoInfo.texto}</span>
          </span>
        </div>
        <div>
          <p class="text-sm text-gray-500">Fecha</p>
          <p class="font-semibold">${fechaFormateada}</p>
        </div>
        <div>
          <p class="text-sm text-gray-500">Hora</p>
          <p class="font-semibold">${venta.hora}</p>
        </div>
      </div>

      <div class="border-t pt-4">
        <p class="text-sm text-gray-500 mb-2">Cliente</p>
        <p class="font-semibold text-lg">${escaparHTML(venta.nombreCliente)}</p>
      </div>

      <!-- Productos -->
      <div class="border-t pt-4">
        <p class="text-sm text-gray-500 mb-3">Productos</p>
        <div class="space-y-2">
  `;

  items.forEach((item) => {
    html += `
      <div class="flex justify-between items-center py-2 border-b">
        <div>
          <p class="font-semibold">${escaparHTML(item.nombreProducto)}</p>
          <p class="text-sm text-gray-600">${
            item.cantidad
          } x $${formatearPrecio(item.precioUnitario)}</p>
        </div>
        <p class="font-bold text-green-600">$${formatearPrecio(
          item.subtotal
        )}</p>
      </div>
    `;
  });

  html += `
        </div>
      </div>

      <!-- Total -->
      <div class="border-t pt-4">
        <div class="flex justify-between items-center text-2xl font-bold">
          <span>Total:</span>
          <span class="text-green-600">$${formatearPrecio(venta.total)}</span>
        </div>
      </div>
    </div>
  `;

  elementos.contenidoModal.innerHTML = html;
  elementos.modalDetalles.classList.remove("hidden");
}

// ========================================
// CERRAR MODAL
// ========================================

function cerrarModal() {
  elementos.modalDetalles.classList.add("hidden");
}

// ========================================
// CERRAR SESIÓN
// ========================================

async function cerrarSesion() {
  const confirmar = confirm("¿Deseas cerrar sesión?");

  if (!confirmar) {
    return;
  }

  console.log("🚪 Cerrando sesión...");

  // Limpiar localStorage
  localStorage.removeItem("usuarioID");
  localStorage.removeItem("sessionID");
  localStorage.removeItem("rol");
  localStorage.removeItem("nombreUsuario");
  localStorage.removeItem("carrito");

  // Redirigir al login
  window.location.href = "InicioSesion.html";
}

// ========================================
// FUNCIONES DE UTILIDAD
// ========================================

function obtenerInfoEstado(estado) {
  const estados = {
    PENDIENTE: {
      icono: "⏳",
      texto: "PENDIENTE",
      clase: "bg-gray-100 text-gray-800",
    },
    ASIGNADO: {
      icono: "📋",
      texto: "ASIGNADO",
      clase: "bg-blue-100 text-blue-800",
    },
    EN_CAMINO: {
      icono: "🚚",
      texto: "EN CAMINO",
      clase: "bg-yellow-100 text-yellow-800",
    },
    ENTREGADO: {
      icono: "✅",
      texto: "ENTREGADO",
      clase: "bg-green-100 text-green-800",
    },
    ANULADO: {
      icono: "❌",
      texto: "ANULADO",
      clase: "bg-red-100 text-red-800",
    },
  };

  return estados[estado] || estados.PENDIENTE;
}

function formatearPrecio(precio) {
  return parseFloat(precio).toFixed(2);
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function mostrarError(mensaje) {
  elementos.errorGeneral.classList.remove("hidden");
  elementos.errorMensaje.textContent = mensaje;

  setTimeout(() => {
    elementos.errorGeneral.classList.add("hidden");
  }, 5000);
}
