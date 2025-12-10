// Configuración de la API
const API_URL = "http://localhost:3000";

// Referencias a elementos del DOM
const elementos = {
  container: document.getElementById("productosContainer"),
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  errorMessage: document.getElementById("errorMessage"),
  noProductos: document.getElementById("noProductos"),
  totalProductos: document.getElementById("totalProductos"),
  btnRecargar: document.getElementById("btnRecargar"),
  btnAgregar: document.getElementById("btnAgregar"),
  btnExportar: document.getElementById("btnExportar"),
  selectorTabla: document.getElementById("selectorTabla"),

  // Modal
  modal: document.getElementById("modalProducto"),
  modalTitulo: document.getElementById("modalTitulo"),
  formProducto: document.getElementById("formProducto"),
  btnCerrarModal: document.getElementById("btnCerrarModal"),
  btnCancelar: document.getElementById("btnCancelar"),
  btnGuardar: document.getElementById("btnGuardar"),
  inputNombre: document.getElementById("inputNombre"),
  inputPrecio: document.getElementById("inputPrecio"),
  errorFormulario: document.getElementById("errorFormulario"),
  errorFormularioMensaje: document.getElementById("errorFormularioMensaje"),
};

// Variable para controlar si el modal está en modo "agregar" o "editar"
let modoModal = "agregar"; // Puede ser 'agregar' o 'editar'
let productoEditandoId = null; // ID del producto que se está editando
let tablaActual = "ProductosInventario";

//Configuración de las tablas o Mapeo

// Configuración de campos por tabla
const configuracionTablas = {
  ProductosInventario: {
    nombreTabla: "Productos Inventario",
    campoId: "ProductoID",
    campos: [
      { key: "ProductoID", label: "ID", tipo: "numero" },
      { key: "SKU", label: "SKU", tipo: "texto" },
      { key: "Nombre", label: "Nombre", tipo: "texto" },
      { key: "Descripcion", label: "Descripción", tipo: "texto" },
      { key: "Categoria", label: "Categoría", tipo: "texto" },
      { key: "UnidadMedida", label: "Unidad", tipo: "texto" },
      { key: "Cantidad", label: "Stock", tipo: "numero" },
      { key: "StockMinimo", label: "Stock Mín.", tipo: "numero" },
      { key: "PrecioCosto", label: "P. Costo", tipo: "moneda" },
      { key: "PrecioVenta", label: "P. Venta", tipo: "moneda" },
      { key: "FechaVencimiento", label: "Vencimiento", tipo: "fecha" },
      { key: "Activo", label: "Activo", tipo: "boolean" },
    ],
    camposEditables: [
      "SKU",
      "Nombre",
      "Descripcion",
      "Categoria",
      "UnidadMedida",
      "Cantidad",
      "StockMinimo",
      "CantidadReorden",
      "PrecioCosto",
      "PrecioVenta",
      "Lote",
      "FechaVencimiento",
    ],
  },
  MovimientosStock: {
    nombreTabla: "Movimientos de Stock",
    campoId: "MovimientoID",
    campos: [
      { key: "MovimientoID", label: "ID", tipo: "numero" },
      { key: "ProductoID", label: "Producto", tipo: "numero" },
      { key: "FechaMovimiento", label: "Fecha", tipo: "fecha" },
      { key: "TipoMovimiento", label: "Tipo", tipo: "texto" },
      { key: "Signo", label: "Signo", tipo: "texto" },
      { key: "Cantidad", label: "Cantidad", tipo: "numero" },
      { key: "UnidadMedida", label: "Unidad", tipo: "texto" },
      { key: "CostoUnitario", label: "Costo Unit.", tipo: "moneda" },
      { key: "CostoTotal", label: "Costo Total", tipo: "moneda" },
      { key: "StockAntes", label: "Stock Antes", tipo: "numero" },
      { key: "StockDespues", label: "Stock Después", tipo: "numero" },
      { key: "Responsable", label: "Responsable", tipo: "texto" },
      { key: "Motivo", label: "Motivo", tipo: "texto" },
    ],
    camposEditables: [
      "ProductoID",
      "TipoMovimiento",
      "Cantidad",
      "CostoUnitario",
      "Responsable",
      "Motivo",
      "Comentarios",
    ],
  },
  ProductosPrueba: {
    nombreTabla: "Productos en Venta",
    campoId: "Id",
    campos: [
      { key: "Id", label: "ID", tipo: "numero" },
      { key: "Nombre", label: "Nombre", tipo: "texto" },
      { key: "Precio", label: "Precio", tipo: "moneda" },
      { key: "FechaRegistro", label: "Fecha", tipo: "fecha" },
      { key: "HoraRegistro", label: "Hora", tipo: "hora" },
    ],
    camposEditables: ["Nombre", "Precio"],
  },
};

/**
 * Función principal para cargar productos desde la API
 */
async function cargarProductos() {
  mostrarLoading(true);
  ocultarError();
  elementos.noProductos.classList.add("hidden");
  elementos.container.innerHTML = "";

  try {
    // Cambiar la URL para incluir la tabla actual
    const response = await fetch(`${API_URL}/productos/${tablaActual}`);

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const datos = await response.json();
    const productos = datos.data;

    mostrarLoading(false);
    actualizarContador(productos.length);

    if (productos.length === 0) {
      elementos.noProductos.classList.remove("hidden");
      return;
    }

    renderizarProductos(productos);
  } catch (err) {
    mostrarLoading(false);
    mostrarError(err.message);
    console.error("Error al cargar productos:", err);
  }
}

/**
 * Cambiar de tabla
 */
function cambiarTabla() {
  const tablaSeleccionada = elementos.selectorTabla.value;

  console.log("📋 Cambiando a tabla:", tablaSeleccionada);

  // Actualizar variable global
  tablaActual = tablaSeleccionada;

  // Recargar productos de la nueva tabla
  cargarProductos();
}

/**
 * Renderizar productos en vista de lista (Tabla)
 */
function renderizarProductos(productos) {
  const config = configuracionTablas[tablaActual];

  // Crear tabla
  const tabla = document.createElement("table");
  tabla.className =
    "tabla-productos w-full bg-white rounded-lg shadow-md overflow-hidden";

  // Crear encabezado de tabla
  const thead = document.createElement("thead");
  thead.className = "bg-blue-600 text-white";

  let encabezadosHTML = "<tr>";
  config.campos.forEach((campo) => {
    encabezadosHTML += `<th class="px-4 py-3 text-left font-semibold text-sm">${campo.label}</th>`;
  });
  encabezadosHTML +=
    '<th class="px-4 py-3 text-center font-semibold text-sm">Acciones</th></tr>';
  thead.innerHTML = encabezadosHTML;

  // Crear cuerpo de tabla
  const tbody = document.createElement("tbody");
  tbody.className = "divide-y divide-gray-200";

  productos.forEach((producto, index) => {
    const fila = crearFilaProducto(producto, index);
    tbody.appendChild(fila);
  });

  // Ensamblar tabla
  tabla.appendChild(thead);
  tabla.appendChild(tbody);
  elementos.container.appendChild(tabla);
}

/**
 * Crear fila de producto para vista de lista
 */
function crearFilaProducto(producto, index) {
  const config = configuracionTablas[tablaActual];
  const idProducto = producto[config.campoId];

  const fila = document.createElement("tr");
  fila.id = `producto-fila-${idProducto}`;

  // Alternar colores de fila
  fila.className =
    index % 2 === 0
      ? "bg-white hover:bg-blue-50 transition-colors duration-200"
      : "bg-gray-50 hover:bg-blue-50 transition-colors duration-200";

  fila.dataset.productoId = idProducto;

  // Crear celdas según configuración
  let celdasHTML = "";
  config.campos.forEach((campo) => {
    const valor = producto[campo.key];
    const valorFormateado = formatearValor(valor, campo.tipo);
    celdasHTML += `<td class="px-4 py-3 text-sm text-gray-900">${valorFormateado}</td>`;
  });

  // Celda de acciones
  celdasHTML += `
        <td class="px-4 py-3 text-center">
            <div class="flex gap-2 justify-center">
                <button class="btn-editar bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-xs font-semibold transition duration-200"
                        data-id="${idProducto}">
                    ✏️
                </button>
                <button class="btn-eliminar bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs font-semibold transition duration-200"
                        data-id="${idProducto}">
                    🗑️
                </button>
            </div>
        </td>
    `;

  fila.innerHTML = celdasHTML;

  // Agregar event listeners
  const btnEditar = fila.querySelector(".btn-editar");
  const btnEliminar = fila.querySelector(".btn-eliminar");

  btnEditar.addEventListener("click", () => editarProducto(idProducto));
  btnEliminar.addEventListener("click", () =>
    eliminarProducto(idProducto, producto[config.campos[1].key] || "producto")
  );

  return fila;
}

/**
 * Abrir modal para agregar un nuevo producto
 */
function agregarProducto() {
  // Configurar modal en modo AGREGAR
  modoModal = "agregar";
  productoEditandoId = null;

  // Cambiar título del modal
  elementos.modalTitulo.textContent = "Agregar Producto";

  // Cambiar texto del botón
  elementos.btnGuardar.textContent = "💾 Guardar Producto";

  // Limpiar formulario
  elementos.formProducto.reset();

  // Ocultar mensaje de error
  elementos.errorFormulario.classList.add("hidden");

  // Mostrar modal
  elementos.modal.classList.remove("hidden");

  // Enfocar el primer campo
  elementos.inputNombre.focus();
}

/**
 * Cerrar el modal
 */
function cerrarModal() {
  elementos.modal.classList.add("hidden");
  elementos.formProducto.reset();
  elementos.errorFormulario.classList.add("hidden");

  // Resetear variables del modal
  modoModal = "agregar";
  productoEditandoId = null;
}

/**
 * Guardar producto (agregar nuevo o actualizar existente)
 */
async function guardarProducto(event) {
  event.preventDefault();

  const nombre = elementos.inputNombre.value.trim();
  const precio = parseFloat(elementos.inputPrecio.value);

  // Validación
  if (!nombre) {
    mostrarErrorFormulario("El nombre del producto es obligatorio");
    return;
  }

  if (isNaN(precio) || precio <= 0) {
    mostrarErrorFormulario("El precio debe ser un número mayor a 0");
    return;
  }

  // Deshabilitar botón mientras se guarda
  elementos.btnGuardar.disabled = true;
  const textoOriginal = elementos.btnGuardar.textContent;
  elementos.btnGuardar.textContent = "⏳ Guardando...";

  try {
    if (modoModal === "agregar") {
      // MODO AGREGAR
      await agregarProductoAPI(nombre, precio);
    } else {
      // MODO EDITAR
      await editarProductoAPI(productoEditandoId, nombre, precio);
    }
  } catch (err) {
    console.error("Error al guardar producto:", err);
    mostrarErrorFormulario(err.message);
  } finally {
    elementos.btnGuardar.disabled = false;
    elementos.btnGuardar.textContent = textoOriginal;
  }
}

/**
 * Agregar producto a través de la API
 */
async function agregarProductoAPI(nombre, precio) {
  const response = await fetch(`${API_URL}/agregar-productos/${tablaActual}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nombre: nombre,
      precio: precio,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Error al guardar el producto");
  }

  const resultado = await response.json();
  console.log("✅ Producto agregado:", resultado);

  cerrarModal();
  await cargarProductos();
  mostrarNotificacion("✅ Producto agregado exitosamente", "success");
}

/**
 * Editar producto a través de la API
 */
async function editarProductoAPI(id, nombre, precio) {
  const response = await fetch(
    `${API_URL}/editar-producto/${tablaActual}/${id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        nombre: nombre,
        precio: precio,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Error al actualizar el producto");
  }

  const resultado = await response.json();
  console.log("✅ Producto actualizado:", resultado);

  cerrarModal();
  await cargarProductos();
  mostrarNotificacion("✅ Producto actualizado exitosamente", "success");
}

/**
 * Mostrar error en el formulario
 */
function mostrarErrorFormulario(mensaje) {
  elementos.errorFormulario.classList.remove("hidden");
  elementos.errorFormularioMensaje.textContent = mensaje;
}

// Modal - Cerrar
elementos.btnCerrarModal.addEventListener("click", cerrarModal);
elementos.btnCancelar.addEventListener("click", cerrarModal);

// Cerrar modal al hacer clic fuera de él
elementos.modal.addEventListener("click", (e) => {
  if (e.target === elementos.modal) {
    cerrarModal();
  }
});

// Modal - Guardar producto
elementos.formProducto.addEventListener("submit", guardarProducto);

/**
 * Abrir modal para editar un producto existente
 */
async function editarProducto(id) {
  console.log("Editando producto con ID:", id);

  // Configurar modal en modo EDITAR
  modoModal = "editar";
  productoEditandoId = id;

  // Cambiar título del modal
  elementos.modalTitulo.textContent = "Editar Producto";

  // Cambiar texto del botón
  elementos.btnGuardar.textContent = "💾 Actualizar Producto";

  // Obtener datos del producto desde el DOM
  const fila = document.getElementById(`producto-fila-${id}`);

  if (!fila) {
    alert("❌ Error: No se encontró el producto");
    return;
  }

  // Extraer datos de las celdas de la fila
  const celdas = fila.querySelectorAll("td");
  const nombre = celdas[1].textContent.trim(); // Columna Nombre
  const precioTexto = celdas[2].textContent.trim(); // Columna Precio
  const precio = precioTexto.replace("$", "").trim(); // Quitar el símbolo $

  // Llenar el formulario con los datos actuales
  elementos.inputNombre.value = nombre;
  elementos.inputPrecio.value = precio;

  // Ocultar mensaje de error
  elementos.errorFormulario.classList.add("hidden");

  // Mostrar modal
  elementos.modal.classList.remove("hidden");

  // Enfocar el primer campo
  elementos.inputNombre.focus();
}
/**
 * Función para eliminar un producto
 */
async function eliminarProducto(id, nombre) {
  const confirmacion = confirm(
    `¿Estás seguro de eliminar el producto "${nombre}"?\n\nEsta acción no se puede deshacer.`
  );

  if (!confirmacion) {
    return;
  }

  // Deshabilitar todos los botones de eliminar temporalmente
  const botonesEliminar = document.querySelectorAll(".btn-eliminar");
  botonesEliminar.forEach((btn) => (btn.disabled = true));

  try {
    console.log("Eliminando producto ID:", id);

    const response = await fetch(
      `${API_URL}/eliminar-producto/${tablaActual}/${id}`,
      {
        method: "DELETE",
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Error al eliminar el producto");
    }

    const resultado = await response.json();
    console.log("✅ Producto eliminado:", resultado);

    // Animación de salida antes de eliminar la fila del DOM
    const fila = document.getElementById(`producto-fila-${id}`);
    if (fila) {
      fila.style.transition = "all 0.3s ease";
      fila.style.opacity = "0";
      fila.style.transform = "translateX(-20px)";

      // Esperar a que termine la animación
      setTimeout(() => {
        fila.remove();

        // Actualizar el contador
        const totalActual = parseInt(elementos.totalProductos.textContent);
        actualizarContador(totalActual - 1);

        // Si no quedan productos, mostrar mensaje
        const tabla = document.querySelector(".tabla-productos");
        if (tabla && tabla.querySelector("tbody").children.length === 0) {
          elementos.container.innerHTML = "";
          elementos.noProductos.classList.remove("hidden");
        }
      }, 300);
    }

    // Mostrar mensaje de éxito
    mostrarNotificacion("✅ Producto eliminado exitosamente", "success");
  } catch (err) {
    console.error("Error al eliminar producto:", err);
    mostrarError(err.message);
    alert("❌ Error al eliminar el producto: " + err.message);
  } finally {
    // Rehabilitar botones
    botonesEliminar.forEach((btn) => (btn.disabled = false));
  }
}

/**
 * Función para exportar a Excel
 */
async function exportarExcel() {
  console.log("📊 Exportando a Excel...");

  try {
    // Obtener todos los productos
    const response = await fetch(`${API_URL}/productos/${tablaActual}`);

    if (!response.ok) {
      throw new Error("Error al obtener productos");
    }

    const datos = await response.json();
    const productos = datos.data;

    if (productos.length === 0) {
      alert("⚠️ No hay productos para exportar");
      return;
    }

    // Preparar datos para Excel
    const datosExcel = productos.map((producto) => {
      return {
        ID: producto.Id,
        Nombre: producto.Nombre,
        Precio: parseFloat(producto.Precio),
        "Fecha Registro": producto.FechaRegistro
          ? new Date(producto.FechaRegistro).toLocaleDateString("es-MX")
          : "N/A",
        "Hora Registro": producto.HoraRegistro || "N/A",
      };
    });

    // Crear libro de trabajo (workbook)
    const libroTrabajo = XLSX.utils.book_new();

    // Crear hoja de trabajo (worksheet) desde los datos
    const hojaTrabajo = XLSX.utils.json_to_sheet(datosExcel);

    // Ajustar ancho de columnas
    const anchoColumnas = [
      { wch: 8 }, // ID
      { wch: 40 }, // Nombre
      { wch: 12 }, // Precio
      { wch: 15 }, // Fecha
      { wch: 15 }, // Hora
    ];
    hojaTrabajo["!cols"] = anchoColumnas;

    // Agregar la hoja al libro
    XLSX.utils.book_append_sheet(libroTrabajo, hojaTrabajo, "Productos");

    // Generar nombre del archivo con fecha actual
    const fechaActual = new Date();
    const nombreArchivo = `${tablaActual}_${fechaActual.getFullYear()}-${String(
      fechaActual.getMonth() + 1
    ).padStart(2, "0")}-${String(fechaActual.getDate()).padStart(
      2,
      "0"
    )}_${String(fechaActual.getHours()).padStart(2, "0")}-${String(
      fechaActual.getMinutes()
    ).padStart(2, "0")}.xlsx`;

    // Descargar el archivo
    XLSX.writeFile(libroTrabajo, nombreArchivo);

    console.log("✅ Archivo Excel generado:", nombreArchivo);
    mostrarNotificacion("✅ Archivo Excel descargado exitosamente", "success");
  } catch (err) {
    console.error("❌ Error al exportar a Excel:", err);
    alert("❌ Error al exportar: " + err.message);
  }
}

/**
 * Funciones de utilidad
 */

function mostrarLoading(mostrar) {
  if (mostrar) {
    elementos.loading.classList.remove("hidden");
  } else {
    elementos.loading.classList.add("hidden");
  }
}

function mostrarError(mensaje) {
  elementos.error.classList.remove("hidden");
  elementos.errorMessage.textContent = mensaje;
}

function ocultarError() {
  elementos.error.classList.add("hidden");
  elementos.errorMessage.textContent = "";
}

function actualizarContador(total) {
  elementos.totalProductos.textContent = total;
}

function formatearPrecio(precio) {
  return parseFloat(precio).toFixed(2);
}

function formatearHora(hora) {
  // Si ya es un string con formato de hora (HH:MM:SS), devolverlo directamente
  if (typeof hora === "string" && hora.includes(":") && !hora.includes("T")) {
    return hora;
  }

  // Si es un objeto Date o string ISO, extraer solo la hora
  const fecha = new Date(hora);

  // Verificar si es una fecha válida
  if (isNaN(fecha.getTime())) {
    return "N/A";
  }

  // Formatear a HH:MM:SS en formato 24 horas
  return fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

/**
 * Formatear valor según su tipo
 */
function formatearValor(valor, tipo) {
  if (valor === null || valor === undefined) {
    return '<span class="text-gray-400">N/A</span>';
  }

  switch (tipo) {
    case "moneda":
      return `<span class="font-semibold text-green-600">$${parseFloat(
        valor
      ).toFixed(2)}</span>`;

    case "numero":
      return `<span class="font-medium">${valor}</span>`;

    case "fecha":
      try {
        const fecha = new Date(valor);
        return fecha.toLocaleDateString("es-MX");
      } catch {
        return valor;
      }

    case "hora":
      if (typeof valor === "string" && valor.includes(":")) {
        return valor;
      }
      try {
        const fecha = new Date(valor);
        return fecha.toLocaleTimeString("es-MX", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      } catch {
        return valor;
      }

    case "boolean":
      return valor
        ? '<span class="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">Sí</span>'
        : '<span class="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-semibold">No</span>';

    case "texto":
    default:
      return escaparHTML(String(valor));
  }
}

/**
 * Mostrar notificación temporal
 */
function mostrarNotificacion(mensaje, tipo = "success") {
  // Crear elemento de notificación
  const notificacion = document.createElement("div");
  notificacion.className = `notificacion notificacion-${tipo}`;
  notificacion.textContent = mensaje;

  // Agregar al body
  document.body.appendChild(notificacion);

  // Mostrar con animación
  setTimeout(() => {
    notificacion.classList.add("notificacion-visible");
  }, 10);

  // Ocultar después de 3 segundos
  setTimeout(() => {
    notificacion.classList.remove("notificacion-visible");
    setTimeout(() => {
      notificacion.remove();
    }, 300);
  }, 3000);
}

/**
 * Event Listeners
 */

// Botón recargar
elementos.btnRecargar.addEventListener("click", cargarProductos);

// Botón agregar
elementos.btnAgregar.addEventListener("click", agregarProducto);

// Botón exportar
elementos.btnExportar.addEventListener("click", exportarExcel);

// Selector de tabla
elementos.selectorTabla.addEventListener("change", cambiarTabla);

/**
 * Inicialización
 */

// Cargar productos cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 Aplicación iniciada - Vista de Lista");

  // Establecer valor inicial del selector
  elementos.selectorTabla.value = tablaActual;

  // Cargar productos de la tabla inicial
  cargarProductos();
});
// Exportar funciones para uso global (opcional)
window.appProductos = {
  cargarProductos,
  agregarProducto,
  editarProducto,
  eliminarProducto,
  exportarExcel,
};

// ========================================
// MOSTRAR INFORMACIÓN DEL USUARIO
// ========================================

/**
 * Mostrar nombre del usuario en el header
 */
function mostrarInfoUsuario() {
  const nombreCompleto = localStorage.getItem("nombreCompleto");
  const elementoNombre = document.getElementById("nombreUsuario");

  if (elementoNombre && nombreCompleto) {
    elementoNombre.textContent = nombreCompleto;
  }
}

// Llamar al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  mostrarInfoUsuario();
});

// ========================================
// CERRAR SESIÓN (LOGOUT)
// ========================================

/**
 * Cerrar sesión del usuario
 */
async function cerrarSesion() {
  const confirmacion = confirm("¿Estás seguro que deseas cerrar sesión?");

  if (!confirmacion) {
    return;
  }

  try {
    const sessionID = localStorage.getItem("sessionID");
    const usuarioID = localStorage.getItem("usuarioID");

    // Registrar logout en el servidor
    await fetch(`${API_URL}/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionID: sessionID,
        usuarioID: parseInt(usuarioID),
      }),
    });

    console.log("✅ Logout registrado en el servidor");
  } catch (error) {
    console.error("❌ Error al registrar logout:", error);
  } finally {
    // Limpiar localStorage siempre (incluso si falla el registro)
    localStorage.clear();

    // Redirigir al login
    window.location.href = "InicioAdministrador.html";
  }
}

// Event listener del botón cerrar sesión
const btnCerrarSesion = document.getElementById("btnCerrarSesion");
if (btnCerrarSesion) {
  btnCerrarSesion.addEventListener("click", cerrarSesion);
}
