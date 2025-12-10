// ========================================
// CONFIGURACIÓN Y VARIABLES GLOBALES
// ========================================

const API_URL = "http://localhost:3000";

let adminActual = {
  usuarioID: null,
  nombreCompleto: null,
  jerarquia: null,
  numeroEmpleado: null,
};

let estadisticas = {
  ventasHoy: 0,
  pedidosPendientes: 0,
  repartidoresActivos: 0,
  totalClientes: 0,
};

// Definición de niveles
const NIVELES_ADMIN = {
  1: {
    icono: "👑",
    texto: "Super Admin",
    color: "bg-purple-100 text-purple-800",
  },
  2: { icono: "🔷", texto: "Admin Senior", color: "bg-blue-100 text-blue-800" },
  3: {
    icono: "🔹",
    texto: "Admin Manager",
    color: "bg-cyan-100 text-cyan-800",
  },
  4: {
    icono: "⬜",
    texto: "Admin Estándar",
    color: "bg-gray-100 text-gray-800",
  },
  5: {
    icono: "◽",
    texto: "Admin Junior",
    color: "bg-slate-100 text-slate-800",
  },
  6: {
    icono: "▫️",
    texto: "Admin Básico",
    color: "bg-neutral-100 text-neutral-800",
  },
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
  console.log("🏢 Iniciando Dashboard de Administrador...");

  // Cargar datos del admin
  await cargarDatosAdmin();

  // Mostrar fecha actual
  mostrarFechaActual();

  // Configurar navegación
  configurarNavegacion();

  // Cargar sección inicial
  await cargarSeccionInicio();

  // Event listeners
  configurarEventListeners();

  console.log("✅ Dashboard cargado correctamente");
});

// ========================================
// CARGAR DATOS DEL ADMIN
// ========================================

async function cargarDatosAdmin() {
  try {
    const usuarioID = localStorage.getItem("usuarioID");
    const nombreUsuario = localStorage.getItem("nombreUsuario");

    console.log("📥 Cargando datos del administrador...");

    // Obtener datos del perfil del admin
    const response = await fetch(`${API_URL}/perfil-admin/${usuarioID}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar perfil del administrador");
    }

    adminActual = {
      usuarioID: parseInt(usuarioID),
      nombreCompleto: nombreUsuario,
      jerarquia: data.perfil.jerarquia,
      numeroEmpleado: data.perfil.numeroEmpleado,
    };

    console.log("✅ Datos del admin cargados:", adminActual);

    // Mostrar en la UI
    document.getElementById("nombreAdmin").textContent =
      adminActual.nombreCompleto;

    const nivelInfo = NIVELES_ADMIN[adminActual.jerarquia];
    document.getElementById(
      "badgeNivel"
    ).textContent = `${nivelInfo.icono} Nivel ${adminActual.jerarquia}`;
    document.getElementById(
      "badgeNivel"
    ).className = `text-xs px-2 py-1 rounded-full ${nivelInfo.color}`;
  } catch (error) {
    console.error("❌ Error al cargar datos del admin:", error);
    alert("Error al cargar información del administrador");
  }
}

// ========================================
// MOSTRAR FECHA ACTUAL
// ========================================

function mostrarFechaActual() {
  const fecha = new Date();
  const opciones = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  const fechaFormateada = fecha.toLocaleDateString("es-MX", opciones);
  document.getElementById("fechaActual").textContent = fechaFormateada;
}

// ========================================
// CONFIGURAR NAVEGACIÓN
// ========================================

function configurarNavegacion() {
  const navItems = document.querySelectorAll(".nav-item");

  navItems.forEach((item) => {
    item.addEventListener("click", async () => {
      const seccion = item.getAttribute("data-seccion");
      await cambiarSeccion(seccion);
    });
  });
}

async function cambiarSeccion(seccion) {
  console.log(`📑 Cambiando a sección: ${seccion}`);

  // Actualizar navegación activa
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.remove("nav-item-active");
  });
  document
    .querySelector(`[data-seccion="${seccion}"]`)
    .classList.add("nav-item-active");

  // Ocultar todas las secciones
  document.querySelectorAll(".seccion-contenido").forEach((sec) => {
    sec.classList.add("hidden");
  });

  // Mostrar sección seleccionada
  document.getElementById(`seccion-${seccion}`).classList.remove("hidden");

  // Actualizar título
  const titulos = {
    inicio: { titulo: "Dashboard", subtitulo: "Vista general del sistema" },
    pedidos: {
      titulo: "Gestión de Pedidos",
      subtitulo: "Administra todos los pedidos",
    },
    repartidores: {
      titulo: "Gestión de Repartidores",
      subtitulo: "Administra repartidores y solicitudes",
    },
    clientes: {
      titulo: "Gestión de Clientes",
      subtitulo: "Administra usuarios registrados",
    },
    productos: {
      titulo: "Gestión de Productos",
      subtitulo: "Administra el catálogo de productos",
    },
    administradores: {
      titulo: "Gestión de Administradores",
      subtitulo: "Administra usuarios administrativos",
    },
  };

  document.getElementById("tituloSeccion").textContent =
    titulos[seccion].titulo;
  document.getElementById("subtituloSeccion").textContent =
    titulos[seccion].subtitulo;

  // Cargar datos de la sección
  switch (seccion) {
    case "inicio":
      await cargarSeccionInicio();
      break;
    case "pedidos":
      await cargarSeccionPedidos();
      break;
    case "repartidores":
      await cargarSeccionRepartidores();
      break;
    case "clientes":
      await cargarSeccionClientes();
      break;
    case "administradores":
      await cargarSeccionAdministradores();
      break;
    case "productos":
      cambiarTabProductos("finales");
      break;
  }
}

// ========================================
// CONFIGURAR EVENT LISTENERS
// ========================================

function configurarEventListeners() {
  // Cerrar sesión
  document
    .getElementById("btnCerrarSesion")
    .addEventListener("click", cerrarSesion);

  // Botón agregar admin
  document
    .getElementById("btnAgregarAdmin")
    .addEventListener("click", abrirModalRegistroAdmin);

  // Form registro admin
  document
    .getElementById("formRegistroAdmin")
    .addEventListener("submit", handleRegistroAdmin);

  // Botones de refrescar
  document
    .getElementById("btnRefrescarPedidos")
    ?.addEventListener("click", cargarSeccionPedidos);
  document
    .getElementById("btnRefrescarClientes")
    ?.addEventListener("click", cargarSeccionClientes);
}

// ========================================
// CERRAR SESIÓN
// ========================================

async function cerrarSesion() {
  const confirmar = confirm("¿Deseas cerrar sesión?");

  if (!confirmar) return;

  console.log("🚪 Cerrando sesión...");

  try {
    const sessionID = localStorage.getItem("sessionID");
    const usuarioID = localStorage.getItem("usuarioID");

    // Registrar logout en el servidor
    await fetch(`${API_URL}/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionID, usuarioID: parseInt(usuarioID) }),
    });
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
  } finally {
    // Limpiar localStorage
    localStorage.clear();

    // Redirigir
    window.location.href = "InicioAdministrador.html";
  }
}

// ========================================
// UTILIDADES
// ========================================

function formatearPrecio(precio) {
  return parseFloat(precio).toFixed(2);
}

function formatearFecha(fecha) {
  const date = new Date(fecha);
  return date.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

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

function mostrarError(mensaje) {
  alert(`❌ Error: ${mensaje}`);
}

// ========================================
// SECCIÓN: INICIO / DASHBOARD
// ========================================

async function cargarSeccionInicio() {
  console.log("📊 Cargando sección de inicio...");

  try {
    // Cargar estadísticas
    await cargarEstadisticas();

    // Cargar pedidos recientes
    await cargarPedidosRecientes();
  } catch (error) {
    console.error("❌ Error al cargar sección inicio:", error);
  }
}

async function cargarEstadisticas() {
  try {
    const response = await fetch(`${API_URL}/estadisticas-dashboard`);
    const data = await response.json();

    if (response.ok && data.success) {
      estadisticas = data.estadisticas;

      // Actualizar cards
      document.getElementById(
        "statVentasHoy"
      ).textContent = `$${formatearPrecio(estadisticas.ventasHoy)}`;
      document.getElementById("statPedidosPendientes").textContent =
        estadisticas.pedidosPendientes;
      document.getElementById("statRepartidoresActivos").textContent =
        estadisticas.repartidoresActivos;
      document.getElementById("statTotalClientes").textContent =
        estadisticas.totalClientes;

      console.log("✅ Estadísticas cargadas");
    }
  } catch (error) {
    console.error("❌ Error al cargar estadísticas:", error);
  }
}

async function cargarPedidosRecientes() {
  try {
    const response = await fetch(`${API_URL}/pedidos-recientes?limit=5`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar pedidos recientes");
    }

    const pedidos = data.pedidos;
    const container = document.getElementById("pedidosRecientes");

    if (pedidos.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-gray-500">
          <p>No hay pedidos recientes</p>
        </div>
      `;
      return;
    }

    let html = `
      <table class="w-full">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Pedido</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Cliente</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Total</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
            <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acción</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
    `;

    pedidos.forEach((pedido) => {
      const estadoInfo = obtenerInfoEstado(pedido.Estado);
      html += `
        <tr class="hover:bg-gray-50">
          <td class="px-4 py-3 font-semibold text-gray-800">#${
            pedido.VentaID
          }</td>
          <td class="px-4 py-3 text-gray-700">${escaparHTML(
            pedido.NombreCliente
          )}</td>
          <td class="px-4 py-3 font-semibold text-green-600">$${formatearPrecio(
            pedido.Total
          )}</td>
          <td class="px-4 py-3">
            <span class="${
              estadoInfo.clase
            } px-2 py-1 rounded-full text-xs font-semibold">
              ${estadoInfo.icono} ${estadoInfo.texto}
            </span>
          </td>
          <td class="px-4 py-3 text-center">
            <button onclick="verDetallesPedido(${
              pedido.VentaID
            })" class="text-indigo-600 hover:text-indigo-800 font-semibold">
              👁️ Ver
            </button>
          </td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
    `;

    container.innerHTML = html;
  } catch (error) {
    console.error("❌ Error al cargar pedidos recientes:", error);
  }
}

// ========================================
// SECCIÓN: PEDIDOS
// ========================================

async function cargarSeccionPedidos() {
  console.log("📦 Cargando sección de pedidos...");

  try {
    const filtroEstado = document.getElementById("filtroEstadoPedido").value;
    const busqueda = document.getElementById("buscarPedido").value;

    const params = new URLSearchParams();
    if (filtroEstado) params.append("estado", filtroEstado);
    if (busqueda) params.append("buscar", busqueda);

    const response = await fetch(`${API_URL}/todos-pedidos?${params}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar pedidos");
    }

    mostrarTablaPedidos(data.pedidos);
  } catch (error) {
    console.error("❌ Error al cargar pedidos:", error);
    mostrarError("Error al cargar pedidos");
  }
}

function mostrarTablaPedidos(pedidos) {
  const container = document.getElementById("tablaPedidos");

  if (pedidos.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <div class="text-6xl mb-4">📦</div>
        <p class="text-lg font-semibold">No se encontraron pedidos</p>
      </div>
    `;
    return;
  }

  let html = `
    <table class="w-full">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Fecha</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Cliente</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Total</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Repartidor</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acción</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
  `;

  pedidos.forEach((pedido) => {
    const estadoInfo = obtenerInfoEstado(pedido.Estado);
    const fecha = formatearFecha(pedido.Fecha);

    html += `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 font-bold text-gray-800">#${pedido.VentaID}</td>
        <td class="px-4 py-3 text-gray-700">${fecha}</td>
        <td class="px-4 py-3 text-gray-700">${escaparHTML(
          pedido.NombreCliente
        )}</td>
        <td class="px-4 py-3 font-semibold text-green-600">$${formatearPrecio(
          pedido.Total
        )}</td>
        <td class="px-4 py-3">
          <span class="${
            estadoInfo.clase
          } px-2 py-1 rounded-full text-xs font-semibold">
            ${estadoInfo.icono} ${estadoInfo.texto}
          </span>
        </td>
        <td class="px-4 py-3 text-gray-700">
          ${
            pedido.NombreRepartidor ||
            '<span class="text-gray-400">Sin asignar</span>'
          }
        </td>
        <td class="px-4 py-3 text-center">
          <button onclick="verDetallesPedido(${
            pedido.VentaID
          })" class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm">
            👁️ Ver
          </button>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  container.innerHTML = html;
}

async function verDetallesPedido(ventaID) {
  console.log("👁️ Viendo detalles del pedido:", ventaID);

  try {
    const response = await fetch(`${API_URL}/venta/${ventaID}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar detalles");
    }

    mostrarModalDetallesPedido(data);
  } catch (error) {
    console.error("❌ Error al cargar detalles:", error);
    mostrarError("Error al cargar detalles del pedido");
  }
}

function mostrarModalDetallesPedido(data) {
  const { venta, items } = data;
  const estadoInfo = obtenerInfoEstado(venta.estado);
  const fecha = formatearFecha(venta.fecha);

  let html = `
    <div class="space-y-6">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <p class="text-sm text-gray-500">Pedido</p>
          <p class="text-2xl font-bold text-indigo-600">#${venta.ventaID}</p>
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
          <p class="font-semibold">${fecha}</p>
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

      <div class="border-t pt-4">
        <div class="flex justify-between items-center text-2xl font-bold">
          <span>Total:</span>
          <span class="text-green-600">$${formatearPrecio(venta.total)}</span>
        </div>
      </div>
    </div>
  `;

  document.getElementById("contenidoModalDetalles").innerHTML = html;
  document.getElementById("modalDetallesPedido").classList.remove("hidden");
}

function cerrarModalDetalles() {
  document.getElementById("modalDetallesPedido").classList.add("hidden");
}

// ========================================
// SECCIÓN: REPARTIDORES
// ========================================

async function cargarSeccionRepartidores() {
  console.log("🚚 Cargando sección de repartidores...");

  try {
    // Cargar solicitudes pendientes
    await cargarSolicitudesPendientes();

    // Cargar repartidores activos
    await cargarRepartidoresActivos();
  } catch (error) {
    console.error("❌ Error al cargar repartidores:", error);
  }
}

async function cargarSolicitudesPendientes() {
  try {
    const response = await fetch(`${API_URL}/solicitudes-repartidores`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar solicitudes");
    }

    const solicitudes = data.solicitudes;
    const container = document.getElementById("solicitudesPendientes");

    if (solicitudes.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-gray-500">
          <p>✅ No hay solicitudes pendientes</p>
        </div>
      `;
      return;
    }

    let html = "";

    solicitudes.forEach((solicitud) => {
      html += `
        <div class="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-6 mb-4">
          <div class="flex items-start justify-between">
            <div class="flex-1">
              <h4 class="text-lg font-bold text-gray-800 mb-2">
                🟡 ${escaparHTML(solicitud.nombre)} ${escaparHTML(
        solicitud.apellidoPaterno
      )} ${escaparHTML(solicitud.apellidoMaterno || "")}
              </h4>
              <div class="grid grid-cols-2 gap-3 text-sm">
                <p class="text-gray-700">📧 ${escaparHTML(solicitud.correo)}</p>
                <p class="text-gray-700">📱 ${solicitud.telefono}</p>
                <p class="text-gray-700">🚗 ${escaparHTML(
                  solicitud.vehiculo
                )}</p>
                <p class="text-gray-700">🪪 ${solicitud.licencia}</p>
                <p class="text-gray-700">🚙 ${escaparHTML(solicitud.placa)}</p>
              </div>
            </div>
            <div class="flex gap-2 ml-4">
              <button 
                onclick="aprobarRepartidor(${solicitud.usuarioID})"
                class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold transition"
              >
                ✅ Aprobar
              </button>
              <button 
                onclick="rechazarRepartidor(${solicitud.usuarioID})"
                class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-semibold transition"
              >
                ❌ Rechazar
              </button>
            </div>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  } catch (error) {
    console.error("❌ Error al cargar solicitudes:", error);
  }
}

async function cargarRepartidoresActivos() {
  try {
    const response = await fetch(`${API_URL}/repartidores-activos`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar repartidores activos");
    }

    const repartidores = data.repartidores;
    const container = document.getElementById("tablaRepartidoresActivos");

    if (repartidores.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8 text-gray-500">
          <p>No hay repartidores activos</p>
        </div>
      `;
      return;
    }

    let html = `
      <table class="w-full">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Teléfono</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Vehículo</th>
            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Estado</th>
            <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acción</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
    `;

    repartidores.forEach((rep) => {
      const estadoColor = {
        DISPONIBLE: "bg-green-100 text-green-800",
        EN_RUTA: "bg-yellow-100 text-yellow-800",
        NO_DISPONIBLE: "bg-red-100 text-red-800",
        PENDIENTE_POR_CONFIRMAR: "bg-gray-100 text-gray-800",
      };

      html += `
        <tr class="hover:bg-gray-50">
          <td class="px-4 py-3 font-semibold text-gray-800">
            ${escaparHTML(rep.nombre)} ${escaparHTML(rep.apellidoPaterno)}
          </td>
          <td class="px-4 py-3 text-gray-700">${rep.telefono}</td>
          <td class="px-4 py-3 text-gray-700">${escaparHTML(
            rep.vehiculo
          )} - ${escaparHTML(rep.placa)}</td>
          <td class="px-4 py-3">
            <span class="${
              estadoColor[rep.estado] || "bg-gray-100 text-gray-800"
            } px-2 py-1 rounded-full text-xs font-semibold">
              ${rep.estado}
            </span>
          </td>
          <td class="px-4 py-3 text-center">
            <button class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm">
              👁️ Ver
            </button>
          </td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
    `;

    container.innerHTML = html;
  } catch (error) {
    console.error("❌ Error al cargar repartidores activos:", error);
  }
}

async function aprobarRepartidor(usuarioID) {
  const confirmar = confirm("¿Aprobar este repartidor?");
  if (!confirmar) return;

  try {
    const response = await fetch(`${API_URL}/aprobar-repartidor`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioID, estado: "ACTIVO" }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message);
    }

    alert("✅ Repartidor aprobado exitosamente");
    await cargarSeccionRepartidores();
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError(error.message);
  }
}

async function rechazarRepartidor(usuarioID) {
  const confirmar = confirm(
    "¿Rechazar este repartidor?\n\nEsta acción no se puede deshacer."
  );
  if (!confirmar) return;

  try {
    const response = await fetch(`${API_URL}/aprobar-repartidor`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioID, estado: "RECHAZADO" }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message);
    }

    alert("❌ Repartidor rechazado");
    await cargarSeccionRepartidores();
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError(error.message);
  }
}

// ========================================
// SECCIÓN: CLIENTES
// ========================================

async function cargarSeccionClientes() {
  console.log("👥 Cargando sección de clientes...");

  try {
    const busqueda = document.getElementById("buscarCliente").value;

    const params = new URLSearchParams();
    if (busqueda) params.append("buscar", busqueda);

    const response = await fetch(`${API_URL}/todos-clientes?${params}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar clientes");
    }

    mostrarTablaClientes(data.clientes);
  } catch (error) {
    console.error("❌ Error al cargar clientes:", error);
    mostrarError("Error al cargar clientes");
  }
}

function mostrarTablaClientes(clientes) {
  const container = document.getElementById("tablaClientes");

  if (clientes.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <div class="text-6xl mb-4">👥</div>
        <p class="text-lg font-semibold">No se encontraron clientes</p>
      </div>
    `;
    return;
  }

  let html = `
    <table class="w-full">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Teléfono</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Fecha Registro</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Estado</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acción</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
  `;

  clientes.forEach((cliente) => {
    const estadoClase = cliente.Activo
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";
    const estadoTexto = cliente.Activo ? "✅ Activo" : "❌ Inactivo";
    const fechaRegistro = cliente.FechaRegistro
      ? formatearFecha(cliente.FechaRegistro)
      : "N/A";
    const nombreCompleto = `${cliente.Nombre || ""} ${
      cliente.ApellidoPaterno || ""
    } ${cliente.ApellidoMaterno || ""}`.trim();

    html += `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 font-semibold text-gray-800">
          ${escaparHTML(nombreCompleto) || "Sin nombre"}
        </td>
        <td class="px-4 py-3 text-gray-700">${escaparHTML(cliente.Correo)}</td>
        <td class="px-4 py-3 text-gray-700">${cliente.Telefono || "N/A"}</td>
        <td class="px-4 py-3 text-gray-700">${fechaRegistro}</td>
        <td class="px-4 py-3 text-center">
          <span class="${estadoClase} px-2 py-1 rounded-full text-xs font-semibold">
            ${estadoTexto}
          </span>
        </td>
        <td class="px-4 py-3 text-center">
          <button class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm">
            👁️ Ver
          </button>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  container.innerHTML = html;
}

// ========================================
// SECCIÓN: ADMINISTRADORES
// ========================================

async function cargarSeccionAdministradores() {
  console.log("👨‍💼 Cargando sección de administradores...");

  try {
    // Actualizar info de permisos
    actualizarInfoPermisos();

    // Cargar lista de administradores
    await cargarListaAdministradores();
  } catch (error) {
    console.error("❌ Error al cargar administradores:", error);
  }
}

function actualizarInfoPermisos() {
  const nivelInfo = NIVELES_ADMIN[adminActual.jerarquia];

  document.getElementById(
    "infoNivelUsuario"
  ).textContent = `${nivelInfo.icono} Nivel ${adminActual.jerarquia} - ${nivelInfo.texto}`;

  if (adminActual.jerarquia === 6) {
    document.getElementById("infoPermisosCreacion").textContent =
      "No tienes permisos para crear administradores";
    document
      .getElementById("contenedorBtnAgregarAdmin")
      .classList.add("hidden");
  } else {
    const nivelesPermitidos = [];
    for (let i = adminActual.jerarquia + 1; i <= 6; i++) {
      nivelesPermitidos.push(i);
    }
    document.getElementById(
      "infoPermisosCreacion"
    ).textContent = `Puedes crear administradores de nivel ${nivelesPermitidos.join(
      ", "
    )}`;
    document
      .getElementById("contenedorBtnAgregarAdmin")
      .classList.remove("hidden");
  }
}

async function cargarListaAdministradores() {
  try {
    const response = await fetch(`${API_URL}/todos-administradores`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar administradores");
    }

    mostrarTablaAdministradores(data.administradores);
  } catch (error) {
    console.error("❌ Error al cargar administradores:", error);
    mostrarError("Error al cargar administradores");
  }
}

function mostrarTablaAdministradores(administradores) {
  const container = document.getElementById("tablaAdministradores");

  if (administradores.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <div class="text-6xl mb-4">👨‍💼</div>
        <p class="text-lg font-semibold">No hay administradores registrados</p>
      </div>
    `;
    return;
  }

  let html = `
    <table class="w-full">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nivel</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Núm. Empleado</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Estado</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Permisos</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
  `;

  administradores.forEach((admin) => {
    const nivelInfo = NIVELES_ADMIN[admin.jerarquia];
    const estadoClase = admin.activo
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";
    const estadoTexto = admin.activo ? "✅ Activo" : "❌ Inactivo";

    // Determinar si puede editar este admin
    let permisoIcono = "🔒"; // Bloqueado (superior o igual)
    if (admin.jerarquia > adminActual.jerarquia) {
      permisoIcono = "✏️"; // Editable (inferior)
    }

    html += `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 font-semibold text-gray-800">
          ${escaparHTML(admin.nombre)} ${escaparHTML(
      admin.apellidoPaterno
    )} ${escaparHTML(admin.apellidoMaterno || "")}
        </td>
        <td class="px-4 py-3 text-gray-700">${escaparHTML(admin.correo)}</td>
        <td class="px-4 py-3">
          <span class="${
            nivelInfo.color
          } px-2 py-1 rounded-full text-xs font-semibold">
            ${nivelInfo.icono} Nivel ${admin.jerarquia}
          </span>
        </td>
        <td class="px-4 py-3 text-gray-700">${escaparHTML(
          admin.numeroEmpleado
        )}</td>
        <td class="px-4 py-3 text-center">
          <span class="${estadoClase} px-2 py-1 rounded-full text-xs font-semibold">
            ${estadoTexto}
          </span>
        </td>
        <td class="px-4 py-3 text-center">
          <span class="text-xl" title="${
            permisoIcono === "🔒"
              ? "No puedes editar este admin"
              : "Puedes editar este admin"
          }">
            ${permisoIcono}
          </span>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  container.innerHTML = html;
}

// ========================================
// MODAL: REGISTRO DE ADMINISTRADOR
// ========================================

function abrirModalRegistroAdmin() {
  console.log("➕ Abriendo modal de registro de admin");

  // Verificar permisos
  if (adminActual.jerarquia === 6) {
    alert("⚠️ No tienes permisos para crear administradores");
    return;
  }

  // Llenar selector de jerarquía
  const selector = document.getElementById("adminJerarquia");
  selector.innerHTML = "";

  for (let nivel = adminActual.jerarquia + 1; nivel <= 6; nivel++) {
    const nivelInfo = NIVELES_ADMIN[nivel];
    const option = document.createElement("option");
    option.value = nivel;
    option.textContent = `${nivelInfo.icono} Nivel ${nivel} - ${nivelInfo.texto}`;
    if (nivel === 4) option.selected = true; // Default nivel 4
    selector.appendChild(option);
  }

  // Limpiar formulario
  document.getElementById("formRegistroAdmin").reset();
  document.getElementById("errorRegistroAdmin").classList.add("hidden");

  // Mostrar modal
  document.getElementById("modalRegistroAdmin").classList.remove("hidden");
}

function cerrarModalRegistroAdmin() {
  document.getElementById("modalRegistroAdmin").classList.add("hidden");
}

async function handleRegistroAdmin(e) {
  e.preventDefault();
  console.log("📝 Registrando nuevo administrador...");

  const datos = {
    nombre: document.getElementById("adminNombre").value.trim(),
    apellidoPaterno: document
      .getElementById("adminApellidoPaterno")
      .value.trim(),
    apellidoMaterno:
      document.getElementById("adminApellidoMaterno").value.trim() || null,
    email: document.getElementById("adminEmail").value.trim(),
    password: document.getElementById("adminPassword").value,
    passwordConfirm: document.getElementById("adminPasswordConfirm").value,
    jerarquia: parseInt(document.getElementById("adminJerarquia").value),
    numeroEmpleado: document.getElementById("adminNumeroEmpleado").value.trim(),
    fechaContratacion: document.getElementById("adminFechaContratacion").value,
  };

  // Validaciones
  if (
    !datos.nombre ||
    !datos.apellidoPaterno ||
    !datos.email ||
    !datos.password ||
    !datos.numeroEmpleado ||
    !datos.fechaContratacion
  ) {
    mostrarErrorRegistroAdmin(
      "Por favor completa todos los campos obligatorios"
    );
    return;
  }

  if (datos.password.length < 8) {
    mostrarErrorRegistroAdmin("La contraseña debe tener al menos 8 caracteres");
    return;
  }

  if (datos.password !== datos.passwordConfirm) {
    mostrarErrorRegistroAdmin("Las contraseñas no coinciden");
    return;
  }

  // Validar email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(datos.email)) {
    mostrarErrorRegistroAdmin(
      "El correo electrónico no tiene un formato válido"
    );
    return;
  }

  // Validar que el nivel sea inferior
  if (datos.jerarquia <= adminActual.jerarquia) {
    mostrarErrorRegistroAdmin(
      "Solo puedes crear administradores de nivel inferior al tuyo"
    );
    return;
  }

  try {
    const response = await fetch(`${API_URL}/registro-administrador`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al registrar administrador");
    }

    console.log("✅ Administrador registrado exitosamente");

    alert("✅ Administrador registrado exitosamente");

    // Cerrar modal
    cerrarModalRegistroAdmin();

    // Recargar lista
    await cargarListaAdministradores();
  } catch (error) {
    console.error("❌ Error al registrar administrador:", error);
    mostrarErrorRegistroAdmin(error.message);
  }
}

function mostrarErrorRegistroAdmin(mensaje) {
  document.getElementById("errorRegistroAdmin").classList.remove("hidden");
  document.getElementById("errorRegistroAdminMensaje").textContent = mensaje;
}

// ========================================
// SECCIÓN: PRODUCTOS E INVENTARIO
// ========================================

let tabProductosActual = "finales";

// Cambiar entre tabs de productos
function cambiarTabProductos(tab) {
  console.log(`🔄 Cambiando a tab: ${tab}`);

  tabProductosActual = tab;

  // Actualizar botones
  document.querySelectorAll(".tab-productos-btn").forEach((btn) => {
    btn.classList.remove("tab-activo", "text-indigo-600", "border-indigo-600");
    btn.classList.add("text-gray-600");
  });

  if (tab === "finales") {
    document
      .getElementById("tabProductosFinales")
      .classList.add("tab-activo", "text-indigo-600", "border-indigo-600");
    document.getElementById("vistaProductosFinales").classList.remove("hidden");
    document.getElementById("vistaInventario").classList.add("hidden");
    cargarProductosFinales();
  } else {
    document
      .getElementById("tabInventario")
      .classList.add("tab-activo", "text-indigo-600", "border-indigo-600");
    document.getElementById("vistaProductosFinales").classList.add("hidden");
    document.getElementById("vistaInventario").classList.remove("hidden");
    cargarInventario();
  }
}

// ========================================
// PRODUCTOS FINALES
// ========================================

async function cargarProductosFinales() {
  console.log("🍰 Cargando productos finales...");

  try {
    const busqueda = document.getElementById("buscarProductoFinal").value;

    const params = new URLSearchParams();
    if (busqueda) params.append("buscar", busqueda);

    const response = await fetch(
      `${API_URL}/productos/ProductosPrueba?${params}`
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar productos");
    }

    mostrarTablaProductosFinales(data.productos);
  } catch (error) {
    console.error("❌ Error al cargar productos:", error);
    mostrarError("Error al cargar productos");
  }
}

function mostrarTablaProductosFinales(productos) {
  const container = document.getElementById("tablaProductosFinales");

  if (productos.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <div class="text-6xl mb-4">🍰</div>
        <p class="text-lg font-semibold">No hay productos registrados</p>
      </div>
    `;
    return;
  }

  let html = `
    <table class="w-full">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Precio</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acciones</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
  `;

  productos.forEach((producto) => {
    html += `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 text-gray-700 font-semibold">${escaparHTML(
          producto.Nombre
        )}</td>
        <td class="px-4 py-3 font-semibold text-green-600">$${formatearPrecio(
          producto.Precio
        )}</td>
        <td class="px-4 py-3 text-center">
          <button 
            onclick="editarProductoFinal(${producto.ProductoID})"
            class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm mr-3"
          >
            ✏️ Editar
          </button>
          <button 
            onclick="eliminarProductoFinal(${producto.ProductoID})"
            class="text-red-600 hover:text-red-800 font-semibold text-sm"
          >
            🗑️ Eliminar
          </button>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  container.innerHTML = html;
}

// Modal: Producto Final
function abrirModalProductoFinal() {
  document.getElementById("tituloModalProductoFinal").textContent =
    "Nuevo Producto";
  document.getElementById("formProductoFinal").reset();
  document.getElementById("productoFinalID").value = "";
  document.getElementById("errorProductoFinal").classList.add("hidden");
  document.getElementById("modalProductoFinal").classList.remove("hidden");
}

function cerrarModalProductoFinal() {
  document.getElementById("modalProductoFinal").classList.add("hidden");
}

async function editarProductoFinal(productoID) {
  try {
    const response = await fetch(`${API_URL}/productos/ProductosPrueba`);
    const data = await response.json();

    const producto = data.productos.find((p) => p.ProductoID === productoID);

    if (!producto) {
      throw new Error("Producto no encontrado");
    }

    document.getElementById("tituloModalProductoFinal").textContent =
      "Editar Producto";
    document.getElementById("productoFinalID").value = producto.ProductoID;
    document.getElementById("productoFinalNombre").value = producto.Nombre;
    document.getElementById("productoFinalPrecio").value = producto.Precio;
    document.getElementById("errorProductoFinal").classList.add("hidden");
    document.getElementById("modalProductoFinal").classList.remove("hidden");
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError("Error al cargar producto");
  }
}

document
  .getElementById("formProductoFinal")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const productoID = document.getElementById("productoFinalID").value;
    const nombre = document.getElementById("productoFinalNombre").value.trim();
    const precio = parseFloat(
      document.getElementById("productoFinalPrecio").value
    );

    if (!nombre || precio <= 0) {
      mostrarErrorProductoFinal(
        "Por favor completa todos los campos correctamente"
      );
      return;
    }

    try {
      const isEdit = productoID !== "";
      const url = isEdit
        ? `${API_URL}/editar-producto/ProductosPrueba/${productoID}`
        : `${API_URL}/agregar-productos/ProductosPrueba`;

      const method = isEdit ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, precio }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Error al guardar producto");
      }

      alert(
        `✅ Producto ${isEdit ? "actualizado" : "registrado"} exitosamente`
      );
      cerrarModalProductoFinal();
      await cargarProductosFinales();
    } catch (error) {
      console.error("❌ Error:", error);
      mostrarErrorProductoFinal(error.message);
    }
  });

async function eliminarProductoFinal(productoID) {
  const confirmar = confirm(
    "¿Estás seguro de eliminar este producto?\n\nEsta acción no se puede deshacer."
  );
  if (!confirmar) return;

  try {
    const response = await fetch(
      `${API_URL}/eliminar-producto/ProductosPrueba/${productoID}`,
      {
        method: "DELETE",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al eliminar producto");
    }

    alert("✅ Producto eliminado exitosamente");
    await cargarProductosFinales();
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError(error.message);
  }
}

function mostrarErrorProductoFinal(mensaje) {
  document.getElementById("errorProductoFinal").classList.remove("hidden");
  document.getElementById("errorProductoFinalMensaje").textContent = mensaje;
}

// ========================================
// INVENTARIO (INGREDIENTES)
// ========================================

async function cargarInventario() {
  console.log("📦 Cargando inventario...");

  try {
    const busqueda = document.getElementById("buscarIngrediente").value;
    const filtroActivo = document.getElementById(
      "filtroEstadoIngrediente"
    ).value;

    const params = new URLSearchParams();
    if (busqueda) params.append("buscar", busqueda);
    if (filtroActivo !== "") params.append("activo", filtroActivo);

    const response = await fetch(`${API_URL}/inventario?${params}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error("Error al cargar inventario");
    }

    mostrarTablaInventario(data.inventario);
  } catch (error) {
    console.error("❌ Error al cargar inventario:", error);
    mostrarError("Error al cargar inventario");
  }
}

function mostrarTablaInventario(inventario) {
  const container = document.getElementById("tablaInventario");

  if (inventario.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <div class="text-6xl mb-4">📦</div>
        <p class="text-lg font-semibold">No hay ingredientes registrados</p>
      </div>
    `;
    return;
  }

  let html = `
    <table class="w-full">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Nombre</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Cantidad</th>
          <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Unidad</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Estado</th>
          <th class="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acciones</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
  `;

  inventario.forEach((item) => {
    const estadoClase = item.Activo
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";
    const estadoTexto = item.Activo ? "✅ Activo" : "❌ Inactivo";

    html += `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 text-gray-700 font-semibold">${escaparHTML(
          item.Nombre
        )}</td>
        <td class="px-4 py-3 text-gray-700">${item.CantidadDisponible}</td>
        <td class="px-4 py-3 text-gray-700">${escaparHTML(
          item.UnidadMedida
        )}</td>
        <td class="px-4 py-3 text-center">
          <span class="${estadoClase} px-2 py-1 rounded-full text-xs font-semibold">
            ${estadoTexto}
          </span>
        </td>
        <td class="px-4 py-3 text-center">
          <button 
            onclick="editarIngrediente(${item.IngredienteID})"
            class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm mr-3"
          >
            ✏️ Editar
          </button>
          <button 
            onclick="toggleActivoIngrediente(${item.IngredienteID}, ${
      item.Activo ? 0 : 1
    })"
            class="text-${item.Activo ? "red" : "green"}-600 hover:text-${
      item.Activo ? "red" : "green"
    }-800 font-semibold text-sm"
          >
            ${item.Activo ? "🚫 Desactivar" : "✅ Activar"}
          </button>
        </td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
  `;

  container.innerHTML = html;
}

// Modal: Ingrediente
function abrirModalIngrediente() {
  document.getElementById("tituloModalIngrediente").textContent =
    "Nuevo Ingrediente";
  document.getElementById("formIngrediente").reset();
  document.getElementById("ingredienteID").value = "";
  document.getElementById("errorIngrediente").classList.add("hidden");
  document.getElementById("modalIngrediente").classList.remove("hidden");
}

function cerrarModalIngrediente() {
  document.getElementById("modalIngrediente").classList.add("hidden");
}

async function editarIngrediente(ingredienteID) {
  try {
    const response = await fetch(`${API_URL}/inventario`);
    const data = await response.json();

    const ingrediente = data.inventario.find(
      (i) => i.IngredienteID === ingredienteID
    );

    if (!ingrediente) {
      throw new Error("Ingrediente no encontrado");
    }

    document.getElementById("tituloModalIngrediente").textContent =
      "Editar Ingrediente";
    document.getElementById("ingredienteID").value = ingrediente.IngredienteID;
    document.getElementById("ingredienteNombre").value = ingrediente.Nombre;
    document.getElementById("ingredienteCantidad").value =
      ingrediente.CantidadDisponible;
    document.getElementById("ingredienteUnidad").value =
      ingrediente.UnidadMedida;
    document.getElementById("errorIngrediente").classList.add("hidden");
    document.getElementById("modalIngrediente").classList.remove("hidden");
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError("Error al cargar ingrediente");
  }
}

document
  .getElementById("formIngrediente")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const ingredienteID = document.getElementById("ingredienteID").value;
    const nombre = document.getElementById("ingredienteNombre").value.trim();
    const cantidad = parseFloat(
      document.getElementById("ingredienteCantidad").value
    );
    const unidad = document.getElementById("ingredienteUnidad").value.trim();

    if (!nombre || cantidad < 0 || !unidad) {
      mostrarErrorIngrediente(
        "Por favor completa todos los campos correctamente"
      );
      return;
    }

    try {
      const isEdit = ingredienteID !== "";
      const url = isEdit
        ? `${API_URL}/editar-ingrediente/${ingredienteID}`
        : `${API_URL}/agregar-ingrediente`;

      const method = isEdit ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          cantidadDisponible: cantidad,
          unidadMedida: unidad,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Error al guardar ingrediente");
      }

      alert(
        `✅ Ingrediente ${isEdit ? "actualizado" : "registrado"} exitosamente`
      );
      cerrarModalIngrediente();
      await cargarInventario();
    } catch (error) {
      console.error("❌ Error:", error);
      mostrarErrorIngrediente(error.message);
    }
  });

async function toggleActivoIngrediente(ingredienteID, nuevoEstado) {
  const accion = nuevoEstado ? "activar" : "desactivar";
  const confirmar = confirm(`¿Estás seguro de ${accion} este ingrediente?`);
  if (!confirmar) return;

  try {
    const response = await fetch(
      `${API_URL}/toggle-ingrediente/${ingredienteID}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: nuevoEstado }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || `Error al ${accion} ingrediente`);
    }

    alert(
      `✅ Ingrediente ${nuevoEstado ? "activado" : "desactivado"} exitosamente`
    );
    await cargarInventario();
  } catch (error) {
    console.error("❌ Error:", error);
    mostrarError(error.message);
  }
}

function mostrarErrorIngrediente(mensaje) {
  document.getElementById("errorIngrediente").classList.remove("hidden");
  document.getElementById("errorIngredienteMensaje").textContent = mensaje;
}

// Event listeners para búsqueda
document
  .getElementById("buscarProductoFinal")
  ?.addEventListener("input", cargarProductosFinales);
document
  .getElementById("buscarIngrediente")
  ?.addEventListener("input", cargarInventario);
document
  .getElementById("filtroEstadoIngrediente")
  ?.addEventListener("change", cargarInventario);
