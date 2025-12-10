// Configuración de la API
const API_URL = "http://localhost:3000";

// ========================================
// REFERENCIAS A ELEMENTOS DEL DOM
// ========================================

const elementos = {
  // Formularios
  formularioLogin: document.getElementById("formularioLogin"),
  formularioRegistro: document.getElementById("formularioRegistro"),

  // Forms
  formLogin: document.getElementById("formLogin"),
  formRegistro: document.getElementById("formRegistro"),

  // Botones de cambio
  btnMostrarRegistro: document.getElementById("btnMostrarRegistro"),
  btnMostrarLogin: document.getElementById("btnMostrarLogin"),

  // Botones de submit
  btnLogin: document.getElementById("btnLogin"),
  btnRegistro: document.getElementById("btnRegistro"),

  // Errores
  errorLogin: document.getElementById("errorLogin"),
  errorLoginMensaje: document.getElementById("errorLoginMensaje"),
  errorRegistro: document.getElementById("errorRegistro"),
  errorRegistroMensaje: document.getElementById("errorRegistroMensaje"),

  // Campos Login
  loginTelefono: document.getElementById("loginTelefono"),
  loginPassword: document.getElementById("loginPassword"),

  // Campos Registro
  regNombre: document.getElementById("regNombre"),
  regApellidoPaterno: document.getElementById("regApellidoPaterno"),
  regApellidoMaterno: document.getElementById("regApellidoMaterno"),
  regTelefono: document.getElementById("regTelefono"),
  regEmail: document.getElementById("regEmail"),
  regLicencia: document.getElementById("regLicencia"),
  regPlaca: document.getElementById("regPlaca"),
  regVehiculo: document.getElementById("regVehiculo"),
  regPassword: document.getElementById("regPassword"),
  regPasswordConfirm: document.getElementById("regPasswordConfirm"),
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {
  console.log("🚚 Iniciando página de login de repartidores...");

  // Configurar event listeners
  configurarEventListeners();
});

// ========================================
// CONFIGURAR EVENT LISTENERS
// ========================================

function configurarEventListeners() {
  // Botones de cambio de formulario
  elementos.btnMostrarRegistro.addEventListener("click", mostrarRegistro);
  elementos.btnMostrarLogin.addEventListener("click", mostrarLogin);

  // Formularios
  elementos.formLogin.addEventListener("submit", handleLogin);
  elementos.formRegistro.addEventListener("submit", handleRegistro);

  // Solo números en teléfono (login y registro)
  elementos.loginTelefono.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
  });

  elementos.regTelefono.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
  });

  // Solo números en licencia
  elementos.regLicencia.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, "").slice(0, 14);
  });

  // Placa en mayúsculas
  elementos.regPlaca.addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase().slice(0, 7);
  });
}

// ========================================
// MOSTRAR/OCULTAR FORMULARIOS
// ========================================

function mostrarRegistro() {
  console.log("📝 Mostrando formulario de registro");

  elementos.formularioLogin.classList.add("hidden");
  elementos.formularioRegistro.classList.remove("hidden");

  // Limpiar errores
  ocultarError("login");
  ocultarError("registro");
}

function mostrarLogin() {
  console.log("🔑 Mostrando formulario de login");

  elementos.formularioRegistro.classList.add("hidden");
  elementos.formularioLogin.classList.remove("hidden");

  // Limpiar errores
  ocultarError("login");
  ocultarError("registro");
}

// ========================================
// HANDLE LOGIN
// ========================================

async function handleLogin(e) {
  e.preventDefault();
  console.log("🔑 Intentando login...");

  const telefono = elementos.loginTelefono.value.trim();
  const password = elementos.loginPassword.value;

  // Validaciones básicas
  if (!telefono || !password) {
    mostrarError("login", "Por favor completa todos los campos");
    return;
  }

  if (telefono.length !== 10) {
    mostrarError("login", "El teléfono debe tener 10 dígitos");
    return;
  }

  // Deshabilitar botón
  elementos.btnLogin.disabled = true;
  elementos.btnLogin.textContent = "Iniciando sesión...";

  try {
    const response = await fetch(`${API_URL}/login-repartidor`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        telefono: telefono,
        password: password,
      }),
    });

    const data = await response.json();

    console.log("📥 Respuesta del servidor:", data);

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al iniciar sesión");
    }

    console.log("✅ Login exitoso");

    // Guardar datos en localStorage (data.usuario viene del backend)
    localStorage.setItem("usuarioID", data.usuario.usuarioID);
    localStorage.setItem("sessionID", data.usuario.sessionID);
    localStorage.setItem("rol", data.usuario.rol);
    localStorage.setItem("nombreUsuario", data.usuario.nombreCompleto);
    localStorage.setItem("telefono", data.usuario.telefono);

    // Redirigir al panel de repartidor
    window.location.href = "panel-repartidor.html";
  } catch (error) {
    console.error("❌ Error en login:", error);
    mostrarError("login", error.message);
  } finally {
    elementos.btnLogin.disabled = false;
    elementos.btnLogin.textContent = "Iniciar Sesión";
  }
}

// ========================================
// HANDLE REGISTRO
// ========================================

async function handleRegistro(e) {
  e.preventDefault();
  console.log("📝 Intentando registro...");

  const datos = {
    nombre: elementos.regNombre.value.trim(),
    apellidoPaterno: elementos.regApellidoPaterno.value.trim(),
    apellidoMaterno: elementos.regApellidoMaterno.value.trim() || null,
    telefono: elementos.regTelefono.value.trim(),
    email: elementos.regEmail.value.trim(), // ← AGREGAR
    licencia: elementos.regLicencia.value.trim(),
    placa: elementos.regPlaca.value.trim().toUpperCase(),
    vehiculo: elementos.regVehiculo.value.trim(),
    password: elementos.regPassword.value,
    passwordConfirm: elementos.regPasswordConfirm.value,
  };

  // Validaciones
  if (
    !datos.nombre ||
    !datos.apellidoPaterno ||
    !datos.telefono ||
    !datos.email ||
    !datos.licencia ||
    !datos.placa ||
    !datos.vehiculo ||
    !datos.password
  ) {
    mostrarError(
      "registro",
      "Por favor completa todos los campos obligatorios"
    );
    return;
  }

  if (datos.telefono.length !== 10) {
    mostrarError("registro", "El teléfono debe tener 10 dígitos");
    return;
  }

  // Validar formato de email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(datos.email)) {
    mostrarError(
      "registro",
      "El correo electrónico no tiene un formato válido"
    );
    return;
  }

  if (datos.licencia.length !== 14) {
    mostrarError("registro", "El número de licencia debe tener 14 dígitos");
    return;
  }

  if (datos.placa.length < 5 || datos.placa.length > 7) {
    mostrarError("registro", "La placa debe tener entre 5 y 7 caracteres");
    return;
  }

  if (datos.vehiculo.length < 5 || datos.vehiculo.length > 90) {
    mostrarError("registro", "El vehículo debe tener entre 5 y 90 caracteres");
    return;
  }

  if (datos.password.length < 8) {
    mostrarError("registro", "La contraseña debe tener al menos 8 caracteres");
    return;
  }

  if (datos.password !== datos.passwordConfirm) {
    mostrarError("registro", "Las contraseñas no coinciden");
    return;
  }

  // Deshabilitar botón
  elementos.btnRegistro.disabled = true;
  elementos.btnRegistro.textContent = "Registrando...";

  try {
    const response = await fetch(`${API_URL}/registro-repartidor`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password: datos.password,
        nombre: datos.nombre,
        apellidoPaterno: datos.apellidoPaterno,
        apellidoMaterno: datos.apellidoMaterno,
        telefono: datos.telefono,
        email: datos.email, // ← AGREGAR
        licencia: datos.licencia,
        placa: datos.placa,
        vehiculo: datos.vehiculo,
      }),
    });

    const data = await response.json();

    console.log("📥 Respuesta del servidor:", data);

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Error al registrar");
    }

    console.log("✅ Registro exitoso");

    // Mostrar mensaje de éxito
    alert(
      "✅ ¡Registro exitoso!\n\nYa puedes iniciar sesión con tus credenciales."
    );

    // Limpiar formulario
    elementos.formRegistro.reset();

    // Cambiar a login
    mostrarLogin();
  } catch (error) {
    console.error("❌ Error en registro:", error);
    mostrarError("registro", error.message);
  } finally {
    elementos.btnRegistro.disabled = false;
    elementos.btnRegistro.textContent = "Registrarse";
  }
}

// ========================================
// FUNCIONES DE ERROR
// ========================================

function mostrarError(tipo, mensaje) {
  if (tipo === "login") {
    elementos.errorLogin.classList.remove("hidden");
    elementos.errorLoginMensaje.textContent = mensaje;
    elementos.errorLogin.classList.add("shake");

    setTimeout(() => {
      elementos.errorLogin.classList.remove("shake");
    }, 500);
  } else if (tipo === "registro") {
    elementos.errorRegistro.classList.remove("hidden");
    elementos.errorRegistroMensaje.textContent = mensaje;
    elementos.errorRegistro.classList.add("shake");

    setTimeout(() => {
      elementos.errorRegistro.classList.remove("shake");
    }, 500);
  }
}

function ocultarError(tipo) {
  if (tipo === "login") {
    elementos.errorLogin.classList.add("hidden");
  } else if (tipo === "registro") {
    elementos.errorRegistro.classList.add("hidden");
  }
}
