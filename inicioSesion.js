// Configuración de la API
const API_URL = "http://localhost:3000";

// Referencias a elementos del DOM
const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const errorMessage = document.getElementById("errorMessage");
const errorText = document.getElementById("errorText");

// ========================================
// FUNCIÓN PRINCIPAL: MANEJAR LOGIN
// ========================================

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // Evitar recarga de página

  // Obtener valores del formulario
  const correo = emailInput.value.trim();
  const password = passwordInput.value;

  // Validación básica en frontend
  if (!correo || !password) {
    mostrarError("Por favor, completa todos los campos");
    return;
  }

  // Validar formato de email
  if (!validarEmail(correo)) {
    mostrarError("Por favor, ingresa un correo válido");
    return;
  }

  // Ocultar error previo
  ocultarError();

  // Deshabilitar botón y mostrar estado de carga
  loginButton.disabled = true;
  loginButton.classList.add("loading");

  try {
    console.log("📤 Enviando credenciales al servidor...");

    // Hacer petición al backend
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        correo: correo,
        password: password,
      }),
    });

    const data = await response.json();

    console.log("📥 Respuesta del servidor:", data);

    // Si el login fue exitoso
    if (response.ok && data.success) {
      console.log("✅ Login exitoso");

      // Guardar información del usuario en localStorage
      guardarSesion(data.usuario);

      // Mostrar mensaje de éxito
      mostrarExito("¡Bienvenido! Redirigiendo...");

      // Redireccionar a AdminTools.html después de 1 segundo
      setTimeout(() => {
        window.location.href = "dashboard-admin.html";
      }, 1000);
    } else {
      // Login fallido
      console.log("❌ Login fallido:", data.message);

      // Mostrar mensaje de error
      let mensajeError = data.message || "Error al iniciar sesión";

      // Si hay advertencia de intentos, agregarla
      if (data.advertencia) {
        mensajeError += `\n${data.advertencia}`;
      }

      // Si la cuenta está bloqueada
      if (data.bloqueada) {
        mensajeError = "🔒 " + mensajeError;
        // Deshabilitar el formulario
        emailInput.disabled = true;
        passwordInput.disabled = true;
      }

      mostrarError(mensajeError);

      // Limpiar contraseña
      passwordInput.value = "";
      passwordInput.focus();
    }
  } catch (error) {
    console.error("❌ Error de conexión:", error);
    mostrarError(
      "Error de conexión con el servidor. Por favor, intenta nuevamente."
    );
  } finally {
    // Rehabilitar botón
    loginButton.disabled = false;
    loginButton.classList.remove("loading");
  }
});

// ========================================
// FUNCIONES DE UTILIDAD
// ========================================

/**
 * Guardar sesión en localStorage
 */
function guardarSesion(usuario) {
  console.log("💾 Guardando sesión en localStorage...");

  // Guardar objeto completo del usuario
  localStorage.setItem("usuario", JSON.stringify(usuario));

  // También guardar campos individuales para fácil acceso
  localStorage.setItem("usuarioID", usuario.usuarioID);
  localStorage.setItem("sessionID", usuario.sessionID);
  localStorage.setItem("rol", usuario.rol);
  localStorage.setItem("nombreCompleto", usuario.nombreCompleto);

  console.log("✅ Sesión guardada:", {
    usuarioID: usuario.usuarioID,
    correo: usuario.correo,
    rol: usuario.rol,
    nombreCompleto: usuario.nombreCompleto,
  });
}

/**
 * Validar formato de email
 */
function validarEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Mostrar mensaje de error
 */
function mostrarError(mensaje) {
  errorText.textContent = mensaje;
  errorMessage.classList.remove("hidden");

  // Hacer scroll al mensaje de error
  errorMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/**
 * Ocultar mensaje de error
 */
function ocultarError() {
  errorMessage.classList.add("hidden");
  errorText.textContent = "";
}

/**
 * Mostrar mensaje de éxito (temporal)
 */
function mostrarExito(mensaje) {
  // Cambiar el mensaje de error a verde para éxito
  errorText.textContent = mensaje;
  errorMessage.classList.remove(
    "hidden",
    "bg-red-100",
    "border-red-400",
    "text-red-700"
  );
  errorMessage.classList.add(
    "bg-green-100",
    "border-green-400",
    "text-green-700"
  );
}

// ========================================
// VALIDACIÓN EN TIEMPO REAL
// ========================================

// Ocultar error cuando el usuario empiece a escribir
emailInput.addEventListener("input", () => {
  if (!errorMessage.classList.contains("hidden")) {
    ocultarError();
  }
});

passwordInput.addEventListener("input", () => {
  if (!errorMessage.classList.contains("hidden")) {
    ocultarError();
  }
});

// ========================================
// VERIFICAR SESIÓN EXISTENTE
// ========================================

/**
 * Al cargar la página, verificar si ya hay una sesión activa
 */
document.addEventListener("DOMContentLoaded", () => {
  console.log("🔍 Verificando sesión existente...");

  const usuario = localStorage.getItem("usuario");
  const sessionID = localStorage.getItem("sessionID");

  if (usuario && sessionID) {
    console.log("✅ Sesión encontrada, verificando con servidor...");

    verificarSesionExistente(JSON.parse(usuario));
  } else {
    console.log("ℹ️ No hay sesión activa");
  }
});

/**
 * Verificar si la sesión existente es válida
 */
async function verificarSesionExistente(usuario) {
  try {
    const response = await fetch(`${API_URL}/verificar-sesion`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionID: usuario.sessionID,
        usuarioID: usuario.usuarioID,
      }),
    });

    const data = await response.json();

    if (response.ok && data.valida) {
      console.log("✅ Sesión válida, redirigiendo a AdminTools...");
      window.location.href = "dashboard-admin.html";
    } else {
      console.log("❌ Sesión inválida, limpiando localStorage...");
      localStorage.clear();
    }
  } catch (error) {
    console.error("❌ Error al verificar sesión:", error);
    // En caso de error, limpiar localStorage por seguridad
    localStorage.clear();
  }
}

// ========================================
// MANEJAR ENTER EN LOS CAMPOS
// ========================================

// Permitir enviar el formulario con Enter desde cualquier campo
emailInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    passwordInput.focus();
  }
});

passwordInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    loginForm.dispatchEvent(new Event("submit"));
  }
});

// ========================================
// GESTIÓN DE SESIÓN DE USUARIO
// ========================================

const btnUsuario = document.getElementById("btnUsuario");
const textoUsuario = document.getElementById("textoUsuario");
const iconoUsuario = document.getElementById("iconoUsuario");
const menuUsuario = document.getElementById("menuUsuario");
const nombreUsuarioMenu = document.getElementById("nombreUsuarioMenu");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

// Verificar si hay sesión activa al cargar la página
function verificarSesion() {
  const usuario = localStorage.getItem("usuario");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");

  if (usuario && sessionID && rol === "CLIENTE") {
    // Usuario logueado
    const usuarioData = JSON.parse(usuario);
    const nombreCompleto =
      usuarioData.nombreCompleto || usuarioData.nombre || "Usuario";

    // Actualizar botón de usuario
    textoUsuario.textContent = nombreCompleto.split(" ")[0]; // Solo primer nombre
    iconoUsuario.textContent = "👋";

    // Actualizar menú desplegable
    nombreUsuarioMenu.textContent = nombreCompleto;

    console.log("✅ Usuario logueado:", nombreCompleto);
  } else {
    // Usuario no logueado
    textoUsuario.textContent = "Ingresar";
    iconoUsuario.textContent = "👤";
    console.log("ℹ️ Usuario no logueado");
  }
}

// Abrir/cerrar menú de usuario
btnUsuario.addEventListener("click", (e) => {
  e.stopPropagation();

  const usuario = localStorage.getItem("usuario");

  if (usuario) {
    // Si está logueado, mostrar/ocultar menú
    menuUsuario.classList.toggle("hidden");
  } else {
    // Si no está logueado, ir a login
    window.location.href = "InicioSesion.html";
  }
});

// Cerrar menú al hacer click fuera
document.addEventListener("click", (e) => {
  if (!menuUsuario.classList.contains("hidden")) {
    menuUsuario.classList.add("hidden");
  }
});

// Prevenir que el menú se cierre al hacer click dentro de él
menuUsuario.addEventListener("click", (e) => {
  e.stopPropagation();
});

// ========================================
// CERRAR SESIÓN
// ========================================

btnCerrarSesion.addEventListener("click", async () => {
  console.log("🚪 Iniciando cierre de sesión...");

  // Ocultar el menú
  menuUsuario.classList.add("hidden");

  // Mostrar confirmación (NO alert, sino un modal bonito)
  mostrarModalConfirmacion();
});

// Función para mostrar modal de confirmación
function mostrarModalConfirmacion() {
  // Crear modal de confirmación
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

  // Animar entrada
  setTimeout(() => {
    modal.querySelector("div").style.transform = "scale(1)";
  }, 10);

  // Botón cancelar
  document.getElementById("btnCancelarLogout").addEventListener("click", () => {
    modal.remove();
  });

  // Botón confirmar
  document
    .getElementById("btnConfirmarLogout")
    .addEventListener("click", async () => {
      await cerrarSesion();
      modal.remove();
    });
}

// Función para cerrar sesión
async function cerrarSesion() {
  const API_URL = "http://localhost:3000";
  const sessionID = localStorage.getItem("sessionID");
  const usuarioID = localStorage.getItem("usuarioID");

  try {
    console.log("📤 Enviando petición de logout...");

    // Llamar al endpoint de logout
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
    // Siempre limpiar localStorage y redirigir
    console.log("🧹 Limpiando localStorage...");
    localStorage.clear();

    console.log("🔄 Redirigiendo a login...");
    window.location.href = "InicioSesion.html";
  }
}

// Verificar sesión al cargar la página
verificarSesion();
