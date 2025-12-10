// ========================================
// CONFIGURACIÓN DE LA API
// ========================================

const API_URL = "http://localhost:3000";

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

// Vistas
const vistaLogin = document.getElementById("vistaLogin");
const vistaRegistro = document.getElementById("vistaRegistro");

// Botones para cambiar de vista
const btnMostrarRegistro = document.getElementById("btnMostrarRegistro");
const btnMostrarLogin = document.getElementById("btnMostrarLogin");

// Formularios
const formLogin = document.getElementById("formLogin");
const formRegistro = document.getElementById("formRegistro");

// Inputs Login
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const btnLogin = document.getElementById("btnLogin");

// Inputs Registro
const regNombre = document.getElementById("regNombre");
const regApellidoPaterno = document.getElementById("regApellidoPaterno");
const regApellidoMaterno = document.getElementById("regApellidoMaterno");
const regEmail = document.getElementById("regEmail");
const regTelefono = document.getElementById("regTelefono");
const regFechaNacimiento = document.getElementById("regFechaNacimiento");
const regPassword = document.getElementById("regPassword");
const regPasswordConfirm = document.getElementById("regPasswordConfirm");
const btnRegistro = document.getElementById("btnRegistro");

// Mensajes de error
const errorLogin = document.getElementById("errorLogin");
const errorLoginTexto = document.getElementById("errorLoginTexto");
const errorRegistro = document.getElementById("errorRegistro");
const errorRegistroTexto = document.getElementById("errorRegistroTexto");

// ========================================
// PASO 1: ALTERNAR ENTRE VISTAS
// ========================================

console.log("✅ PASO 1: Configurando alternancia entre vistas...");

/**
 * Mostrar vista de Registro
 */
btnMostrarRegistro.addEventListener("click", () => {
  console.log("📝 Cambiando a vista de Registro");
  vistaLogin.classList.add("hidden");
  vistaRegistro.classList.remove("hidden");
  ocultarError(errorLogin);
  limpiarFormulario(formLogin);
});

/**
 * Mostrar vista de Login
 */
btnMostrarLogin.addEventListener("click", () => {
  console.log("🔑 Cambiando a vista de Login");
  vistaRegistro.classList.add("hidden");
  vistaLogin.classList.remove("hidden");
  ocultarError(errorRegistro);
  limpiarFormulario(formRegistro);
});

console.log("✅ PASO 1 completado: Alternancia de vistas configurada");

// ========================================
// PASO 2: FUNCIONES DE UTILIDAD
// ========================================

console.log("✅ PASO 2: Configurando funciones de utilidad...");

/**
 * Mostrar mensaje de error
 */
function mostrarError(elemento, mensaje) {
  const textoElemento =
    elemento.id === "errorLogin" ? errorLoginTexto : errorRegistroTexto;
  textoElemento.textContent = mensaje;
  elemento.classList.remove("hidden");
  elemento.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/**
 * Ocultar mensaje de error
 */
function ocultarError(elemento) {
  elemento.classList.add("hidden");
  const textoElemento =
    elemento.id === "errorLogin" ? errorLoginTexto : errorRegistroTexto;
  textoElemento.textContent = "";
}

/**
 * Limpiar formulario
 */
function limpiarFormulario(formulario) {
  formulario.reset();
}

/**
 * Validar formato de email
 */
function validarEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Validar formato de teléfono (10 dígitos)
 */
function validarTelefono(telefono) {
  const regex = /^\d{10}$/;
  return regex.test(telefono);
}

/**
 * Validar edad (entre 10 y 125 años)
 */
function validarEdad(fechaNacimiento) {
  const hoy = new Date();
  const fechaNac = new Date(fechaNacimiento);

  // Calcular edad
  let edad = hoy.getFullYear() - fechaNac.getFullYear();
  const mes = hoy.getMonth() - fechaNac.getMonth();

  if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNac.getDate())) {
    edad--;
  }

  console.log(`📅 Edad calculada: ${edad} años`);

  return edad >= 10 && edad <= 125;
}

/**
 * Mostrar estado de carga en botón
 */
function mostrarCargando(boton, cargando) {
  if (cargando) {
    boton.disabled = true;
    boton.classList.add("loading");
  } else {
    boton.disabled = false;
    boton.classList.remove("loading");
  }
}

/**
 * Guardar sesión en localStorage
 */
function guardarSesion(usuario) {
  console.log("💾 Guardando sesión en localStorage...");

  localStorage.setItem("usuario", JSON.stringify(usuario));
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

console.log("✅ PASO 2 completado: Funciones de utilidad configuradas");

// ========================================
// PASO 3: VALIDACIÓN EN TIEMPO REAL
// ========================================

console.log("✅ PASO 3: Configurando validación en tiempo real...");

// Ocultar errores cuando el usuario empiece a escribir
[loginEmail, loginPassword].forEach((input) => {
  input.addEventListener("input", () => ocultarError(errorLogin));
});

[
  regNombre,
  regApellidoPaterno,
  regEmail,
  regTelefono,
  regFechaNacimiento,
  regPassword,
  regPasswordConfirm,
].forEach((input) => {
  input.addEventListener("input", () => ocultarError(errorRegistro));
});

// Validación de confirmación de contraseña en tiempo real
regPasswordConfirm.addEventListener("input", () => {
  if (
    regPasswordConfirm.value &&
    regPassword.value !== regPasswordConfirm.value
  ) {
    regPasswordConfirm.setCustomValidity("Las contraseñas no coinciden");
  } else {
    regPasswordConfirm.setCustomValidity("");
  }
});

console.log("✅ PASO 3 completado: Validación en tiempo real configurada");

// ========================================
// VALIDACIÓN DE SOLO NÚMEROS EN TELÉFONO
// ========================================

console.log("✅ Configurando validación de solo números en teléfono...");

// Permitir solo números en el campo de teléfono
regTelefono.addEventListener("input", (e) => {
  // Remover cualquier caracter que no sea número
  e.target.value = e.target.value.replace(/[^0-9]/g, "");

  // Limitar a 10 dígitos (por si acaso)
  if (e.target.value.length > 10) {
    e.target.value = e.target.value.slice(0, 10);
  }
});

// Prevenir pegar texto que no sean números
regTelefono.addEventListener("paste", (e) => {
  e.preventDefault();
  const pastedText = (e.clipboardData || window.clipboardData).getData("text");
  const onlyNumbers = pastedText.replace(/[^0-9]/g, "").slice(0, 10);
  e.target.value = onlyNumbers;
});

console.log("✅ Validación de teléfono configurada");

// ========================================
// PASO 4: MANEJO DEL FORMULARIO DE LOGIN
// ========================================

console.log("✅ PASO 4: Configurando manejo de formulario de Login...");

formLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  console.log("🔐 Iniciando proceso de Login...");

  // Obtener valores
  const correo = loginEmail.value.trim();
  const password = loginPassword.value;

  // Validación básica
  if (!correo || !password) {
    mostrarError(errorLogin, "Por favor, completa todos los campos");
    return;
  }

  if (!validarEmail(correo)) {
    mostrarError(errorLogin, "Por favor, ingresa un correo válido");
    return;
  }

  // Ocultar error previo
  ocultarError(errorLogin);

  // Mostrar estado de carga
  mostrarCargando(btnLogin, true);

  try {
    console.log("📤 Enviando credenciales al servidor...");

    const response = await fetch(`${API_URL}/login-cliente`, {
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

    if (response.ok && data.success) {
      console.log("✅ Login exitoso");

      // Guardar sesión
      guardarSesion(data.usuario);

      // Mostrar mensaje de éxito
      mostrarError(errorLogin, "¡Bienvenido! Redirigiendo al menú...");
      errorLogin.classList.remove(
        "bg-red-100",
        "border-red-400",
        "text-red-700"
      );
      errorLogin.classList.add(
        "bg-green-100",
        "border-green-400",
        "text-green-700"
      );

      // Redireccionar después de 1 segundo
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } else {
      console.log("❌ Login fallido:", data.message);

      // Construir mensaje de error con advertencia de intentos
      let mensajeError = data.message || "Credenciales incorrectas";

      // Si hay información de intentos, agregarla
      if (data.intentos !== undefined) {
        const intentosRestantes = 5 - data.intentos;
        if (intentosRestantes > 0 && intentosRestantes <= 3) {
          mensajeError += `\n⚠️ Quedan ${intentosRestantes} intento${
            intentosRestantes === 1 ? "" : "s"
          } antes de bloquear la cuenta.`;
        } else if (intentosRestantes === 0) {
          mensajeError =
            "🔒 Cuenta bloqueada por múltiples intentos fallidos. Contacte al soporte.";
        }
      }

      // Si viene advertencia del backend, usarla
      if (data.advertencia) {
        mensajeError += `\n${data.advertencia}`;
      }

      mostrarError(errorLogin, mensajeError);
      loginPassword.value = "";
      loginPassword.focus();
    }
  } catch (error) {
    console.error("❌ Error de conexión:", error);
    mostrarError(
      errorLogin,
      "Error de conexión con el servidor. Por favor, intenta nuevamente."
    );
  } finally {
    mostrarCargando(btnLogin, false);
  }
});

console.log("✅ PASO 4 completado: Manejo de Login configurado");

// ========================================
// PASO 5: MANEJO DEL FORMULARIO DE REGISTRO
// ========================================

console.log("✅ PASO 5: Configurando manejo de formulario de Registro...");

formRegistro.addEventListener("submit", async (event) => {
  event.preventDefault();

  console.log("📝 Iniciando proceso de Registro...");

  // Obtener valores
  const nombre = regNombre.value.trim();
  const apellidoPaterno = regApellidoPaterno.value.trim();
  const apellidoMaterno = regApellidoMaterno.value.trim() || null;
  const correo = regEmail.value.trim();
  const telefono = regTelefono.value.trim();
  const fechaNacimiento = regFechaNacimiento.value;
  const password = regPassword.value;
  const passwordConfirm = regPasswordConfirm.value;

  // Validaciones en frontend
  if (
    !nombre ||
    !apellidoPaterno ||
    !correo ||
    !telefono ||
    !fechaNacimiento ||
    !password ||
    !passwordConfirm
  ) {
    mostrarError(
      errorRegistro,
      "Por favor, completa todos los campos obligatorios (*)"
    );
    return;
  }

  if (!validarEmail(correo)) {
    mostrarError(errorRegistro, "Por favor, ingresa un correo válido");
    return;
  }

  if (!validarTelefono(telefono)) {
    mostrarError(errorRegistro, "El teléfono debe tener 10 dígitos");
    return;
  }

  if (!validarEdad(fechaNacimiento)) {
    mostrarError(
      errorRegistro,
      "Debes tener entre 10 y 125 años para registrarte"
    );
    return;
  }

  if (password.length < 8) {
    mostrarError(
      errorRegistro,
      "La contraseña debe tener al menos 8 caracteres"
    );
    return;
  }

  if (password !== passwordConfirm) {
    mostrarError(errorRegistro, "Las contraseñas no coinciden");
    return;
  }

  // Ocultar error previo
  ocultarError(errorRegistro);

  // Mostrar estado de carga
  mostrarCargando(btnRegistro, true);

  try {
    console.log("📤 Enviando datos de registro al servidor...");

    const response = await fetch(`${API_URL}/registro-cliente`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        nombre: nombre,
        apellidoPaterno: apellidoPaterno,
        apellidoMaterno: apellidoMaterno,
        correo: correo,
        telefono: telefono,
        fechaNacimiento: fechaNacimiento,
        password: password,
      }),
    });

    const data = await response.json();

    console.log("📥 Respuesta del servidor:", data);

    if (response.ok && data.success) {
      console.log("✅ Registro exitoso");

      // Mostrar mensaje de éxito
      mostrarError(
        errorRegistro,
        "¡Cuenta creada exitosamente! Iniciando sesión..."
      );
      errorRegistro.classList.remove(
        "bg-red-100",
        "border-red-400",
        "text-red-700"
      );
      errorRegistro.classList.add(
        "bg-green-100",
        "border-green-400",
        "text-green-700"
      );

      // Guardar sesión (el backend devuelve el usuario con sesión)
      guardarSesion(data.usuario);

      // Redireccionar después de 1.5 segundos
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1500);
    } else {
      console.log("❌ Registro fallido:", data.message);
      mostrarError(errorRegistro, data.message || "Error al crear la cuenta");
    }
  } catch (error) {
    console.error("❌ Error de conexión:", error);
    mostrarError(
      errorRegistro,
      "Error de conexión con el servidor. Por favor, intenta nuevamente."
    );
  } finally {
    mostrarCargando(btnRegistro, false);
  }
});

console.log("✅ PASO 5 completado: Manejo de Registro configurado");

// ========================================
// PASO 6: VERIFICAR SESIÓN EXISTENTE
// ========================================

console.log("✅ PASO 6: Verificando sesión existente...");

document.addEventListener("DOMContentLoaded", () => {
  console.log("🔍 Verificando si hay sesión activa...");

  const usuario = localStorage.getItem("usuario");
  const sessionID = localStorage.getItem("sessionID");
  const rol = localStorage.getItem("rol");

  if (usuario && sessionID && rol === "CLIENTE") {
    console.log("✅ Sesión de cliente encontrada, verificando con servidor...");
    verificarSesionExistente(JSON.parse(usuario));
  } else {
    console.log("ℹ️ No hay sesión activa de cliente");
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
      console.log("✅ Sesión válida, redirigiendo al menú...");
      window.location.href = "index.html";
    } else {
      console.log("❌ Sesión inválida, limpiando localStorage...");
      localStorage.clear();
    }
  } catch (error) {
    console.error("❌ Error al verificar sesión:", error);
    localStorage.clear();
  }
}

console.log("✅ PASO 6 completado: Verificación de sesión configurada");

// ========================================
// PASO 7: ATAJOS DE TECLADO
// ========================================

console.log("✅ PASO 7: Configurando atajos de teclado...");

// Enter en email de login -> focus en password
loginEmail.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    loginPassword.focus();
  }
});

// Enter en password de login -> submit
loginPassword.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    formLogin.dispatchEvent(new Event("submit"));
  }
});

console.log("✅ PASO 7 completado: Atajos de teclado configurados");

// ========================================
// INICIALIZACIÓN COMPLETA
// ========================================

console.log("🎉 ¡Inicialización completa! Sistema de inicio de sesión listo.");
console.log("📋 Funcionalidades disponibles:");
console.log("   ✅ Alternancia entre Login y Registro");
console.log("   ✅ Validación de formularios");
console.log("   ✅ Validación de edad (10-125 años)");
console.log("   ✅ Validación de email y teléfono");
console.log("   ✅ Manejo de errores");
console.log("   ✅ Estados de carga");
console.log("   ✅ Verificación de sesión existente");
console.log("   ✅ Atajos de teclado");
