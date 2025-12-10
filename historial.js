// Configuración de la API
const API_URL = "http://localhost:3000";

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  loading: document.getElementById("loadingHistorial"),
  error: document.getElementById("errorHistorial"),
  errorMensaje: document.getElementById("errorMensaje"),
  sinPedidos: document.getElementById("sinPedidos"),
  listaPedidos: document.getElementById("listaPedidos"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {
  console.log("📦 Iniciando página de historial...");

  // Verificar si hay sesión activa
  const usuarioID = localStorage.getItem("usuarioID");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");

  if (!usuarioID || !sessionID || rol !== "CLIENTE") {
    console.log("⚠️ Usuario no logueado o no es cliente");
    alert(
      "Debes iniciar sesión como cliente para ver tu historial de pedidos."
    );
    window.location.href = "InicioSesion.html";
    return;
  }

  // Cargar historial de pedidos
  cargarHistorialPedidos(usuarioID);
});

// ========================================
// CARGAR HISTORIAL DE PEDIDOS
// ========================================

async function cargarHistorialPedidos(usuarioID) {
  console.log("📥 Cargando historial de pedidos para usuario:", usuarioID);

  try {
    const response = await fetch(`${API_URL}/historial-pedidos/${usuarioID}`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message || "Error al cargar el historial");
    }

    console.log("✅ Historial recibido:", datos);

    // Mostrar los pedidos
    mostrarPedidos(datos.pedidos);
  } catch (error) {
    console.error("❌ Error al cargar historial:", error);
    mostrarError(error.message);
  }
}

// ========================================
// MOSTRAR PEDIDOS
// ========================================

function mostrarPedidos(pedidos) {
  console.log("🎨 Renderizando pedidos...");

  // Ocultar loading
  elementos.loading.classList.add("hidden");

  // Si no hay pedidos
  if (pedidos.length === 0) {
    elementos.sinPedidos.classList.remove("hidden");
    return;
  }

  // Mostrar lista de pedidos
  elementos.listaPedidos.classList.remove("hidden");
  elementos.listaPedidos.innerHTML = "";

  pedidos.forEach((pedido) => {
    const pedidoElement = crearCardPedido(pedido);
    elementos.listaPedidos.appendChild(pedidoElement);
  });

  console.log(`✅ ${pedidos.length} pedidos renderizados`);
}

// ========================================
// CREAR CARD DE PEDIDO
// ========================================

function crearCardPedido(pedido) {
  const card = document.createElement("div");
  card.className =
    "bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow p-6";

  // Formatear fecha
  const fecha = new Date(pedido.fecha);
  const fechaFormateada = fecha.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Estado con color
  const estadoHTML = obtenerEstadoHTML(pedido.estado);

  card.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <!-- Info del Pedido -->
      <div class="flex-1">
        <div class="flex items-center gap-3 mb-3">
          <span class="text-3xl">📦</span>
          <div>
            <h3 class="text-2xl font-bold text-gray-800">Pedido #${
              pedido.ventaID
            }</h3>
            <p class="text-gray-600">${fechaFormateada}</p>
          </div>
        </div>
        
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          <div>
            <p class="text-sm text-gray-500">Productos</p>
            <p class="font-semibold text-gray-800">${pedido.cantidadItems} ${
    pedido.cantidadItems === 1 ? "producto" : "productos"
  }</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">Total</p>
            <p class="font-semibold text-amber-600 text-xl">$${formatearPrecio(
              pedido.total
            )}</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">Estado</p>
            ${estadoHTML}
          </div>
        </div>
      </div>

      <!-- Botón Ver Detalles -->
      <div class="flex flex-col gap-2">
        
        <a  href="confirmacion.html?ventaID=${pedido.ventaID}"
          class="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-lg font-semibold transition text-center shadow-md"
        >
          👁️ Ver Detalles
        </a>
      </div>
    </div>
  `;

  return card;
}

// ========================================
// OBTENER HTML DEL ESTADO
// ========================================

function obtenerEstadoHTML(estado) {
  const estados = {
    PENDIENTE: {
      color: "bg-blue-100 text-blue-800",
      icono: "⏳",
      texto: "PENDIENTE",
    },
    EN_PROCESO: {
      color: "bg-yellow-100 text-yellow-800",
      icono: "👨‍🍳",
      texto: "EN PROCESO",
    },
    EN_CAMINO: {
      color: "bg-purple-100 text-purple-800",
      icono: "🚚",
      texto: "EN CAMINO",
    },
    ENTREGADO: {
      color: "bg-green-100 text-green-800",
      icono: "✅",
      texto: "ENTREGADO",
    },
    CANCELADO: {
      color: "bg-red-100 text-red-800",
      icono: "❌",
      texto: "CANCELADO",
    },
  };

  const estadoInfo = estados[estado] || estados.PENDIENTE;

  return `
    <span class="${estadoInfo.color} px-3 py-1 rounded-full font-semibold text-sm inline-flex items-center gap-1">
      <span>${estadoInfo.icono}</span>
      <span>${estadoInfo.texto}</span>
    </span>
  `;
}

// ========================================
// MOSTRAR ERROR
// ========================================

function mostrarError(mensaje) {
  console.log("❌ Mostrando error:", mensaje);

  elementos.loading.classList.add("hidden");
  elementos.error.classList.remove("hidden");
  elementos.errorMensaje.textContent = mensaje;
}

// ========================================
// FUNCIONES DE UTILIDAD
// ========================================

function formatearPrecio(precio) {
  return parseFloat(precio).toFixed(2);
}
