// Configuración de la API
const API_URL = "http://localhost:3000";

// Variable global para almacenar datos de la venta
let datosVentaActual = null;

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  loading: document.getElementById("loadingConfirmacion"),
  error: document.getElementById("errorConfirmacion"),
  errorMensaje: document.getElementById("errorMensaje"),
  contenido: document.getElementById("contenidoConfirmacion"),

  // Datos de la venta
  numeroPedido: document.getElementById("numeroPedido"),
  fechaPedido: document.getElementById("fechaPedido"),
  horaPedido: document.getElementById("horaPedido"),
  estadoPedido: document.getElementById("estadoPedido"),
  nombreCliente: document.getElementById("nombreCliente"),

  // Productos
  listaProductos: document.getElementById("listaProductos"),

  // Totales
  subtotalPedido: document.getElementById("subtotalPedido"),
  ivaPedido: document.getElementById("ivaPedido"),
  totalPedido: document.getElementById("totalPedido"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {
  console.log("📋 Iniciando página de confirmación...");

  // Obtener ventaID de la URL
  const urlParams = new URLSearchParams(window.location.search);
  const ventaID = urlParams.get("ventaID");

  console.log("🎫 VentaID obtenido de URL:", ventaID);

  if (!ventaID) {
    mostrarError("No se proporcionó un número de pedido válido.");
    return;
  }

  // Cargar detalles del pedido
  cargarDetallesPedido(ventaID);
});

// ========================================
// CARGAR DETALLES DEL PEDIDO
// ========================================

async function cargarDetallesPedido(ventaID) {
  console.log("📥 Cargando detalles del pedido:", ventaID);

  try {
    const response = await fetch(`${API_URL}/venta/${ventaID}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Pedido no encontrado");
      }
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message || "Error al cargar el pedido");
    }

    console.log("✅ Datos del pedido recibidos:", datos);

    // Mostrar los datos en la página
    mostrarDetallesPedido(datos);
  } catch (error) {
    console.error("❌ Error al cargar pedido:", error);
    mostrarError(error.message);
  }
}

// ========================================
// MOSTRAR DETALLES DEL PEDIDO
// ========================================

function mostrarDetallesPedido(datos) {
  console.log("🎨 Renderizando detalles del pedido...");

  const { venta, items } = datos;

  // Guardar datos para WhatsApp
  datosVentaActual = datos;

  // Ocultar loading y mostrar contenido
  elementos.loading.classList.add("hidden");
  elementos.contenido.classList.remove("hidden");

  // ========================================
  // DATOS GENERALES
  // ========================================

  elementos.numeroPedido.textContent = `#${venta.ventaID}`;
  elementos.nombreCliente.textContent = venta.nombreCliente;

  // Formatear fecha
  const fecha = new Date(venta.fecha);
  elementos.fechaPedido.textContent = fecha.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Formatear hora
  elementos.horaPedido.textContent = venta.hora;

  // Estado con color
  const estadoHTML = obtenerEstadoHTML(venta.estado);
  elementos.estadoPedido.innerHTML = estadoHTML;

  // ========================================
  // PRODUCTOS
  // ========================================

  elementos.listaProductos.innerHTML = "";

  items.forEach((item) => {
    const itemElement = crearItemProducto(item);
    elementos.listaProductos.appendChild(itemElement);
  });

  // ========================================
  // TOTALES
  // ========================================

  elementos.subtotalPedido.textContent = formatearMoneda(venta.subtotal);
  elementos.ivaPedido.textContent = formatearMoneda(venta.iva);
  elementos.totalPedido.textContent = formatearMoneda(venta.total);

  console.log("✅ Detalles renderizados correctamente");

  // Configurar botón WhatsApp
  configurarBotonWhatsApp();
}

// ========================================
// CREAR ELEMENTO DE PRODUCTO
// ========================================

function crearItemProducto(item) {
  const div = document.createElement("div");
  div.className =
    "flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition";

  const imagenUrl = item.imagePath || "Images/placeholder-frutas.jpg";

  div.innerHTML = `
    <img 
      src="${imagenUrl}" 
      alt="${escaparHTML(item.nombreProducto)}"
      class="w-20 h-20 object-cover rounded-lg shadow-sm"
      onerror="this.src='Images/placeholder-frutas.jpg'"
    >
    <div class="flex-1">
      <h5 class="font-semibold text-gray-800 text-lg">${escaparHTML(
        item.nombreProducto
      )}</h5>
      <p class="text-gray-600 text-sm">
        ${item.cantidad} x $${formatearPrecio(item.precioUnitario)}
      </p>
    </div>
    <div class="text-right">
      <p class="font-bold text-amber-600 text-xl">
        $${formatearPrecio(item.subtotal)}
      </p>
    </div>
  `;

  return div;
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
    <span class="${estadoInfo.color} px-4 py-2 rounded-full font-semibold inline-flex items-center gap-2">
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

function formatearMoneda(monto) {
  return `$${parseFloat(monto).toFixed(2)}`;
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ========================================
// CONFIGURAR BOTÓN DE WHATSAPP
// ========================================

function configurarBotonWhatsApp() {
  const btnWhatsApp = document.getElementById("btnWhatsApp");

  if (!btnWhatsApp) {
    console.log("⚠️ Botón WhatsApp no encontrado");
    return;
  }

  btnWhatsApp.addEventListener("click", () => {
    console.log("📱 Generando mensaje de WhatsApp...");
    enviarPorWhatsApp();
  });
}

// ========================================
// ENVIAR POR WHATSAPP
// ========================================

function enviarPorWhatsApp() {
  // Obtener datos guardados
  const ventaID = new URLSearchParams(window.location.search).get("ventaID");
  const direccionEntrega = JSON.parse(
    localStorage.getItem("direccionEntrega") || "{}"
  );
  const referencias = localStorage.getItem("referencias") || "";
  const nombreCliente = localStorage.getItem("nombreUsuario") || "Cliente";

  // ⚠️ CAMBIAR ESTE NÚMERO POR EL DE TU NEGOCIO
  const numeroWhatsApp = "5215512345678"; // Sin espacios, con código de país (52 para México)

  // Verificar que tengamos los datos de la venta
  if (!datosVentaActual) {
    alert("Error: No se pudieron cargar los datos del pedido");
    return;
  }

  const { venta, items } = datosVentaActual;

  // Construir mensaje
  let mensaje = `🍰 *NUEVO PEDIDO - Postres Tepalcates*\n\n`;
  mensaje += `📦 *Pedido #${ventaID}*\n`;
  mensaje += `👤 *Cliente:* ${nombreCliente}\n\n`;

  // PRODUCTOS (usando datos reales)
  mensaje += `🛒 *PRODUCTOS:*\n`;
  items.forEach((item) => {
    mensaje += `• ${item.nombreProducto}\n`;
    mensaje += `  ${item.cantidad} x $${formatearPrecio(
      item.precioUnitario
    )} = $${formatearPrecio(item.subtotal)}\n`;
  });

  mensaje += `\n📍 *DIRECCIÓN DE ENTREGA:*\n`;
  mensaje += `${direccionEntrega.calle} ${direccionEntrega.numeroExterior}`;
  if (direccionEntrega.numeroInterior) {
    mensaje += ` ${direccionEntrega.numeroInterior}`;
  }
  mensaje += `\n`;
  mensaje += `${direccionEntrega.colonia || ""}\n`;
  mensaje += `${direccionEntrega.ciudad}, ${direccionEntrega.estado}\n`;
  mensaje += `CP: ${direccionEntrega.codigoPostal}\n`;

  if (referencias) {
    mensaje += `\n🗺️ *Referencias:* ${referencias}\n`;
  }

  mensaje += `\n💰 *TOTAL: $${formatearPrecio(venta.total)}*\n`;
  mensaje += `\n✅ Estado: PENDIENTE DE CONFIRMACIÓN`;

  // Codificar mensaje para URL
  const mensajeCodificado = encodeURIComponent(mensaje);

  // Construir URL de WhatsApp
  const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensajeCodificado}`;

  console.log("✅ Abriendo WhatsApp...");
  console.log("📝 Mensaje:", mensaje);

  // Abrir WhatsApp en nueva pestaña
  window.open(urlWhatsApp, "_blank");
}
