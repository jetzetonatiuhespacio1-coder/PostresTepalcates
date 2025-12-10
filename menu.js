// Configuración de la API
const API_URL = "http://localhost:3000";

// ========================================
// VARIABLES GLOBALES
// ========================================

let productosMenu = []; // Array de productos cargados
let carrito = []; // Array de productos en el carrito
let usuarioLogueado = null; // Información del usuario si está logueado

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  // Menú de productos
  gridProductos: document.getElementById("gridProductos"),
  loadingMenu: document.getElementById("loadingMenu"),
  errorMenu: document.getElementById("errorMenu"),
  errorMenuMensaje: document.getElementById("errorMenuMensaje"),
  noProductos: document.getElementById("noProductos"),

  // Carrito
  carritoSidebar: document.getElementById("carritoSidebar"),
  carritoOverlay: document.getElementById("carritoOverlay"),
  btnAbrirCarrito: document.getElementById("btnAbrirCarrito"),
  btnCarritoFlotante: document.getElementById("btnCarritoFlotante"),
  btnCerrarCarrito: document.getElementById("btnCerrarCarrito"),
  listaCarrito: document.getElementById("listaCarrito"),
  carritoVacio: document.getElementById("carritoVacio"),
  carritoFooter: document.getElementById("carritoFooter"),
  contadorCarrito: document.getElementById("contadorCarrito"),
  contadorCarritoFlotante: document.getElementById("contadorCarritoFlotante"),
  subtotalCarrito: document.getElementById("subtotalCarrito"),
  ivaCarrito: document.getElementById("ivaCarrito"),
  totalCarrito: document.getElementById("totalCarrito"),
  btnFinalizarPedido: document.getElementById("btnFinalizarPedido"),

  // Usuario
  btnUsuario: document.getElementById("btnUsuario"),
  iconoUsuario: document.getElementById("iconoUsuario"),
  textoUsuario: document.getElementById("textoUsuario"),

  // Menú mobile
  btnMenuMobile: document.getElementById("btnMenuMobile"),
  menuMobile: document.getElementById("menuMobile"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {
  console.log("🍰 Iniciando aplicación de menú...");

  // Verificar si hay usuario logueado
  verificarSesion();

  // Cargar productos del menú
  cargarProductos();

  // Cargar carrito guardado (si existe)
  cargarCarritoGuardado();

  // Event Listeners
  configurarEventListeners();
});

// ========================================
// CARGAR PRODUCTOS DESDE LA API
// ========================================

async function cargarProductos() {
  console.log("📥 Cargando productos del menú desde vista...");

  // Mostrar loading
  elementos.loadingMenu.classList.remove("hidden");
  elementos.errorMenu.classList.add("hidden");
  elementos.noProductos.classList.add("hidden");
  elementos.gridProductos.innerHTML = "";

  try {
    const response = await fetch(`${API_URL}/productos-disponibles`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();

    // Adaptar estructura de datos
    productosMenu = datos.productos.map((producto) => ({
      Id: producto.ProductoID,
      Nombre: producto.Nombre,
      Descripcion: producto.Descripcion,
      ImagePath: producto.ImagePath,
      Precio: producto.Precio,
      Stock: producto.UnidadMinimaDisponible,
      MaxDisponible: producto.UnidadMinimaDisponible,
    }));

    console.log(`✅ ${productosMenu.length} productos disponibles cargados`);
    console.log("📊 Productos con stock:", productosMenu);

    elementos.loadingMenu.classList.add("hidden");

    if (productosMenu.length === 0) {
      elementos.noProductos.classList.remove("hidden");
      return;
    }

    renderizarProductos();
  } catch (error) {
    console.error("❌ Error al cargar productos:", error);
    elementos.loadingMenu.classList.add("hidden");
    elementos.errorMenu.classList.remove("hidden");
    elementos.errorMenuMensaje.textContent =
      "Error al cargar el menú. Por favor, recarga la página.";
  }
}

// ========================================
// RENDERIZAR PRODUCTOS EN EL GRID
// ========================================

function renderizarProductos() {
  console.log("🎨 Renderizando productos...");

  elementos.gridProductos.innerHTML = "";

  productosMenu.forEach((producto) => {
    const cardProducto = crearCardProducto(producto);
    elementos.gridProductos.appendChild(cardProducto);
  });
}

// ========================================
// CREAR CARD DE PRODUCTO CON FLIP
// ========================================

function crearCardProducto(producto) {
  const card = document.createElement("div");
  card.className = "flip-card";
  card.dataset.productoId = producto.Id;

  const cardInner = document.createElement("div");
  cardInner.className = "flip-card-inner";

  // FRENTE de la card
  const cardFront = document.createElement("div");
  cardFront.className = "flip-card-front";

  const imagenUrl = producto.ImagePath || "Images/placeholder-frutas.jpg";

  // Badge de stock limitado
  const stockBadge =
    producto.Stock < 10
      ? `<div class="absolute top-3 right-3 bg-gradient-to-r from-red-500 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg animate-pulse flex items-center gap-1">
         <span>Solo ${producto.Stock - 1}</span>
       </div>`
      : "";

  cardFront.innerHTML = `
    ${stockBadge}
    <img src="${imagenUrl}" 
         alt="${escaparHTML(producto.Nombre)}" 
         class="producto-imagen"
         onerror="this.src='Images/placeholder-frutas.jpg'">
    <div class="producto-info">
        <h4 class="producto-nombre">${escaparHTML(producto.Nombre)}</h4>
        <p class="producto-precio">$${formatearPrecio(producto.Precio)}</p>
    </div>
    <div class="flip-indicator">
        👆 Toca para más info
    </div>
  `;

  // REVERSO
  const cardBack = document.createElement("div");
  cardBack.className = "flip-card-back";

  const descripcion = producto.Descripcion || "Delicioso postre artesanal";

  cardBack.innerHTML = `
    <div>
        <h4 class="text-2xl font-bold mb-4">${escaparHTML(producto.Nombre)}</h4>
        <p class="text-white text-opacity-90 mb-4 leading-relaxed">${escaparHTML(
          descripcion
        )}</p>
        <p class="text-3xl font-bold mb-6">$${formatearPrecio(
          producto.Precio
        )}</p>
    </div>
    <button class="btn-agregar" data-producto-id="${producto.Id}">
        <span>🛒</span>
        <span>Añadir al pedido</span>
    </button>
  `;

  cardInner.appendChild(cardFront);
  cardInner.appendChild(cardBack);
  card.appendChild(cardInner);

  card.addEventListener("click", (e) => {
    if (!e.target.closest(".btn-agregar")) {
      card.classList.toggle("flipped");
    }
  });

  const btnAgregar = cardBack.querySelector(".btn-agregar");
  btnAgregar.addEventListener("click", (e) => {
    e.stopPropagation();
    agregarAlCarrito(producto.Id);
  });

  return card;
}

// ========================================
// AGREGAR PRODUCTO AL CARRITO
// ========================================

function agregarAlCarrito(productoId) {
  console.log("🛒 Agregando producto al carrito:", productoId);

  if (!usuarioLogueado) {
    console.log("⚠️ Usuario no logueado, redirigiendo...");
    guardarCarritoEnStorage();

    const confirmacion = confirm(
      "🔒 Debes iniciar sesión para agregar productos al carrito.\n\n¿Deseas ir a la página de inicio de sesión?"
    );

    if (confirmacion) {
      window.location.href = "InicioSesion.html";
    }
    return;
  }

  const producto = productosMenu.find((p) => p.Id === productoId);

  if (!producto) {
    console.error("❌ Producto no encontrado");
    return;
  }

  const itemExistente = carrito.find((item) => item.producto.Id === productoId);

  if (itemExistente) {
    // Validar límite antes de incrementar
    const maxPermitido = producto.MaxDisponible - 1;

    if (itemExistente.cantidad >= maxPermitido) {
      mostrarNotificacion(
        `⚠️ Stock limitado: máximo ${maxPermitido} unidades de ${producto.Nombre}`
      );
      return;
    }

    itemExistente.cantidad++;
    console.log(`✅ Cantidad incrementada a ${itemExistente.cantidad}`);
  } else {
    carrito.push({
      producto: producto,
      cantidad: 1,
    });
    console.log("✅ Producto agregado al carrito");
  }

  actualizarCarrito();
  guardarCarritoEnStorage();
  mostrarNotificacion(`✅ ${producto.Nombre} agregado al carrito`);
  abrirCarrito();
}

// ========================================
// ACTUALIZAR CARRITO (UI)
// ========================================

function actualizarCarrito() {
  console.log("🔄 Actualizando carrito...");

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  elementos.contadorCarrito.textContent = totalItems;
  elementos.contadorCarritoFlotante.textContent = totalItems;

  elementos.listaCarrito.innerHTML = "";

  if (carrito.length === 0) {
    elementos.carritoVacio.classList.remove("hidden");
    elementos.carritoFooter.classList.add("hidden");
    return;
  }

  elementos.carritoVacio.classList.add("hidden");
  elementos.carritoFooter.classList.remove("hidden");

  carrito.forEach((item) => {
    const itemElement = crearItemCarrito(item);
    elementos.listaCarrito.appendChild(itemElement);
  });

  calcularTotales();
}

// ========================================
// CREAR ITEM DEL CARRITO (NUEVO)
// ========================================

function crearItemCarrito(item) {
  const div = document.createElement("div");
  div.className = "carrito-item";

  const maxPermitido = item.producto.MaxDisponible - 1;
  const llegaAlLimite = item.cantidad >= maxPermitido;

  div.innerHTML = `
    <img src="${item.producto.ImagePath || "Images/placeholder-frutas.jpg"}" 
         alt="${escaparHTML(item.producto.Nombre)}" 
         class="carrito-item-imagen"
         onerror="this.src='Images/placeholder-frutas.jpg'">
    <div class="carrito-item-info">
      <h4 class="carrito-item-nombre">${escaparHTML(item.producto.Nombre)}</h4>
      <p class="carrito-item-precio">$${formatearPrecio(
        item.producto.Precio
      )}</p>
      <div class="cantidad-controls">
        <button class="btn-cantidad" data-accion="decrementar" data-id="${
          item.producto.Id
        }">−</button>
        <span class="cantidad-valor">${item.cantidad}</span>
        <button class="btn-cantidad ${
          llegaAlLimite ? "opacity-50 cursor-not-allowed" : ""
        }" 
                data-accion="incrementar" 
                data-id="${item.producto.Id}"
                ${llegaAlLimite ? "disabled" : ""}>+</button>
      </div>
      ${
        llegaAlLimite
          ? `<p class="text-xs text-amber-600 mt-1">⚠️ Máximo: ${maxPermitido} unidades</p>`
          : ""
      }
    </div>
    <button class="btn-eliminar" data-id="${item.producto.Id}">🗑️</button>
  `;

  // Event listeners
  div.querySelectorAll(".btn-cantidad").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const accion = e.target.dataset.accion;
      const id = parseInt(e.target.dataset.id);
      const delta = accion === "incrementar" ? 1 : -1;
      cambiarCantidad(id, delta);
    });
  });

  div.querySelector(".btn-eliminar").addEventListener("click", (e) => {
    const id = parseInt(e.target.dataset.id);
    eliminarDelCarrito(id);
  });

  return div;
}

// ========================================
// CAMBIAR CANTIDAD DE PRODUCTO
// ========================================

function cambiarCantidad(productoId, delta) {
  const item = carrito.find((i) => i.producto.Id === productoId);

  if (!item) return;

  // Validación de límite de stock
  if (delta > 0) {
    const maxPermitido = item.producto.MaxDisponible - 1;

    console.log(`📊 Validando stock:`, {
      producto: item.producto.Nombre,
      cantidadActual: item.cantidad,
      maxPermitido: maxPermitido,
      disponibleTotal: item.producto.MaxDisponible,
    });

    if (item.cantidad >= maxPermitido) {
      console.log("⚠️ Límite de stock alcanzado");
      mostrarNotificacion(
        `⚠️ Stock limitado: máximo ${maxPermitido} unidades de ${item.producto.Nombre}`
      );
      return;
    }
  }

  item.cantidad += delta;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(productoId);
    return;
  }

  actualizarCarrito();
  guardarCarritoEnStorage();
}

// ========================================
// ELIMINAR DEL CARRITO
// ========================================

function eliminarDelCarrito(productoId) {
  console.log("🗑️ Eliminando producto del carrito:", productoId);
  carrito = carrito.filter((item) => item.producto.Id !== productoId);
  actualizarCarrito();
  guardarCarritoEnStorage();
}

// ========================================
// CALCULAR TOTALES
// ========================================

function calcularTotales() {
  const subtotal = carrito.reduce(
    (sum, item) => sum + item.producto.Precio * item.cantidad,
    0
  );
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  elementos.subtotalCarrito.textContent = formatearMoneda(subtotal);
  elementos.ivaCarrito.textContent = formatearMoneda(iva);
  elementos.totalCarrito.textContent = formatearMoneda(total);
}

function calcularTotal() {
  const subtotal = carrito.reduce(
    (sum, item) => sum + item.producto.Precio * item.cantidad,
    0
  );
  return subtotal * 1.16;
}

// ========================================
// ABRIR/CERRAR CARRITO
// ========================================

function abrirCarrito() {
  elementos.carritoSidebar.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  elementos.carritoSidebar.offsetHeight;
}

function cerrarCarrito() {
  setTimeout(() => {
    elementos.carritoSidebar.classList.add("hidden");
  }, 300);
  document.body.style.overflow = "";
}

// ========================================
// GUARDAR/CARGAR CARRITO EN LOCALSTORAGE
// ========================================

function guardarCarritoEnStorage() {
  try {
    localStorage.setItem("carrito", JSON.stringify(carrito));
    console.log("💾 Carrito guardado en localStorage");
  } catch (error) {
    console.error("❌ Error al guardar carrito:", error);
  }
}

function cargarCarritoGuardado() {
  try {
    const carritoGuardado = localStorage.getItem("carrito");
    if (carritoGuardado) {
      carrito = JSON.parse(carritoGuardado);
      console.log("✅ Carrito cargado desde localStorage");
      actualizarCarrito();
    }
  } catch (error) {
    console.error("❌ Error al cargar carrito:", error);
    localStorage.removeItem("carrito");
  }
}

// ========================================
// VERIFICAR SESIÓN
// ========================================

function verificarSesion() {
  const usuario = localStorage.getItem("usuario");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");

  if (usuario && sessionID && rol === "CLIENTE") {
    usuarioLogueado = JSON.parse(usuario);
    const nombreCompleto =
      usuarioLogueado.nombreCompleto || usuarioLogueado.nombre || "Usuario";

    elementos.textoUsuario.textContent = nombreCompleto.split(" ")[0];
    elementos.iconoUsuario.textContent = "👋";

    console.log("✅ Usuario logueado:", nombreCompleto);
  } else {
    elementos.textoUsuario.textContent = "Ingresar";
    elementos.iconoUsuario.textContent = "👤";
    console.log("ℹ️ Usuario no logueado");
  }
}

// ========================================
// GESTIÓN DE SESIÓN DE USUARIO
// ========================================

const btnUsuario = document.getElementById("btnUsuario");
const textoUsuario = document.getElementById("textoUsuario");
const iconoUsuario = document.getElementById("iconoUsuario");
const menuUsuario = document.getElementById("menuUsuario");
const nombreUsuarioMenu = document.getElementById("nombreUsuarioMenu");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

btnUsuario.addEventListener("click", (e) => {
  e.stopPropagation();

  const usuario = localStorage.getItem("usuario");

  if (usuario) {
    menuUsuario.classList.toggle("hidden");
  } else {
    window.location.href = "InicioSesion.html";
  }
});

document.addEventListener("click", (e) => {
  if (!menuUsuario.classList.contains("hidden")) {
    menuUsuario.classList.add("hidden");
  }
});

menuUsuario.addEventListener("click", (e) => {
  e.stopPropagation();
});

btnCerrarSesion.addEventListener("click", async () => {
  console.log("🚪 Iniciando cierre de sesión...");
  menuUsuario.classList.add("hidden");
  mostrarModalConfirmacion();
});

function mostrarModalConfirmacion() {
  const modal = document.createElement("div");
  modal.className =
    "fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center p-4";
  modal.innerHTML = `
    <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6 transform transition-all">
      <div class="text-center mb-6">
        <div class="text-6xl mb-4">👋</div>
        <h3 class="text-2xl font-bold text-gray-800 mb-2">¿Cerrar sesión?</h3>
        <p class="text-gray-600">¿Estás seguro de que deseas cerrar sesión?</p>
      </div>
      
      <div class="flex gap-3">
        <button
          id="btnCancelarLogout"
          class="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg transition"
        >
          Cancelar
        </button>
        <button
          id="btnConfirmarLogout"
          class="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition"
        >
          Cerrar Sesión
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  setTimeout(() => {
    modal.querySelector("div").style.transform = "scale(1)";
  }, 10);

  document.getElementById("btnCancelarLogout").addEventListener("click", () => {
    modal.remove();
  });

  document
    .getElementById("btnConfirmarLogout")
    .addEventListener("click", async () => {
      await cerrarSesion();
      modal.remove();
    });
}

async function cerrarSesion() {
  const sessionID = localStorage.getItem("sessionID");
  const usuarioID = localStorage.getItem("usuarioID");

  try {
    console.log("📤 Enviando petición de logout...");

    const response = await fetch(`${API_URL}/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionID: sessionID,
        usuarioID: parseInt(usuarioID),
      }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log("✅ Logout exitoso en el servidor");
    } else {
      console.log("⚠️ Error en logout del servidor:", data.message);
    }
  } catch (error) {
    console.error("❌ Error al cerrar sesión:", error);
  } finally {
    console.log("🧹 Limpiando localStorage...");
    localStorage.clear();

    console.log("🔄 Redirigiendo a login...");
    window.location.href = "InicioSesion.html";
  }
}

// ========================================
// FINALIZAR PEDIDO - JSON VENTA
// ========================================

elementos.btnFinalizarPedido.addEventListener("click", () => {
  console.log("🛒 Botón Finalizar Pedido clickeado");

  // Validar que haya productos
  if (carrito.length === 0) {
    alert(
      "El carrito está vacío. Agrega productos antes de finalizar el pedido."
    );
    return;
  }

  // Validar sesión
  const usuarioID = localStorage.getItem("usuarioID");
  if (!usuarioID) {
    alert("Debes iniciar sesión para realizar un pedido.");
    window.location.href = "InicioSesion.html";
    return;
  }

  // Guardar carrito en localStorage (por si acaso)
  guardarCarritoEnStorage();

  // Redirigir a página de datos de entrega
  console.log("📍 Redirigiendo a datos de entrega...");
  window.location.href = "datos-entrega.html";
});

console.log("✅ Botón Finalizar Pedido configurado");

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

function mostrarNotificacion(mensaje) {
  const notif = document.createElement("div");
  notif.textContent = mensaje;
  notif.className =
    "fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce";
  document.body.appendChild(notif);

  setTimeout(() => {
    notif.remove();
  }, 2000);
}

// ========================================
// CONFIGURAR EVENT LISTENERS
// ========================================

function configurarEventListeners() {
  elementos.btnAbrirCarrito.addEventListener("click", abrirCarrito);
  elementos.btnCarritoFlotante.addEventListener("click", abrirCarrito);
  elementos.btnCerrarCarrito.addEventListener("click", cerrarCarrito);
  elementos.carritoOverlay.addEventListener("click", cerrarCarrito);

  elementos.btnMenuMobile.addEventListener("click", () => {
    elementos.menuMobile.classList.toggle("hidden");
  });
}
