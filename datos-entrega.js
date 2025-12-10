// Configuración de la API
const API_URL = "http://localhost:3000";

// ========================================
// VARIABLES GLOBALES
// ========================================

let carrito = [];
let direccionesUsuario = [];
let direccionSeleccionada = null;
let usuarioID = null;

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  loading: document.getElementById("loadingDatos"),
  contenido: document.getElementById("contenidoDatos"),
  error: document.getElementById("errorDatos"),
  errorMensaje: document.getElementById("errorMensaje"),

  // Resumen del pedido
  resumenPedido: document.getElementById("resumenPedido"),
  totalPedido: document.getElementById("totalPedido"),

  // Direcciones existentes
  seccionDireccionesExistentes: document.getElementById(
    "seccionDireccionesExistentes"
  ),
  selectDireccion: document.getElementById("selectDireccion"),
  direccionPreview: document.getElementById("direccionSeleccionadaPreview"),

  // Formulario nueva dirección
  formularioNuevaDireccion: document.getElementById("formularioNuevaDireccion"),
  inputCalle: document.getElementById("inputCalle"),
  inputNumExterior: document.getElementById("inputNumExterior"),
  inputNumInterior: document.getElementById("inputNumInterior"),
  inputCP: document.getElementById("inputCP"),
  inputColonia: document.getElementById("inputColonia"),
  inputCiudad: document.getElementById("inputCiudad"),
  inputEstado: document.getElementById("inputEstado"),
  inputReferencias: document.getElementById("inputReferencias"),
  checkPredeterminada: document.getElementById("checkPredeterminada"),

  // Botones
  btnVolver: document.getElementById("btnVolver"),
  btnConfirmarPedido: document.getElementById("btnConfirmarPedido"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
  console.log("📍 Iniciando página de datos de entrega...");

  // Verificar sesión
  usuarioID = localStorage.getItem("usuarioID");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");

  if (!usuarioID || !sessionID || rol !== "CLIENTE") {
    console.log("⚠️ Usuario no logueado");
    alert("Debes iniciar sesión para continuar con tu pedido.");
    window.location.href = "InicioSesion.html";
    return;
  }

  // Cargar carrito desde localStorage
  cargarCarrito();

  if (carrito.length === 0) {
    alert("El carrito está vacío. Agrega productos antes de continuar.");
    window.location.href = "index.html";
    return;
  }

  // Mostrar resumen del pedido
  mostrarResumenPedido();

  // Cargar direcciones del usuario
  await cargarDirecciones();

  // Configurar event listeners
  configurarEventListeners();

  // Mostrar contenido
  elementos.loading.classList.add("hidden");
  elementos.contenido.classList.remove("hidden");
});

// ========================================
// CARGAR CARRITO
// ========================================

function cargarCarrito() {
  try {
    const carritoGuardado = localStorage.getItem("carrito");
    if (carritoGuardado) {
      carrito = JSON.parse(carritoGuardado);
      console.log("✅ Carrito cargado:", carrito.length, "items");
    }
  } catch (error) {
    console.error("❌ Error al cargar carrito:", error);
    carrito = [];
  }
}

// ========================================
// MOSTRAR RESUMEN DEL PEDIDO
// ========================================

function mostrarResumenPedido() {
  console.log("🎨 Mostrando resumen del pedido...");

  elementos.resumenPedido.innerHTML = "";

  carrito.forEach((item) => {
    const div = document.createElement("div");
    div.className = "flex justify-between text-gray-700";
    div.innerHTML = `
      <span>${item.cantidad}x ${escaparHTML(item.producto.Nombre)}</span>
      <span class="font-semibold">$${formatearPrecio(
        item.producto.Precio * item.cantidad
      )}</span>
    `;
    elementos.resumenPedido.appendChild(div);
  });

  const total = calcularTotal();
  elementos.totalPedido.textContent = formatearMoneda(total);
}

// ========================================
// CARGAR DIRECCIONES
// ========================================

async function cargarDirecciones() {
  console.log("📥 Cargando direcciones del usuario...");

  try {
    const response = await fetch(`${API_URL}/direcciones/${usuarioID}`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    if (!datos.success) {
      throw new Error(datos.message);
    }

    direccionesUsuario = datos.direcciones;
    console.log(`✅ ${direccionesUsuario.length} direcciones cargadas`);

    // Si tiene direcciones, mostrar selector
    if (direccionesUsuario.length > 0) {
      mostrarSelectorDirecciones();
    } else {
      console.log("ℹ️ Usuario sin direcciones, mostrar solo formulario");
      elementos.formularioNuevaDireccion.classList.remove("hidden");
    }
  } catch (error) {
    console.error("❌ Error al cargar direcciones:", error);
    // Continuar mostrando solo el formulario
    elementos.formularioNuevaDireccion.classList.remove("hidden");
  }
}

// ========================================
// MOSTRAR SELECTOR DE DIRECCIONES
// ========================================

function mostrarSelectorDirecciones() {
  console.log("🎨 Mostrando selector de direcciones...");

  elementos.seccionDireccionesExistentes.classList.remove("hidden");

  // Limpiar opciones previas (excepto las primeras 2)
  while (elementos.selectDireccion.options.length > 2) {
    elementos.selectDireccion.remove(2);
  }

  // Agregar direcciones al select
  direccionesUsuario.forEach((dir) => {
    const option = document.createElement("option");
    option.value = dir.direccionID;

    const texto = `${dir.calle} ${dir.numeroExterior}${
      dir.numeroInterior ? " " + dir.numeroInterior : ""
    }, ${dir.colonia || ""}, ${dir.ciudad}`;

    option.textContent = dir.esPredeterminada ? `⭐ ${texto}` : texto;

    elementos.selectDireccion.appendChild(option);
  });

  // Seleccionar la predeterminada automáticamente
  const predeterminada = direccionesUsuario.find((d) => d.esPredeterminada);
  if (predeterminada) {
    elementos.selectDireccion.value = predeterminada.direccionID;
    mostrarPreviewDireccion(predeterminada);
  }
}

// ========================================
// MOSTRAR PREVIEW DE DIRECCIÓN
// ========================================

function mostrarPreviewDireccion(direccion) {
  elementos.direccionPreview.classList.remove("hidden");
  elementos.direccionPreview.innerHTML = `
    <div class="flex items-start gap-3">
      <span class="text-3xl">📍</span>
      <div class="flex-1">
        <p class="font-semibold text-gray-800 text-lg">${direccion.calle} ${
    direccion.numeroExterior
  }${direccion.numeroInterior ? " " + direccion.numeroInterior : ""}</p>
        <p class="text-gray-600">${direccion.colonia || ""}</p>
        <p class="text-gray-600">${direccion.ciudad}, ${direccion.estado}</p>
        <p class="text-gray-600">CP: ${direccion.codigoPostal}</p>
      </div>
      ${direccion.esPredeterminada ? '<span class="text-2xl">⭐</span>' : ""}
    </div>
  `;

  direccionSeleccionada = direccion;
  elementos.formularioNuevaDireccion.classList.add("hidden");
}

// ========================================
// CONFIGURAR EVENT LISTENERS
// ========================================

function configurarEventListeners() {
  // Select de dirección
  elementos.selectDireccion.addEventListener("change", (e) => {
    const valor = e.target.value;

    if (valor === "nueva") {
      // Mostrar formulario de nueva dirección
      elementos.direccionPreview.classList.add("hidden");
      elementos.formularioNuevaDireccion.classList.remove("hidden");
      direccionSeleccionada = null;
      limpiarFormulario();
    } else if (valor === "") {
      // Sin selección
      elementos.direccionPreview.classList.add("hidden");
      elementos.formularioNuevaDireccion.classList.add("hidden");
      direccionSeleccionada = null;
    } else {
      // Dirección existente seleccionada
      const dir = direccionesUsuario.find(
        (d) => d.direccionID === parseInt(valor)
      );
      if (dir) {
        mostrarPreviewDireccion(dir);
      }
    }
  });

  // Solo números en CP
  elementos.inputCP.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, "").slice(0, 5);
  });

  // Botón volver
  elementos.btnVolver.addEventListener("click", () => {
    window.location.href = "index.html";
  });

  // Botón confirmar pedido
  elementos.btnConfirmarPedido.addEventListener("click", confirmarPedido);
}

// ========================================
// CONFIRMAR PEDIDO
// ========================================

async function confirmarPedido() {
  console.log("✅ Confirmando pedido...");

  // Validar que tenga dirección seleccionada o nueva
  if (!direccionSeleccionada && !validarFormularioNuevo()) {
    return;
  }

  // Si no tiene dirección seleccionada, crear una nueva
  if (!direccionSeleccionada) {
    const nuevaDireccionCreada = await crearNuevaDireccion();
    if (!nuevaDireccionCreada) {
      return; // Error al crear dirección
    }
  }

  // Ahora sí, crear la venta
  await crearVenta();
}

// ========================================
// VALIDAR FORMULARIO
// ========================================

function validarFormularioNuevo() {
  const calle = elementos.inputCalle.value.trim();
  const numExt = elementos.inputNumExterior.value.trim();
  const cp = elementos.inputCP.value.trim();
  const colonia = elementos.inputColonia.value.trim();
  const ciudad = elementos.inputCiudad.value.trim();
  const estado = elementos.inputEstado.value.trim();

  if (!calle || !numExt || !cp || !colonia || !ciudad || !estado) {
    mostrarError(
      "Por favor completa todos los campos obligatorios de la dirección"
    );
    return false;
  }

  if (!/^\d{5}$/.test(cp)) {
    mostrarError("El código postal debe tener 5 dígitos");
    return false;
  }

  return true;
}

// ========================================
// CREAR NUEVA DIRECCIÓN
// ========================================

async function crearNuevaDireccion() {
  console.log("📍 Creando nueva dirección...");

  const datosDireccion = {
    usuarioID: parseInt(usuarioID),
    calle: elementos.inputCalle.value.trim(),
    numeroExterior: elementos.inputNumExterior.value.trim(),
    numeroInterior: elementos.inputNumInterior.value.trim() || null,
    colonia: elementos.inputColonia.value.trim(),
    ciudad: elementos.inputCiudad.value.trim(),
    estado: elementos.inputEstado.value.trim(),
    codigoPostal: elementos.inputCP.value.trim(),
    pais: "México",
    esPredeterminada: elementos.checkPredeterminada.checked,
  };

  try {
    const response = await fetch(`${API_URL}/agregar-direccion`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(datosDireccion),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al guardar dirección");
    }

    console.log("✅ Dirección guardada con ID:", data.direccionID);

    // Guardar dirección seleccionada para usarla en WhatsApp
    direccionSeleccionada = {
      direccionID: data.direccionID,
      ...datosDireccion,
    };

    return true;
  } catch (error) {
    console.error("❌ Error al crear dirección:", error);
    mostrarError(error.message);
    return false;
  }
}

// ========================================
// CREAR VENTA
// ========================================

async function crearVenta() {
  console.log("🛒 Creando venta...");

  elementos.btnConfirmarPedido.disabled = true;
  elementos.btnConfirmarPedido.textContent = "Procesando...";

  try {
    const productos = carrito.map((item) => ({
      ProductoID: item.producto.Id,
      Cantidad: item.cantidad,
    }));

    console.log("📦 PRODUCTOS GENERADOS PARA ENVIAR:");
    console.log(JSON.stringify(productos, null, 2));
    console.log("📦 CARRITO ORIGINAL:");
    console.log(JSON.stringify(carrito, null, 2));

    const response = await fetch(`${API_URL}/crear-venta`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        usuarioID: parseInt(usuarioID),
        productos: productos,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al crear venta");
    }

    console.log("✅ Venta creada con ID:", data.ventaID);

    // Guardar referencias y ventaID para la página de confirmación
    localStorage.setItem(
      "referencias",
      elementos.inputReferencias.value.trim()
    );
    localStorage.setItem("ventaID", data.ventaID);
    localStorage.setItem(
      "direccionEntrega",
      JSON.stringify(direccionSeleccionada)
    );

    // Limpiar carrito
    localStorage.removeItem("carrito");

    // Redirigir a confirmación
    window.location.href = `confirmacion.html?ventaID=${data.ventaID}`;
  } catch (error) {
    console.error("❌ Error al crear venta:", error);
    mostrarError(error.message);
    elementos.btnConfirmarPedido.disabled = false;
    elementos.btnConfirmarPedido.textContent = "Confirmar Pedido →";
  }
}

// ========================================
// FUNCIONES DE UTILIDAD
// ========================================

function calcularTotal() {
  const subtotal = carrito.reduce(
    (sum, item) => sum + item.producto.Precio * item.cantidad,
    0
  );
  return subtotal * 1.16; // Con IVA
}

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

function mostrarError(mensaje) {
  elementos.error.classList.remove("hidden");
  elementos.errorMensaje.textContent = mensaje;

  // Scroll al error
  elementos.error.scrollIntoView({ behavior: "smooth", block: "center" });

  // Auto-ocultar después de 5 segundos
  setTimeout(() => {
    elementos.error.classList.add("hidden");
  }, 5000);
}

function limpiarFormulario() {
  elementos.inputCalle.value = "";
  elementos.inputNumExterior.value = "";
  elementos.inputNumInterior.value = "";
  elementos.inputCP.value = "";
  elementos.inputColonia.value = "";
  elementos.inputCiudad.value = "";
  elementos.inputEstado.value = "";
  elementos.inputReferencias.value = "";
  elementos.checkPredeterminada.checked = false;
}
