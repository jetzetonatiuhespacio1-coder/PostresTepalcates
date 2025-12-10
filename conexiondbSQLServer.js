// Importaciones
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import sql from "mssql";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";

// Cargar variables de entorno
dotenv.config();

// Para obtener __dirname en ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Crear app
const app = express();

// MIDDLEWARE - DEBE IR ANTES DE LAS RUTAS
app.use(cors());
app.use(express.json());

// Servir archivos estáticos (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, "../")));

// Configuración de conexión
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: "JETZLV",
  database: process.env.DB_DATABASE,
  options: {
    trustServerCertificate: true,
  },
};

// Lista blanca de tablas permitidas (SEGURIDAD)
const tablasPermitidas = [
  "ProductosInventario",
  "MovimientosStock",
  "ProductosPrueba",
];

// Configuración de campos ID por tabla
const camposId = {
  ProductosInventario: "ProductoID",
  MovimientosStock: "MovimientoID",
  ProductosPrueba: "Id",
};

// ========================================
// RUTAS BÁSICAS
// ========================================

// Ruta principal
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../index.html"));
});

// Ruta para probar conexión
app.get("/conexion", async (req, res) => {
  try {
    await sql.connect(dbConfig);
    res.send("Conexión exitosa a SQL Server");
  } catch (error) {
    res.status(500).send("Error al conectar: " + error);
  }
});

// Ruta de prueba API
app.get("/test", (req, res) => {
  res.send("API funcionando correctamente ✔️");
});

// Ruta de prueba para consultas básicas
app.get("/test-db", async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query("SELECT 1 AS conectado");

    res.json({
      message: "Conexión a SQL Server exitosa ✔️",
      result: result.recordset,
    });
  } catch (err) {
    res.status(500).json({
      message: "Error al conectar a SQL Server ❌",
      error: err.message,
    });
  }
});

// ========================================
// RUTAS DE AUTENTICACIÓN
// ========================================

// Login de usuario
app.post("/login", async (req, res) => {
  console.log("🔐 POST /login recibido");

  try {
    const { correo, password } = req.body;

    console.log("Correo recibido:", correo);

    // Validaciones básicas
    if (!correo || !password) {
      return res.status(400).json({
        success: false,
        message: "Correo y contraseña son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    // 1. Buscar usuario por correo
    const resultUsuario = await pool
      .request()
      .input("correo", sql.NVarChar, correo).query(`
        SELECT 
          u.UsuarioID,
          u.CorreoElectronico,
          u.PasswordHash,
          u.Nombre,
          u.ApellidoPaterno,
          u.ApellidoMaterno,
          u.Rol,
          u.Activo,
          u.IntentosFallidosAcceso
        FROM Usuarios u
        WHERE u.CorreoElectronico = @correo
      `);

    // Usuario no encontrado
    if (resultUsuario.recordset.length === 0) {
      console.log("❌ Usuario no encontrado");
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
        passwordHashPrueba: null, // ← AGREGAR
      });
    }

    const usuario = resultUsuario.recordset[0];

    // 2. Verificar si el usuario está activo
    if (!usuario.Activo) {
      console.log("❌ Usuario inactivo");
      return res.status(403).json({
        success: false,
        message: "Usuario inactivo. Contacte al administrador.",
      });
    }

    // 3. Verificar intentos fallidos (bloqueo después de 3 intentos)
    if (usuario.IntentosFallidosAcceso >= 3) {
      console.log("❌ Cuenta bloqueada por intentos fallidos");
      return res.status(403).json({
        success: false,
        message:
          "Cuenta bloqueada por múltiples intentos fallidos. Contacte al administrador.",
        bloqueada: true,
      });
    }

    // 4. Verificar contraseña con bcrypt
    const passwordValida = await bcrypt.compare(password, usuario.PasswordHash);

    if (!passwordValida) {
      console.log("❌ Contraseña incorrecta");

      // Registrar intento fallido
      const sessionIDFallido = uuidv4();
      await pool
        .request()
        .input("usuarioID", sql.Int, usuario.UsuarioID)
        .input("tipoEvento", sql.NVarChar, "INTENTO_FALLIDO")
        .input("sessionID", sql.NVarChar, sessionIDFallido)
        .output("newAccesoID", sql.Int)
        .execute("usp_RegistrarAcceso");

      const intentosActualizados = usuario.IntentosFallidosAcceso + 1;

      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
        intentos: intentosActualizados,
        advertencia:
          intentosActualizados >= 2
            ? `Quedan ${
                3 - intentosActualizados
              } intentos antes de bloquear la cuenta`
            : null,
      });
    }

    // 5. Verificar que sea ADMIN
    if (usuario.Rol !== "ADMIN") {
      console.log("❌ Usuario no es administrador");
      return res.status(403).json({
        success: false,
        message: "Acceso denegado. Solo administradores.",
      });
    }

    // 6. Obtener información del perfil de administrador
    const resultPerfil = await pool
      .request()
      .input("usuarioID", sql.Int, usuario.UsuarioID).query(`
        SELECT 
          NumeroEmpleado,
          Jerarquia,
          FechaContratacion
        FROM PerfilAdministrador
        WHERE UsuarioID = @usuarioID
      `);

    const perfil = resultPerfil.recordset[0] || {};

    // 7. Generar SessionID único
    const sessionID = uuidv4();

    // 8. Registrar LOGIN exitoso en RegistroAccesos
    await pool
      .request()
      .input("usuarioID", sql.Int, usuario.UsuarioID)
      .input("tipoEvento", sql.NVarChar, "LOGIN")
      .input("sessionID", sql.NVarChar, sessionID)
      .input("resetIntentosOnLogin", sql.Bit, 1) // Resetear intentos fallidos
      .output("newAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Login exitoso para:", usuario.CorreoElectronico);

    // 9. Preparar datos del usuario para el frontend
    const datosUsuario = {
      usuarioID: usuario.UsuarioID,
      correo: usuario.CorreoElectronico,
      nombre: usuario.Nombre,
      apellidoPaterno: usuario.ApellidoPaterno,
      apellidoMaterno: usuario.ApellidoMaterno,
      nombreCompleto: `${usuario.Nombre || ""} ${
        usuario.ApellidoPaterno || ""
      } ${usuario.ApellidoMaterno || ""}`.trim(),
      rol: usuario.Rol,
      numeroEmpleado: perfil.NumeroEmpleado,
      jerarquia: perfil.Jerarquia,
      sessionID: sessionID,
    };

    // 10. Responder con éxito
    res.status(200).json({
      success: true,
      message: "Login exitoso",
      usuario: datosUsuario,
    });
  } catch (err) {
    console.error("❌ Error en login:", err);
    res.status(500).json({
      success: false,
      message: "Error en el servidor",
      error: err.message,
    });
  }
});

// ========================================
// REGISTRO DE CLIENTES
// ========================================

// Registro de nuevo cliente
app.post("/registro-cliente", async (req, res) => {
  console.log("📝 POST /registro-cliente recibido");

  try {
    const {
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      correo,
      telefono,
      fechaNacimiento,
      password,
    } = req.body;

    console.log("📋 Datos recibidos:", {
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      correo,
      telefono,
      fechaNacimiento,
      passwordLength: password?.length,
    });

    // ========================================
    // VALIDACIONES EN BACKEND
    // ========================================

    // 1. Validar campos obligatorios
    if (
      !nombre ||
      !apellidoPaterno ||
      !correo ||
      !telefono ||
      !fechaNacimiento ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Todos los campos obligatorios deben estar completos",
      });
    }

    // 2. Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.status(400).json({
        success: false,
        message: "Formato de correo inválido",
      });
    }

    // 3. Validar teléfono (10 dígitos)
    const telefonoRegex = /^\d{10}$/;
    if (!telefonoRegex.test(telefono)) {
      return res.status(400).json({
        success: false,
        message: "El teléfono debe tener exactamente 10 dígitos",
      });
    }

    // 4. Validar longitud de contraseña
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "La contraseña debe tener al menos 8 caracteres",
      });
    }

    // 5. Validar edad (entre 10 y 125 años) - doble validación
    const hoy = new Date();
    const fechaNac = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - fechaNac.getFullYear();
    const mes = hoy.getMonth() - fechaNac.getMonth();

    if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNac.getDate())) {
      edad--;
    }

    if (edad < 10 || edad > 125) {
      return res.status(400).json({
        success: false,
        message: "La edad debe estar entre 10 y 125 años",
      });
    }

    console.log(`✅ Validaciones pasadas. Edad calculada: ${edad} años`);

    // ========================================
    // HASHEAR CONTRASEÑA CON BCRYPT
    // ========================================

    console.log("🔐 Hasheando contraseña...");
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    console.log("✅ Contraseña hasheada exitosamente");

    // ========================================
    // LLAMAR AL STORED PROCEDURE
    // ========================================

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Llamando a usp_CrearUsuarioConPerfil...");

    const request = pool.request();

    // Configurar parámetros de entrada
    request.input("CorreoElectronico", sql.NVarChar(255), correo);
    request.input("PasswordHash", sql.NVarChar(255), passwordHash);
    request.input("Nombre", sql.NVarChar(100), nombre);
    request.input("ApellidoPaterno", sql.NVarChar(100), apellidoPaterno);
    request.input(
      "ApellidoMaterno",
      sql.NVarChar(100),
      apellidoMaterno || null
    );
    request.input("Rol", sql.NVarChar(20), "CLIENTE");

    // Parámetros específicos para PerfilCliente
    request.input("TelefonoCliente", sql.NVarChar(30), telefono);
    request.input("FechaNacimiento", sql.Date, fechaNacimiento);

    // Parámetro de salida
    request.output("NewUsuarioID", sql.Int);

    // Ejecutar el SP
    const result = await request.execute("usp_CrearUsuarioConPerfil");

    const newUsuarioID = result.output.NewUsuarioID;

    console.log(`✅ Usuario creado exitosamente con ID: ${newUsuarioID}`);

    // ========================================
    // CREAR SESIÓN AUTOMÁTICAMENTE
    // ========================================

    const sessionID = uuidv4();
    console.log(`🔑 Sesión creada: ${sessionID}`);

    // Registrar LOGIN automático en RegistroAccesos
    await pool
      .request()
      .input("usuarioID", sql.Int, newUsuarioID)
      .input("tipoEvento", sql.NVarChar, "LOGIN")
      .input("sessionID", sql.NVarChar, sessionID)
      .input("resetIntentosOnLogin", sql.Bit, 1)
      .output("newAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Sesión registrada en RegistroAccesos");

    // ========================================
    // PREPARAR DATOS DE RESPUESTA
    // ========================================

    const nombreCompleto = `${nombre} ${apellidoPaterno}${
      apellidoMaterno ? " " + apellidoMaterno : ""
    }`.trim();

    const datosUsuario = {
      usuarioID: newUsuarioID,
      correo: correo,
      nombreCompleto: nombreCompleto,
      nombre: nombre,
      apellidoPaterno: apellidoPaterno,
      apellidoMaterno: apellidoMaterno,
      rol: "CLIENTE",
      telefono: telefono,
      sessionID: sessionID,
    };

    console.log("✅ Registro completado exitosamente");

    // ========================================
    // RESPONDER AL FRONTEND
    // ========================================

    res.status(201).json({
      success: true,
      message: "Usuario registrado exitosamente",
      usuario: datosUsuario,
    });
  } catch (err) {
    console.error("❌ Error en registro:", err);

    // ========================================
    // MANEJO DE ERRORES DEL SP
    // ========================================

    // Error: Correo duplicado (Error 51001 del SP)
    if (err.message.includes("El correo ya existe")) {
      return res.status(400).json({
        success: false,
        message: "Este correo electrónico ya está registrado",
      });
    }

    // Error: Edad fuera de rango (Error 51004 del SP)
    if (
      err.message.includes("edad entre 10 y 125") ||
      err.message.includes("FechaNacimiento fuera del rango")
    ) {
      return res.status(400).json({
        success: false,
        message: "La edad debe estar entre 10 y 125 años",
      });
    }

    // Error: Correo requerido (Error 51000 del SP)
    if (err.message.includes("CorreoElectronico es requerido")) {
      return res.status(400).json({
        success: false,
        message: "El correo electrónico es obligatorio",
      });
    }

    // Error: Fecha de nacimiento requerida (Error 51003 del SP)
    if (err.message.includes("FechaNacimiento es obligatoria")) {
      return res.status(400).json({
        success: false,
        message: "La fecha de nacimiento es obligatoria",
      });
    }

    // Error genérico
    res.status(500).json({
      success: false,
      message: "Error al registrar usuario. Por favor, intenta nuevamente.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// REGISTRO DE REPARTIDORES
// ========================================

app.post("/registro-repartidor", async (req, res) => {
  console.log("🚚 POST /registro-repartidor recibido");

  try {
    const {
      password,
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      telefono,
      email,
      licencia,
      placa,
      vehiculo,
    } = req.body;

    console.log("📋 Datos recibidos:", {
      nombre,
      apellidoPaterno,
      telefono,
      email,
      licencia,
      placa,
      vehiculo,
    });

    // ========================================
    // VALIDACIONES
    // ========================================

    if (
      !password ||
      !nombre ||
      !apellidoPaterno ||
      !telefono ||
      !email ||
      !licencia ||
      !placa ||
      !vehiculo
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Faltan campos obligatorios: Contraseña, Nombre, Apellido Paterno, Teléfono, Email, Licencia, Placa, Vehículo",
      });
    }

    // Validar longitud de contraseña
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "La contraseña debe tener al menos 8 caracteres",
      });
    }

    // Validar teléfono (10 dígitos)
    if (!/^\d{10}$/.test(telefono)) {
      return res.status(400).json({
        success: false,
        message: "El teléfono debe tener 10 dígitos",
      });
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "El correo electrónico no tiene un formato válido",
      });
    }

    // Validar licencia (14 dígitos)

    if (!/^\d{14}$/.test(licencia)) {
      return res.status(400).json({
        success: false,
        message: "El número de licencia debe tener 14 dígitos",
      });
    }

    // Validar placa (5-7 caracteres)
    if (placa.length < 5 || placa.length > 7) {
      return res.status(400).json({
        success: false,
        message: "La placa debe tener entre 5 y 7 caracteres",
      });
    }

    // Validar vehículo (5-90 caracteres)
    if (vehiculo.length < 5 || vehiculo.length > 90) {
      return res.status(400).json({
        success: false,
        message: "El vehículo debe tener entre 5 y 90 caracteres",
      });
    }

    console.log("✅ Validaciones pasadas");

    // ========================================
    // HASHEAR CONTRASEÑA
    // ========================================

    console.log("🔐 Hasheando contraseña...");
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // ========================================
    // LLAMAR AL STORED PROCEDURE
    // ========================================

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Llamando a usp_CrearUsuarioConPerfil...");

    const request = pool.request();

    // Parámetros de entrada
    request.input("CorreoElectronico", sql.NVarChar(255), email);
    request.input("PasswordHash", sql.NVarChar(255), hashedPassword);
    request.input("Nombre", sql.NVarChar(100), nombre);
    request.input("ApellidoPaterno", sql.NVarChar(100), apellidoPaterno);
    request.input(
      "ApellidoMaterno",
      sql.NVarChar(100),
      apellidoMaterno || null
    );
    request.input("Rol", sql.NVarChar(20), "REPARTIDOR");

    // Parámetros específicos para REPARTIDOR
    request.input("TelefonoRepartidor", sql.NVarChar(30), telefono);
    request.input("NumeroLicencia", sql.NVarChar(50), licencia);
    request.input("Vehiculo", sql.NVarChar(100), vehiculo);
    request.input("PlacaVehiculo", sql.NVarChar(20), placa.toUpperCase());

    // Parámetro de salida
    request.output("NewUsuarioID", sql.Int);

    // Ejecutar el SP
    await request.execute("usp_CrearUsuarioConPerfil");

    const newUsuarioID = request.parameters.NewUsuarioID.value;

    console.log(
      `✅ Repartidor registrado exitosamente con ID: ${newUsuarioID}`
    );

    res.status(201).json({
      success: true,
      message:
        "Solicitud de registro enviada. Un administrador revisará tu solicitud pronto.",
      usuarioID: newUsuarioID,
    });
  } catch (err) {
    console.error("❌ Error al registrar repartidor:", err);

    // Manejar errores específicos del SP
    if (err.message.includes("ya existe")) {
      return res.status(409).json({
        success: false,
        message: "El teléfono ya está registrado",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al registrar repartidor",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Verificar sesión válida

// ========================================
// LOGIN DE CLIENTES
// ========================================

// Login de cliente
app.post("/login-cliente", async (req, res) => {
  console.log("🔐 POST /login-cliente recibido");

  try {
    const { correo, password } = req.body;

    console.log("Correo recibido:", correo);

    // Validaciones básicas
    if (!correo || !password) {
      return res.status(400).json({
        success: false,
        message: "Correo y contraseña son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    // 1. Buscar usuario por correo con rol CLIENTE
    const resultUsuario = await pool
      .request()
      .input("correo", sql.NVarChar, correo).query(`
        SELECT 
          u.UsuarioID,
          u.CorreoElectronico,
          u.PasswordHash,
          u.Nombre,
          u.ApellidoPaterno,
          u.ApellidoMaterno,
          u.Rol,
          u.Activo,
          u.IntentosFallidosAcceso
        FROM Usuarios u
        WHERE u.CorreoElectronico = @correo
          AND u.Rol = 'CLIENTE'
      `);

    // Usuario no encontrado o no es cliente
    if (resultUsuario.recordset.length === 0) {
      console.log("❌ Usuario no encontrado o no es cliente");
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
      });
    }

    const usuario = resultUsuario.recordset[0];

    // 2. Verificar si el usuario está activo
    if (!usuario.Activo) {
      console.log("❌ Usuario inactivo");
      return res.status(403).json({
        success: false,
        message: "Usuario inactivo. Contacte al administrador.",
      });
    }

    // 3. Verificar intentos fallidos (bloqueo después de 5 intentos para clientes)
    if (usuario.IntentosFallidosAcceso >= 5) {
      console.log("❌ Cuenta bloqueada por intentos fallidos");
      return res.status(403).json({
        success: false,
        message:
          "Cuenta bloqueada por múltiples intentos fallidos. Contacte al soporte.",
        bloqueada: true,
      });
    }

    // 4. Verificar contraseña con bcrypt
    const passwordValida = await bcrypt.compare(password, usuario.PasswordHash);

    if (!passwordValida) {
      console.log("❌ Contraseña incorrecta");

      // Registrar intento fallido
      const sessionIDFallido = uuidv4();
      await pool
        .request()
        .input("usuarioID", sql.Int, usuario.UsuarioID)
        .input("tipoEvento", sql.NVarChar, "INTENTO_FALLIDO")
        .input("sessionID", sql.NVarChar, sessionIDFallido)
        .output("newAccesoID", sql.Int)
        .execute("usp_RegistrarAcceso");

      const intentosActualizados = usuario.IntentosFallidosAcceso + 1;

      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
        intentos: intentosActualizados,
        advertencia:
          intentosActualizados >= 3
            ? `Quedan ${
                5 - intentosActualizados
              } intentos antes de bloquear la cuenta`
            : null,
      });
    }

    // 5. Obtener información del perfil de cliente
    const resultPerfil = await pool
      .request()
      .input("usuarioID", sql.Int, usuario.UsuarioID).query(`
        SELECT 
          Telefono,
          FechaNacimiento,
          FechaRegistro
        FROM PerfilCliente
        WHERE UsuarioID = @usuarioID
      `);

    const perfil = resultPerfil.recordset[0] || {};

    // 6. Generar SessionID único
    const sessionID = uuidv4();

    // 7. Registrar LOGIN exitoso en RegistroAccesos
    await pool
      .request()
      .input("usuarioID", sql.Int, usuario.UsuarioID)
      .input("tipoEvento", sql.NVarChar, "LOGIN")
      .input("sessionID", sql.NVarChar, sessionID)
      .input("resetIntentosOnLogin", sql.Bit, 1) // Resetear intentos fallidos
      .output("newAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Login exitoso para cliente:", usuario.CorreoElectronico);

    // 8. Preparar datos del usuario para el frontend
    const datosUsuario = {
      usuarioID: usuario.UsuarioID,
      correo: usuario.CorreoElectronico,
      nombre: usuario.Nombre,
      apellidoPaterno: usuario.ApellidoPaterno,
      apellidoMaterno: usuario.ApellidoMaterno,
      nombreCompleto: `${usuario.Nombre || ""} ${
        usuario.ApellidoPaterno || ""
      } ${usuario.ApellidoMaterno || ""}`.trim(),
      rol: usuario.Rol,
      telefono: perfil.Telefono,
      fechaNacimiento: perfil.FechaNacimiento,
      sessionID: sessionID,
    };

    // 9. Responder con éxito
    res.status(200).json({
      success: true,
      message: "Login exitoso",
      usuario: datosUsuario,
    });
  } catch (err) {
    console.error("❌ Error en login de cliente:", err);
    res.status(500).json({
      success: false,
      message: "Error en el servidor",
      error: err.message,
    });
  }
});

// Login de repartidor
app.post("/login-repartidor", async (req, res) => {
  console.log("🚚 POST /login-repartidor recibido");

  try {
    const { telefono, password } = req.body;

    console.log("Teléfono recibido:", telefono);

    // Validaciones básicas
    if (!telefono || !password) {
      return res.status(400).json({
        success: false,
        message: "Teléfono y contraseña son obligatorios",
      });
    }

    // Validar formato de teléfono
    if (!/^\d{10}$/.test(telefono)) {
      return res.status(400).json({
        success: false,
        message: "El teléfono debe tener 10 dígitos",
      });
    }

    const pool = await sql.connect(dbConfig);

    // 1. Buscar usuario por teléfono con rol REPARTIDOR
    const resultUsuario = await pool
      .request()
      .input("telefono", sql.NVarChar, telefono).query(`
        SELECT 
          u.UsuarioID,
          u.CorreoElectronico,
          u.PasswordHash,
          u.Nombre,
          u.ApellidoPaterno,
          u.ApellidoMaterno,
          u.Rol,
          u.Activo,
          u.IntentosFallidosAcceso,
          pr.Estado AS EstadoRepartidor,
          pr.NumeroLicencia,
          pr.PlacaVehiculo,
          pr.Vehiculo,
          pr.Telefono
        FROM Usuarios u
        INNER JOIN PerfilRepartidor pr ON u.UsuarioID = pr.UsuarioID
        WHERE pr.Telefono = @telefono
          AND u.Rol = 'REPARTIDOR'
      `);

    // Usuario no encontrado o no es repartidor
    if (resultUsuario.recordset.length === 0) {
      console.log("❌ Repartidor no encontrado");
      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
      });
    }

    const usuario = resultUsuario.recordset[0];

    // 2. Verificar si el usuario está activo
    if (!usuario.Activo) {
      console.log("❌ Usuario inactivo");
      return res.status(403).json({
        success: false,
        message: "Usuario inactivo. Contacte al administrador.",
      });
    }

    // 3. Verificar estado del repartidor
    if (usuario.EstadoRepartidor === "PENDIENTE_POR_CONFIRMAR") {
      console.log("⚠️ Repartidor pendiente de aprobación");
      return res.status(403).json({
        success: false,
        message:
          "Tu solicitud de registro está pendiente de aprobación por un administrador.",
        estado: "PENDIENTE_POR_CONFIRMAR",
      });
    }

    if (usuario.EstadoRepartidor === "RECHAZADO") {
      console.log("❌ Repartidor rechazado");
      return res.status(403).json({
        success: false,
        message:
          "Tu solicitud de registro fue rechazada. Contacta al administrador para más información.",
        estado: "RECHAZADO",
      });
    }

    if (usuario.EstadoRepartidor !== "DISPONIBLE") {
      console.log("❌ Repartidor no activo");
      return res.status(403).json({
        success: false,
        message: "Tu cuenta no está activa. Contacta al administrador.",
      });
    }

    // 4. Verificar intentos fallidos (bloqueo después de 5 intentos)
    if (usuario.IntentosFallidosAcceso >= 5) {
      console.log("❌ Cuenta bloqueada por intentos fallidos");
      return res.status(403).json({
        success: false,
        message:
          "Cuenta bloqueada por múltiples intentos fallidos. Contacte al administrador.",
        bloqueada: true,
      });
    }

    // 5. Verificar contraseña con bcrypt
    const passwordValida = await bcrypt.compare(password, usuario.PasswordHash);

    if (!passwordValida) {
      console.log("❌ Contraseña incorrecta");

      // Registrar intento fallido
      const sessionIDFallido = uuidv4();
      await pool
        .request()
        .input("usuarioID", sql.Int, usuario.UsuarioID)
        .input("tipoEvento", sql.NVarChar, "INTENTO_FALLIDO")
        .input("sessionID", sql.NVarChar, sessionIDFallido)
        .output("newAccesoID", sql.Int)
        .execute("usp_RegistrarAcceso");

      const intentosActualizados = usuario.IntentosFallidosAcceso + 1;

      return res.status(401).json({
        success: false,
        message: "Credenciales incorrectas",
        intentos: intentosActualizados,
        advertencia:
          intentosActualizados >= 3
            ? `Quedan ${
                5 - intentosActualizados
              } intentos antes de bloquear la cuenta`
            : null,
      });
    }

    // 6. Generar SessionID único
    const sessionID = uuidv4();

    // 7. Registrar LOGIN exitoso en RegistroAccesos
    await pool
      .request()
      .input("usuarioID", sql.Int, usuario.UsuarioID)
      .input("tipoEvento", sql.NVarChar, "LOGIN")
      .input("sessionID", sql.NVarChar, sessionID)
      .input("resetIntentosOnLogin", sql.Bit, 1) // Resetear intentos fallidos
      .output("newAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Login exitoso para repartidor:", usuario.Telefono);

    // 8. Preparar datos del usuario para el frontend
    const datosUsuario = {
      usuarioID: usuario.UsuarioID,
      correo: usuario.CorreoElectronico,
      telefono: usuario.Telefono,
      nombre: usuario.Nombre,
      apellidoPaterno: usuario.ApellidoPaterno,
      apellidoMaterno: usuario.ApellidoMaterno,
      nombreCompleto: `${usuario.Nombre || ""} ${
        usuario.ApellidoPaterno || ""
      } ${usuario.ApellidoMaterno || ""}`.trim(),
      rol: usuario.Rol,
      licencia: usuario.NumeroLicencia,
      placa: usuario.PlacaVehiculo,
      vehiculo: usuario.Vehiculo,
      estado: usuario.EstadoRepartidor,
      sessionID: sessionID,
    };

    // 9. Responder con éxito
    res.status(200).json({
      success: true,
      message: "Login exitoso",
      usuario: datosUsuario,
    });
  } catch (err) {
    console.error("❌ Error en login de repartidor:", err);
    res.status(500).json({
      success: false,
      message: "Error en el servidor",
      error: err.message,
    });
  }
});

// ========================================
// CREAR VENTA (PEDIDO)
// ========================================

app.post("/crear-venta", async (req, res) => {
  console.log("🛒 POST /crear-venta recibido");

  try {
    const { usuarioID, productos } = req.body;

    console.log("📋 Datos recibidos:", {
      usuarioID,
      cantidadProductos: productos?.length,
    });

    // ========================================
    // VALIDACIONES
    // ========================================

    // 1. Validar que exista usuarioID
    if (!usuarioID) {
      return res.status(400).json({
        success: false,
        message: "UsuarioID es obligatorio",
      });
    }

    // 2. Validar que exista array de productos
    if (!productos || !Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Debe enviar al menos un producto",
      });
    }

    // 3. Validar estructura de cada producto
    for (let i = 0; i < productos.length; i++) {
      const prod = productos[i];

      if (!prod.ProductoID || !prod.Cantidad) {
        return res.status(400).json({
          success: false,
          message: `Producto en posición ${i} tiene estructura inválida. Se requiere ProductoID y Cantidad`,
        });
      }

      if (prod.Cantidad <= 0) {
        return res.status(400).json({
          success: false,
          message: `La cantidad del producto ${prod.ProductoID} debe ser mayor a 0`,
        });
      }
    }

    console.log("✅ Validaciones pasadas");

    // ========================================
    // CONVERTIR A JSON STRING
    // ========================================

    const productosJSON = JSON.stringify(productos);
    console.log("📦 JSON generado:", productosJSON);

    // ========================================
    // LLAMAR AL STORED PROCEDURE
    // ========================================

    const pool = await sql.connect(dbConfig);

    console.log("=".repeat(60));
    console.log("📋 JSON QUE SE ENVIARÁ AL SP:");
    console.log(JSON.stringify(productos, null, 2));
    console.log("📋 STRING DEL JSON:");
    console.log(JSON.stringify(productos));
    console.log("=".repeat(60));

    console.log("🗄️ Llamando a usp_CrearVenta_FromJson...");

    const request = pool.request();

    // Parámetros de entrada
    request.input("UsuarioID", sql.Int, usuarioID);
    request.input("ItemsJson", sql.NVarChar(sql.MAX), productosJSON);

    // Parámetro de salida
    request.output("NewVentaID", sql.Int);

    // Ejecutar el SP
    const result = await request.execute("usp_CrearVenta_FromJson");

    const newVentaID = result.output.NewVentaID;

    console.log(`✅ Venta creada exitosamente con ID: ${newVentaID}`);

    // ========================================
    // RESPONDER AL FRONTEND
    // ========================================

    res.status(201).json({
      success: true,
      message: "Venta registrada exitosamente",
      ventaID: newVentaID,
    });
  } catch (err) {
    console.error("❌ Error al crear venta:", err);

    // ========================================
    // MANEJO DE ERRORES
    // ========================================

    // Error: Producto no encontrado
    if (err.message.includes("no existe en ProductosPrueba")) {
      return res.status(400).json({
        success: false,
        message: "Uno o más productos no existen en el inventario",
      });
    }

    // Error: Stock insuficiente
    if (
      err.message.includes("stock insuficiente") ||
      err.message.includes("Cantidad no disponible")
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock insuficiente para completar la venta",
      });
    }

    // Error: JSON inválido
    if (err.message.includes("JSON inválido")) {
      return res.status(400).json({
        success: false,
        message: "Formato de productos inválido",
      });
    }

    // Error genérico
    res.status(500).json({
      success: false,
      message: "Error al procesar la venta. Por favor, intenta nuevamente.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// OBTENER DETALLES DE UNA VENTA
// ========================================

app.get("/venta/:ventaID", async (req, res) => {
  console.log("📋 GET /venta/:ventaID recibido");

  try {
    const { ventaID } = req.params;

    console.log("🔍 Buscando venta ID:", ventaID);

    // Validar que ventaID sea un número
    if (isNaN(ventaID)) {
      return res.status(400).json({
        success: false,
        message: "ID de venta inválido",
      });
    }

    const pool = await sql.connect(dbConfig);

    // ========================================
    // 1. OBTENER DATOS DE LA VENTA
    // ========================================

    console.log("🗄️ Consultando datos de la venta...");

    const resultVenta = await pool.request().input("VentaID", sql.Int, ventaID)
      .query(`
        SELECT 
          v.VentaID,
          v.UsuarioID,
          v.Fecha,
          CONVERT(VARCHAR(8), v.Hora, 108) AS Hora,
          v.Total,
          v.Estado,
          v.Observaciones,
          u.Nombre,
          u.ApellidoPaterno,
          u.ApellidoMaterno,
          (u.Nombre + ' ' + u.ApellidoPaterno + ' ' + ISNULL(u.ApellidoMaterno, '')) AS NombreCompleto
        FROM Ventas v
        INNER JOIN Usuarios u ON v.UsuarioID = u.UsuarioID
        WHERE v.VentaID = @VentaID
      `);

    if (resultVenta.recordset.length === 0) {
      console.log("❌ Venta no encontrada");
      return res.status(404).json({
        success: false,
        message: "Venta no encontrada",
      });
    }

    const venta = resultVenta.recordset[0];
    console.log("✅ Venta encontrada:", venta.VentaID);

    // ========================================
    // 2. OBTENER ITEMS DE LA VENTA
    // ========================================

    console.log("🗄️ Consultando items de la venta...");

    const resultItems = await pool.request().input("VentaID", sql.Int, ventaID)
      .query(`
        SELECT 
          vi.VentaItemID,
          vi.ProductoID,
          vi.Cantidad,
          vi.PrecioUnitario,
          vi.Subtotal,
          pp.Nombre AS NombreProducto,
          pp.Descripcion,
          pp.ImagePath
        FROM VentaItems vi
        INNER JOIN ProductosPrueba pp ON vi.ProductoID = pp.Id
        WHERE vi.VentaID = @VentaID
        ORDER BY vi.VentaItemID
      `);

    console.log(`✅ ${resultItems.recordset.length} items encontrados`);

    // ========================================
    // 3. CALCULAR SUBTOTAL E IVA
    // ========================================

    const subtotal = venta.Total / 1.16; // Remover IVA
    const iva = venta.Total - subtotal;

    // ========================================
    // 4. RESPONDER CON TODOS LOS DATOS
    // ========================================

    res.status(200).json({
      success: true,
      venta: {
        ventaID: venta.VentaID,
        usuarioID: venta.UsuarioID,
        fecha: venta.Fecha,
        hora: venta.Hora,
        estado: venta.Estado,
        observaciones: venta.Observaciones,
        nombreCliente: venta.NombreCompleto,
        subtotal: parseFloat(subtotal.toFixed(2)),
        iva: parseFloat(iva.toFixed(2)),
        total: parseFloat(venta.Total),
      },
      items: resultItems.recordset.map((item) => ({
        ventaItemID: item.VentaItemID,
        productoID: item.ProductoID,
        nombreProducto: item.NombreProducto,
        descripcion: item.Descripcion,
        imagePath: item.ImagePath,
        cantidad: parseFloat(item.Cantidad),
        precioUnitario: parseFloat(item.PrecioUnitario),
        subtotal: parseFloat(item.Subtotal),
      })),
    });
  } catch (err) {
    console.error("❌ Error al obtener venta:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener detalles de la venta",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// OBTENER HISTORIAL DE PEDIDOS DE UN CLIENTE
// ========================================

app.get("/historial-pedidos/:usuarioID", async (req, res) => {
  console.log("📜 GET /historial-pedidos/:usuarioID recibido");

  try {
    const { usuarioID } = req.params;

    console.log("🔍 Buscando pedidos del usuario ID:", usuarioID);

    // Validar que usuarioID sea un número
    if (isNaN(usuarioID)) {
      return res.status(400).json({
        success: false,
        message: "ID de usuario inválido",
      });
    }

    const pool = await sql.connect(dbConfig);

    // ========================================
    // CONSULTAR PEDIDOS CON CONTEO DE ITEMS
    // ========================================

    console.log("🗄️ Consultando historial de pedidos...");

    const result = await pool.request().input("UsuarioID", sql.Int, usuarioID)
      .query(`
        SELECT 
          v.VentaID,
          v.Fecha,
          v.Hora,
          v.Total,
          v.Estado,
          v.Observaciones,
          COUNT(vi.VentaItemID) AS CantidadItems
        FROM Ventas v
        LEFT JOIN VentaItems vi ON v.VentaID = vi.VentaID
        WHERE v.UsuarioID = @UsuarioID
        GROUP BY v.VentaID, v.Fecha, v.Hora, v.Total, v.Estado, v.Observaciones
        ORDER BY v.Fecha DESC, v.Hora DESC
      `);

    console.log(`✅ ${result.recordset.length} pedidos encontrados`);

    // Formatear datos
    const pedidos = result.recordset.map((pedido) => ({
      ventaID: pedido.VentaID,
      fecha: pedido.Fecha,
      hora: pedido.Hora,
      total: parseFloat(pedido.Total),
      estado: pedido.Estado,
      observaciones: pedido.Observaciones,
      cantidadItems: pedido.CantidadItems,
    }));

    res.status(200).json({
      success: true,
      pedidos: pedidos,
      total: pedidos.length,
    });
  } catch (err) {
    console.error("❌ Error al obtener historial de pedidos:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener historial de pedidos",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// OBTENER DIRECCIONES DE UN CLIENTE
// ========================================

app.get("/direcciones/:usuarioID", async (req, res) => {
  console.log("📍 GET /direcciones/:usuarioID recibido");

  try {
    const { usuarioID } = req.params;

    console.log("🔍 Buscando direcciones del usuario ID:", usuarioID);

    if (isNaN(usuarioID)) {
      return res.status(400).json({
        success: false,
        message: "ID de usuario inválido",
      });
    }

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Consultando direcciones...");

    const result = await pool.request().input("UsuarioID", sql.Int, usuarioID)
      .query(`
        SELECT 
          DireccionID,
          UsuarioID,
          Calle,
          NumeroExterior,
          NumeroInterior,
          Colonia,
          Ciudad,
          Estado,
          CodigoPostal,
          Pais,
          EsPredeterminada
        FROM DireccionCliente
        WHERE UsuarioID = @UsuarioID
        ORDER BY EsPredeterminada DESC, FechaCreacion DESC
      `);

    console.log(`✅ ${result.recordset.length} direcciones encontradas`);

    const direcciones = result.recordset.map((dir) => ({
      direccionID: dir.DireccionID,
      calle: dir.Calle,
      numeroExterior: dir.NumeroExterior,
      numeroInterior: dir.NumeroInterior,
      colonia: dir.Colonia,
      ciudad: dir.Ciudad,
      estado: dir.Estado,
      codigoPostal: dir.CodigoPostal,
      pais: dir.Pais,
      esPredeterminada: dir.EsPredeterminada,
    }));

    res.status(200).json({
      success: true,
      direcciones: direcciones,
      total: direcciones.length,
    });
  } catch (err) {
    console.error("❌ Error al obtener direcciones:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener direcciones",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// AGREGAR NUEVA DIRECCIÓN
// ========================================

app.post("/agregar-direccion", async (req, res) => {
  console.log("📍 POST /agregar-direccion recibido");

  try {
    const {
      usuarioID,
      calle,
      numeroExterior,
      numeroInterior,
      colonia,
      ciudad,
      estado,
      codigoPostal,
      pais,
      esPredeterminada,
    } = req.body;

    console.log("📋 Datos recibidos:", {
      usuarioID,
      calle,
      numeroExterior,
      ciudad,
      estado,
    });

    // ========================================
    // VALIDACIONES
    // ========================================

    if (!usuarioID) {
      return res.status(400).json({
        success: false,
        message: "UsuarioID es obligatorio",
      });
    }

    if (!calle || !numeroExterior || !ciudad || !estado || !codigoPostal) {
      return res.status(400).json({
        success: false,
        message:
          "Faltan campos obligatorios: Calle, Número Exterior, Ciudad, Estado, Código Postal",
      });
    }

    // Validar CP (5 dígitos)
    if (!/^\d{5}$/.test(codigoPostal)) {
      return res.status(400).json({
        success: false,
        message: "Código postal debe tener 5 dígitos",
      });
    }

    console.log("✅ Validaciones pasadas");

    // ========================================
    // LLAMAR AL STORED PROCEDURE
    // ========================================

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Llamando a usp_AgregarDireccionCliente...");

    const request = pool.request();

    // Parámetros de entrada
    request.input("UsuarioID", sql.Int, usuarioID);
    request.input("Calle", sql.NVarChar(250), calle);
    request.input("NumeroExterior", sql.NVarChar(50), numeroExterior);
    request.input("NumeroInterior", sql.NVarChar(50), numeroInterior || null);
    request.input("Colonia", sql.NVarChar(150), colonia || null);
    request.input("Ciudad", sql.NVarChar(150), ciudad);
    request.input("Estado", sql.NVarChar(150), estado);
    request.input("CodigoPostal", sql.NVarChar(20), codigoPostal);
    request.input("Pais", sql.NVarChar(100), pais || "México");
    request.input("Latitud", sql.Decimal(9, 6), null);
    request.input("Longitud", sql.Decimal(9, 6), null);
    request.input("EsPredeterminada", sql.Bit, esPredeterminada ? 1 : 0);

    // Parámetro de salida
    request.output("NewDireccionID", sql.Int);

    // Ejecutar el SP
    await request.execute("usp_AgregarDireccionCliente");

    const newDireccionID = request.parameters.NewDireccionID.value;

    console.log(`✅ Dirección creada exitosamente con ID: ${newDireccionID}`);

    res.status(201).json({
      success: true,
      message: "Dirección agregada exitosamente",
      direccionID: newDireccionID,
    });
  } catch (err) {
    console.error("❌ Error al agregar dirección:", err);

    // Manejar errores específicos del SP
    if (err.message.includes("Usuario no encontrado")) {
      return res.status(404).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al agregar dirección",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// ENDPOINTS DE REPARTIDORES
// ========================================

// Obtener pedidos disponibles (sin asignar)
app.get("/pedidos-disponibles", async (req, res) => {
  console.log("📦 GET /pedidos-disponibles recibido");

  try {
    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Ejecutando usp_ObtenerPedidosDisponibles...");

    const result = await pool
      .request()
      .execute("usp_ObtenerPedidosDisponibles");

    console.log(`✅ ${result.recordset.length} pedidos disponibles`);

    const pedidos = result.recordset.map((p) => ({
      ventaID: p.VentaID,
      fecha: p.Fecha,
      hora: p.Hora,
      total: parseFloat(p.Total),
      estado: p.Estado,
      nombreCliente: p.NombreCompleto,
      cantidadItems: p.CantidadItems,
      direccion: {
        calle: p.Calle,
        numeroExterior: p.NumeroExterior,
        numeroInterior: p.NumeroInterior,
        colonia: p.Colonia,
        ciudad: p.Ciudad,
        estado: p.EstadoDireccion,
        codigoPostal: p.CodigoPostal,
      },
    }));

    res.status(200).json({
      success: true,
      pedidos: pedidos,
      total: pedidos.length,
    });
  } catch (err) {
    console.error("❌ Error al obtener pedidos disponibles:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener pedidos disponibles",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener pedidos asignados al repartidor
app.get("/pedidos-repartidor/:repartidorID", async (req, res) => {
  console.log("📦 GET /pedidos-repartidor/:repartidorID recibido");

  try {
    const { repartidorID } = req.params;

    if (isNaN(repartidorID)) {
      return res.status(400).json({
        success: false,
        message: "ID de repartidor inválido",
      });
    }

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Ejecutando usp_ObtenerPedidosRepartidor...");

    const result = await pool
      .request()
      .input("RepartidorID", sql.Int, repartidorID)
      .execute("usp_ObtenerPedidosRepartidor");

    console.log(`✅ ${result.recordset.length} pedidos asignados`);

    const pedidos = result.recordset.map((p) => ({
      ventaID: p.VentaID,
      fecha: p.Fecha,
      hora: p.Hora,
      total: parseFloat(p.Total),
      estado: p.Estado,
      nombreCliente: p.NombreCompleto,
      telefono: p.Telefono,
      cantidadItems: p.CantidadItems,
      direccion: {
        calle: p.Calle,
        numeroExterior: p.NumeroExterior,
        numeroInterior: p.NumeroInterior,
        colonia: p.Colonia,
        ciudad: p.Ciudad,
        estado: p.EstadoDireccion,
        codigoPostal: p.CodigoPostal,
      },
    }));

    res.status(200).json({
      success: true,
      pedidos: pedidos,
      total: pedidos.length,
    });
  } catch (err) {
    console.error("❌ Error al obtener pedidos del repartidor:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener pedidos",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Tomar pedido (asignarse)
app.post("/tomar-pedido", async (req, res) => {
  console.log("✋ POST /tomar-pedido recibido");

  try {
    const { ventaID, repartidorID } = req.body;

    console.log("📋 Datos:", { ventaID, repartidorID });

    if (!ventaID || !repartidorID) {
      return res.status(400).json({
        success: false,
        message: "VentaID y RepartidorID son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Ejecutando usp_TomarPedido...");

    const result = await pool
      .request()
      .input("VentaID", sql.Int, ventaID)
      .input("RepartidorID", sql.Int, repartidorID)
      .execute("usp_TomarPedido");

    console.log("✅ Pedido tomado exitosamente");

    res.status(200).json({
      success: true,
      message: "Pedido asignado exitosamente",
    });
  } catch (err) {
    console.error("❌ Error al tomar pedido:", err);

    // Errores específicos del SP
    if (err.message.includes("no está disponible")) {
      return res.status(409).json({
        success: false,
        message: "Este pedido ya fue tomado por otro repartidor",
      });
    }

    if (err.message.includes("no es un repartidor válido")) {
      return res.status(403).json({
        success: false,
        message: "No tienes permisos de repartidor",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al tomar el pedido",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Cambiar estado del pedido
app.put("/cambiar-estado-pedido", async (req, res) => {
  console.log("🔄 PUT /cambiar-estado-pedido recibido");

  try {
    const { ventaID, repartidorID, nuevoEstado } = req.body;

    console.log("📋 Datos:", { ventaID, repartidorID, nuevoEstado });

    if (!ventaID || !repartidorID || !nuevoEstado) {
      return res.status(400).json({
        success: false,
        message: "VentaID, RepartidorID y NuevoEstado son obligatorios",
      });
    }

    // Validar que el nuevo estado sea válido
    const estadosValidos = ["EN_CAMINO", "ENTREGADO"];
    if (!estadosValidos.includes(nuevoEstado)) {
      return res.status(400).json({
        success: false,
        message: "Estado no válido. Usa: EN_CAMINO o ENTREGADO",
      });
    }

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Ejecutando usp_CambiarEstadoPedido...");

    const result = await pool
      .request()
      .input("VentaID", sql.Int, ventaID)
      .input("RepartidorID", sql.Int, repartidorID)
      .input("NuevoEstado", sql.NVarChar(50), nuevoEstado)
      .execute("usp_CambiarEstadoPedido");

    console.log("✅ Estado actualizado exitosamente");

    res.status(200).json({
      success: true,
      message: "Estado actualizado exitosamente",
    });
  } catch (err) {
    console.error("❌ Error al cambiar estado:", err);

    // Errores específicos del SP
    if (err.message.includes("no está asignado a ti")) {
      return res.status(403).json({
        success: false,
        message: "Este pedido no está asignado a ti",
      });
    }

    if (err.message.includes("Transición no permitida")) {
      return res.status(400).json({
        success: false,
        message: "No puedes cambiar a ese estado desde el estado actual",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al cambiar estado del pedido",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// ENDPOINTS DEL DASHBOARD DE ADMIN
// ========================================

// Obtener perfil del administrador
app.get("/perfil-admin/:usuarioID", async (req, res) => {
  console.log("👨‍💼 GET /perfil-admin/:usuarioID recibido");

  try {
    const { usuarioID } = req.params;

    if (isNaN(usuarioID)) {
      return res.status(400).json({
        success: false,
        message: "ID de usuario inválido",
      });
    }

    const pool = await sql.connect(dbConfig);

    const result = await pool.request().input("UsuarioID", sql.Int, usuarioID)
      .query(`
        SELECT 
          pa.NumeroEmpleado,
          pa.Jerarquia,
          pa.FechaContratacion,
          pa.FechaRegistro
        FROM PerfilAdministrador pa
        WHERE pa.UsuarioID = @UsuarioID
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Perfil de administrador no encontrado",
      });
    }

    res.status(200).json({
      success: true,
      perfil: {
        numeroEmpleado: result.recordset[0].NumeroEmpleado,
        jerarquia: result.recordset[0].Jerarquia,
        fechaContratacion: result.recordset[0].FechaContratacion,
        fechaRegistro: result.recordset[0].FechaRegistro,
      },
    });
  } catch (err) {
    console.error("❌ Error al obtener perfil admin:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener perfil",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener estadísticas del dashboard
app.get("/estadisticas-dashboard", async (req, res) => {
  console.log("📊 GET /estadisticas-dashboard recibido");

  try {
    const pool = await sql.connect(dbConfig);

    // Ventas de hoy
    const ventasHoy = await pool.request().query(`
      SELECT ISNULL(SUM(Total), 0) AS VentasHoy
      FROM Ventas
      WHERE CAST(Fecha AS DATE) = CAST(GETDATE() AS DATE)
        AND Estado IN ('ASIGNADO', 'EN_CAMINO', 'ENTREGADO')
    `);

    // Pedidos pendientes
    const pedidosPendientes = await pool.request().query(`
      SELECT COUNT(*) AS Total
      FROM Ventas
      WHERE Estado IN ('PENDIENTE', 'ASIGNADO', 'EN_CAMINO')
    `);

    // Repartidores activos
    const repartidoresActivos = await pool.request().query(`
      SELECT COUNT(*) AS Total
      FROM PerfilRepartidor
      WHERE Estado = 'ACTIVO'
    `);

    // Total clientes
    const totalClientes = await pool.request().query(`
      SELECT COUNT(*) AS Total
      FROM Usuarios
      WHERE Rol = 'CLIENTE'
        AND Activo = 1
    `);

    res.status(200).json({
      success: true,
      estadisticas: {
        ventasHoy: parseFloat(ventasHoy.recordset[0].VentasHoy),
        pedidosPendientes: pedidosPendientes.recordset[0].Total,
        repartidoresActivos: repartidoresActivos.recordset[0].Total,
        totalClientes: totalClientes.recordset[0].Total,
      },
    });
  } catch (err) {
    console.error("❌ Error al obtener estadísticas:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener estadísticas",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener pedidos recientes
app.get("/pedidos-recientes", async (req, res) => {
  console.log("📦 GET /pedidos-recientes recibido");

  try {
    const limit = req.query.limit || 10;

    const pool = await sql.connect(dbConfig);

    const result = await pool.request().input("Limit", sql.Int, limit).query(`
        SELECT TOP (@Limit)
          v.VentaID,
          v.Fecha,
          v.Total,
          v.Estado,
          (u.Nombre + ' ' + u.ApellidoPaterno + ' ' + ISNULL(u.ApellidoMaterno, '')) AS NombreCliente
        FROM Ventas v
        INNER JOIN Usuarios u ON v.UsuarioID = u.UsuarioID
        ORDER BY v.Fecha DESC, v.Hora DESC
      `);

    res.status(200).json({
      success: true,
      pedidos: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener pedidos recientes:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener pedidos recientes",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener todos los pedidos con filtros
app.get("/todos-pedidos", async (req, res) => {
  console.log("📦 GET /todos-pedidos recibido");

  try {
    const { estado, buscar } = req.query;

    const pool = await sql.connect(dbConfig);
    const request = pool.request();

    let query = `
      SELECT 
        v.VentaID,
        v.Fecha,
        CONVERT(VARCHAR(8), v.Hora, 108) AS Hora,
        v.Total,
        v.Estado,
        (u.Nombre + ' ' + u.ApellidoPaterno + ' ' + ISNULL(u.ApellidoMaterno, '')) AS NombreCliente,
        CASE 
          WHEN v.RepartidorID IS NOT NULL 
          THEN (ur.Nombre + ' ' + ur.ApellidoPaterno)
          ELSE NULL
        END AS NombreRepartidor
      FROM Ventas v
      INNER JOIN Usuarios u ON v.UsuarioID = u.UsuarioID
      LEFT JOIN Usuarios ur ON v.RepartidorID = ur.UsuarioID
      WHERE 1=1
    `;

    if (estado) {
      query += ` AND v.Estado = @Estado`;
      request.input("Estado", sql.NVarChar(50), estado);
    }

    if (buscar) {
      query += ` AND (
        u.Nombre LIKE @Buscar 
        OR u.ApellidoPaterno LIKE @Buscar 
        OR CAST(v.VentaID AS VARCHAR) LIKE @Buscar
      )`;
      request.input("Buscar", sql.NVarChar(100), `%${buscar}%`);
    }

    query += ` ORDER BY v.Fecha DESC, v.Hora DESC`;

    const result = await request.query(query);

    res.status(200).json({
      success: true,
      pedidos: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener pedidos:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener pedidos",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener solicitudes de repartidores pendientes
app.get("/solicitudes-repartidores", async (req, res) => {
  console.log("🚚 GET /solicitudes-repartidores recibido");

  try {
    const pool = await sql.connect(dbConfig);

    const result = await pool.request().query(`
      SELECT 
        u.UsuarioID,
        u.Nombre,
        u.ApellidoPaterno,
        u.ApellidoMaterno,
        u.CorreoElectronico AS Correo,
        pr.Telefono,
        pr.NumeroLicencia AS Licencia,
        pr.PlacaVehiculo AS Placa,
        pr.Vehiculo,
        pr.Estado
      FROM Usuarios u
      INNER JOIN PerfilRepartidor pr ON u.UsuarioID = pr.UsuarioID
      WHERE u.Rol = 'REPARTIDOR'
        AND pr.Estado = 'PENDIENTE_POR_CONFIRMAR'
      ORDER BY pr.FechaRegistro DESC
    `);

    console.log(`✅ ${result.recordset.length} solicitudes encontradas`);

    res.status(200).json({
      success: true,
      solicitudes: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener solicitudes:", err);
    console.error("❌ Mensaje:", err.message);
    console.error("❌ Detalles:", err);

    res.status(500).json({
      success: false,
      message: "Error al obtener solicitudes",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener repartidores activos
app.get("/repartidores-activos", async (req, res) => {
  console.log("🚚 GET /repartidores-activos recibido");

  try {
    const pool = await sql.connect(dbConfig);

    const result = await pool.request().query(`
      SELECT 
        u.UsuarioID,
        u.Nombre,
        u.ApellidoPaterno,
        u.ApellidoMaterno,
        pr.Telefono,
        pr.PlacaVehiculo AS Placa,
        pr.Vehiculo,
        pr.Estado
      FROM Usuarios u
      INNER JOIN PerfilRepartidor pr ON u.UsuarioID = pr.UsuarioID
      WHERE u.Rol = 'REPARTIDOR'
        AND pr.Estado = 'ACTIVO'
      ORDER BY u.Nombre
    `);

    res.status(200).json({
      success: true,
      repartidores: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener repartidores activos:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener repartidores",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Aprobar o rechazar repartidor
app.put("/aprobar-repartidor", async (req, res) => {
  console.log("✅ PUT /aprobar-repartidor recibido");

  try {
    const { usuarioID, estado } = req.body;

    if (!usuarioID || !estado) {
      return res.status(400).json({
        success: false,
        message: "UsuarioID y estado son obligatorios",
      });
    }

    if (!["ACTIVO", "RECHAZADO"].includes(estado)) {
      return res.status(400).json({
        success: false,
        message: "Estado inválido. Usa ACTIVO o RECHAZADO",
      });
    }

    const pool = await sql.connect(dbConfig);

    await pool
      .request()
      .input("UsuarioID", sql.Int, usuarioID)
      .input("Estado", sql.NVarChar(50), estado).query(`
        UPDATE PerfilRepartidor
        SET Estado = @Estado
        WHERE UsuarioID = @UsuarioID
      `);

    res.status(200).json({
      success: true,
      message:
        estado === "ACTIVO" ? "Repartidor aprobado" : "Repartidor rechazado",
    });
  } catch (err) {
    console.error("❌ Error al aprobar/rechazar repartidor:", err);
    res.status(500).json({
      success: false,
      message: "Error al procesar solicitud",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener todos los clientes
app.get("/todos-clientes", async (req, res) => {
  console.log("👥 GET /todos-clientes recibido");

  try {
    const { buscar } = req.query;

    const pool = await sql.connect(dbConfig);
    const request = pool.request();

    let query = `
      SELECT 
        u.UsuarioID,
        u.Nombre,
        u.ApellidoPaterno,
        u.ApellidoMaterno,
        u.CorreoElectronico AS Correo,
        u.Activo,
        pc.FechaRegistro,
        pc.Telefono
      FROM Usuarios u
      LEFT JOIN PerfilCliente pc ON u.UsuarioID = pc.UsuarioID
      WHERE u.Rol = 'CLIENTE'
    `;

    if (buscar) {
      query += ` AND (
        u.Nombre LIKE @Buscar 
        OR u.ApellidoPaterno LIKE @Buscar 
        OR u.CorreoElectronico LIKE @Buscar
      )`;
      request.input("Buscar", sql.NVarChar(100), `%${buscar}%`);
    }

    query += ` ORDER BY pc.FechaRegistro DESC`;

    const result = await request.query(query);

    console.log(`✅ ${result.recordset.length} clientes encontrados`);

    res.status(200).json({
      success: true,
      clientes: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener clientes:", err);
    console.error("❌ Mensaje:", err.message);

    res.status(500).json({
      success: false,
      message: "Error al obtener clientes",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Obtener todos los administradores
app.get("/todos-administradores", async (req, res) => {
  console.log("👨‍💼 GET /todos-administradores recibido");

  try {
    const pool = await sql.connect(dbConfig);

    const result = await pool.request().query(`
      SELECT 
        u.UsuarioID,
        u.Nombre,
        u.ApellidoPaterno,
        u.ApellidoMaterno,
        u.CorreoElectronico AS Correo,
        u.Activo,
        pa.FechaRegistro,
        pa.NumeroEmpleado,
        pa.Jerarquia,
        pa.FechaContratacion
      FROM Usuarios u
      INNER JOIN PerfilAdministrador pa ON u.UsuarioID = pa.UsuarioID
      WHERE u.Rol = 'ADMIN'
      ORDER BY pa.Jerarquia ASC, u.Nombre ASC
    `);

    console.log(`✅ ${result.recordset.length} administradores encontrados`);

    res.status(200).json({
      success: true,
      administradores: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener administradores:", err);
    console.error("❌ Mensaje:", err.message);

    res.status(500).json({
      success: false,
      message: "Error al obtener administradores",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Registrar nuevo administrador
app.post("/registro-administrador", async (req, res) => {
  console.log("➕ POST /registro-administrador recibido");

  try {
    const {
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      email,
      password,
      jerarquia,
      numeroEmpleado,
      fechaContratacion,
    } = req.body;

    console.log("📋 Datos recibidos:", {
      nombre,
      apellidoPaterno,
      email,
      jerarquia,
      numeroEmpleado,
    });

    // ========================================
    // VALIDACIONES
    // ========================================

    if (
      !nombre ||
      !apellidoPaterno ||
      !email ||
      !password ||
      !jerarquia ||
      !numeroEmpleado ||
      !fechaContratacion
    ) {
      return res.status(400).json({
        success: false,
        message: "Faltan campos obligatorios",
      });
    }

    // Validar longitud de contraseña
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "La contraseña debe tener al menos 8 caracteres",
      });
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "El correo electrónico no tiene un formato válido",
      });
    }

    // Validar jerarquía (1-6)
    if (jerarquia < 1 || jerarquia > 6) {
      return res.status(400).json({
        success: false,
        message: "El nivel de jerarquía debe estar entre 1 y 6",
      });
    }

    console.log("✅ Validaciones pasadas");

    // ========================================
    // HASHEAR CONTRASEÑA
    // ========================================

    console.log("🔐 Hasheando contraseña...");
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // ========================================
    // LLAMAR AL STORED PROCEDURE
    // ========================================

    const pool = await sql.connect(dbConfig);

    console.log("🗄️ Llamando a usp_CrearUsuarioConPerfil...");

    const request = pool.request();

    // Parámetros de entrada
    request.input("CorreoElectronico", sql.NVarChar(255), email);
    request.input("PasswordHash", sql.NVarChar(255), hashedPassword);
    request.input("Nombre", sql.NVarChar(100), nombre);
    request.input("ApellidoPaterno", sql.NVarChar(100), apellidoPaterno);
    request.input(
      "ApellidoMaterno",
      sql.NVarChar(100),
      apellidoMaterno || null
    );
    request.input("Rol", sql.NVarChar(20), "ADMIN");
    request.input("Jerarquia", sql.Int, jerarquia);
    request.input("FechaContratacion", sql.Date, fechaContratacion);

    // Parámetro de salida
    request.output("NewUsuarioID", sql.Int);

    // Ejecutar el SP
    await request.execute("usp_CrearUsuarioConPerfil");

    const newUsuarioID = request.parameters.NewUsuarioID.value;

    console.log(`✅ Administrador creado con ID: ${newUsuarioID}`);

    // ========================================
    // ACTUALIZAR NÚMERO DE EMPLEADO
    // ========================================

    console.log("📝 Actualizando número de empleado...");

    await pool
      .request()
      .input("UsuarioID", sql.Int, newUsuarioID)
      .input("NumeroEmpleado", sql.NVarChar(50), numeroEmpleado).query(`
        UPDATE PerfilAdministrador
        SET NumeroEmpleado = @NumeroEmpleado
        WHERE UsuarioID = @UsuarioID
      `);

    console.log("✅ Número de empleado actualizado");

    res.status(201).json({
      success: true,
      message: "Administrador registrado exitosamente",
      usuarioID: newUsuarioID,
    });
  } catch (err) {
    console.error("❌ Error al registrar administrador:", err);

    // Manejar errores específicos del SP
    if (err.message.includes("ya existe")) {
      return res.status(409).json({
        success: false,
        message: "El correo electrónico ya está registrado",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al registrar administrador",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Endpoint para logout (registrar cierre de sesión)
app.post("/logout", async (req, res) => {
  console.log("🚪 POST /logout recibido");

  try {
    const { sessionID, usuarioID } = req.body;

    if (!sessionID || !usuarioID) {
      return res.status(400).json({
        success: false,
        message: "SessionID y UsuarioID son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    // Registrar logout en RegistroAccesos
    await pool
      .request()
      .input("UsuarioID", sql.Int, usuarioID)
      .input("TipoEvento", sql.NVarChar(50), "LOGOUT")
      .input("SessionID", sql.NVarChar(255), sessionID)
      .output("NewAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Logout registrado");

    res.status(200).json({
      success: true,
      message: "Sesión cerrada exitosamente",
    });
  } catch (err) {
    console.error("❌ Error al registrar logout:", err);
    res.status(500).json({
      success: false,
      message: "Error al cerrar sesión",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Verificar sesión válida
app.post("/verificar-sesion", async (req, res) => {
  console.log("🔍 POST /verificar-sesion recibido");

  try {
    const { sessionID, usuarioID } = req.body;

    // Validaciones básicas
    if (!sessionID || !usuarioID) {
      return res.status(400).json({
        valida: false,
        message: "SessionID y UsuarioID son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    // Buscar el último registro de LOGIN con ese SessionID
    const result = await pool
      .request()
      .input("sessionID", sql.NVarChar, sessionID)
      .input("usuarioID", sql.Int, usuarioID).query(`
        SELECT TOP 1
          ra.AccesoID,
          ra.UsuarioID,
          ra.TipoEvento,
          ra.FechaEvento,
          ra.HoraEvento,
          u.Activo,
          u.Rol
        FROM RegistroAccesos ra
        INNER JOIN Usuarios u ON ra.UsuarioID = u.UsuarioID
        WHERE ra.SessionID = @sessionID 
          AND ra.UsuarioID = @usuarioID
          AND ra.TipoEvento = 'LOGIN'
        ORDER BY ra.FechaEvento DESC, ra.HoraEvento DESC
      `);

    // Sesión no encontrada
    if (result.recordset.length === 0) {
      console.log("❌ Sesión no encontrada");
      return res.status(401).json({
        valida: false,
        message: "Sesión inválida",
      });
    }

    const sesion = result.recordset[0];

    // Verificar que el usuario esté activo
    if (!sesion.Activo) {
      console.log("❌ Usuario inactivo");
      return res.status(403).json({
        valida: false,
        message: "Usuario inactivo",
      });
    }

    // Verificar que sea ADMIN
    if (sesion.Rol !== "ADMIN") {
      console.log("❌ Usuario no es administrador");
      return res.status(403).json({
        valida: false,
        message: "Acceso denegado",
      });
    }

    // Verificar que no haya un LOGOUT posterior
    const resultLogout = await pool
      .request()
      .input("sessionID", sql.NVarChar, sessionID)
      .input("usuarioID", sql.Int, usuarioID)
      .input("fechaLogin", sql.Date, sesion.FechaEvento)
      .input("horaLogin", sql.Time, sesion.HoraEvento).query(`
        SELECT TOP 1 AccesoID
        FROM RegistroAccesos
        WHERE SessionID = @sessionID 
          AND UsuarioID = @usuarioID
          AND TipoEvento = 'LOGOUT'
          AND (
            FechaEvento > @fechaLogin 
            OR (FechaEvento = @fechaLogin AND HoraEvento > @horaLogin)
          )
      `);

    if (resultLogout.recordset.length > 0) {
      console.log("❌ Sesión cerrada (LOGOUT encontrado)");
      return res.status(401).json({
        valida: false,
        message: "Sesión cerrada",
      });
    }

    console.log("✅ Sesión válida");

    // Sesión válida
    res.status(200).json({
      valida: true,
      message: "Sesión válida",
    });
  } catch (err) {
    console.error("❌ Error al verificar sesión:", err);
    res.status(500).json({
      valida: false,
      message: "Error en el servidor",
      error: err.message,
    });
  }
});

// Logout de usuario (implementar después)
app.post("/logout", async (req, res) => {
  console.log("🚪 POST /logout recibido");

  try {
    const { sessionID, usuarioID } = req.body;

    if (!sessionID || !usuarioID) {
      return res.status(400).json({
        success: false,
        message: "SessionID y UsuarioID son obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    // Registrar LOGOUT en RegistroAccesos
    await pool
      .request()
      .input("usuarioID", sql.Int, usuarioID)
      .input("tipoEvento", sql.NVarChar, "LOGOUT")
      .input("sessionID", sql.NVarChar, sessionID)
      .output("newAccesoID", sql.Int)
      .execute("usp_RegistrarAcceso");

    console.log("✅ Logout exitoso");

    res.status(200).json({
      success: true,
      message: "Logout exitoso",
    });
  } catch (err) {
    console.error("❌ Error en logout:", err);
    res.status(500).json({
      success: false,
      message: "Error en el servidor",
      error: err.message,
    });
  }
});

// ========================================
// RUTAS GET - OBTENER DATOS
// ========================================

// Obtener productos disponibles desde la vista
app.get("/productos-disponibles", async (req, res) => {
  console.log("📦 GET /productos-disponibles recibido");

  try {
    const pool = await sql.connect(dbConfig);

    console.log("🔍 Consultando vista vw_ProductoDisponibilidad...");

    // Consultar la vista con todos los campos necesarios
    const result = await pool.request().query(`
      SELECT 
        ProductoID,
        Nombre,
        Descripcion,
        ImagePath,
        Precio,
        UnidadMinimaDisponible,
        CantidadIngredientes,
        UnidadMinimaDisponibleExacto
      FROM vw_ProductoDisponibilidad
      WHERE UnidadMinimaDisponible > 0
      ORDER BY Nombre ASC
    `);

    console.log(
      `✅ ${result.recordset.length} productos disponibles encontrados`
    );

    // Enviar respuesta
    res.status(200).json({
      success: true,
      productos: result.recordset,
      total: result.recordset.length,
    });
  } catch (err) {
    console.error("❌ Error al obtener productos disponibles:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener productos",
      error: err.message,
    });
  }
});

// Obtener todos los productos/registros de una tabla específica
app.get("/productos/:tabla", async (req, res) => {
  console.log("📋 GET /productos recibido");

  try {
    const { tabla } = req.params;
    console.log("Tabla solicitada:", tabla);

    // Validar tabla permitida
    if (!tablasPermitidas.includes(tabla)) {
      return res.status(400).json({
        message: "Tabla no permitida",
      });
    }

    const pool = await sql.connect(dbConfig);

    // Seleccionar todos los campos según la tabla
    const result = await pool.request().query(`SELECT * FROM [${tabla}]`);

    console.log(
      `✅ ${result.recordset.length} registros obtenidos de ${tabla}`
    );

    res.json({
      success: true,
      message: "Datos obtenidos correctamente",
      tabla: tabla,
      productos: result.recordset,
      data: result.recordset, // Mantener por compatibilidad
    });
  } catch (err) {
    console.error("❌ Error al obtener datos:", err);
    res.status(500).json({
      message: "Error al obtener datos",
      error: err.message,
    });
  }
});

// ========================================
// RUTAS POST - AGREGAR REGISTROS
// ========================================

// Agregar nuevo registro a una tabla específica
app.post("/agregar-productos/:tabla", async (req, res) => {
  console.log("📝 POST /agregar-productos recibido");

  try {
    const { tabla } = req.params;
    console.log("Tabla:", tabla);
    console.log("Datos recibidos:", req.body);

    // Validar tabla permitida
    if (!tablasPermitidas.includes(tabla)) {
      return res.status(400).json({
        message: "Tabla no permitida",
      });
    }

    // No permitir agregar a MovimientosStock manualmente
    if (tabla === "MovimientosStock") {
      return res.status(403).json({
        message: "No se pueden agregar movimientos de stock manualmente",
      });
    }

    const pool = await sql.connect(dbConfig);
    let result;

    // Lógica específica por tabla
    if (tabla === "ProductosPrueba") {
      const { nombre, precio } = req.body;

      if (!nombre || !precio) {
        return res.status(400).json({
          message: "Nombre y precio son obligatorios",
        });
      }

      result = await pool
        .request()
        .input("nombre", sql.NVarChar, nombre)
        .input("precio", sql.Decimal(10, 2), precio).query(`
          INSERT INTO ProductosPrueba (Nombre, Precio, FechaRegistro, HoraRegistro)
          VALUES (@nombre, @precio, CAST(GETDATE() AS DATE), CAST(GETDATE() AS TIME));
          SELECT SCOPE_IDENTITY() AS Id;
        `);
    } else if (tabla === "ProductosInventario") {
      const {
        SKU,
        Nombre,
        Descripcion,
        Categoria,
        UnidadMedida,
        Cantidad,
        StockMinimo,
        CantidadReorden,
        PrecioCosto,
        PrecioVenta,
        ProveedorID,
        Lote,
        Alergenos,
        FechaVencimiento,
      } = req.body;

      if (!Nombre || !UnidadMedida) {
        return res.status(400).json({
          message: "Nombre y UnidadMedida son obligatorios",
        });
      }

      result = await pool
        .request()
        .input("SKU", sql.NVarChar, SKU || null)
        .input("Nombre", sql.NVarChar, Nombre)
        .input("Descripcion", sql.NVarChar, Descripcion || null)
        .input("Categoria", sql.NVarChar, Categoria || null)
        .input("UnidadMedida", sql.NVarChar, UnidadMedida)
        .input("Cantidad", sql.Decimal(10, 2), Cantidad || 0)
        .input("StockMinimo", sql.Decimal(10, 2), StockMinimo || 0)
        .input("CantidadReorden", sql.Decimal(10, 2), CantidadReorden || 0)
        .input("PrecioCosto", sql.Decimal(10, 2), PrecioCosto || 0)
        .input("PrecioVenta", sql.Decimal(10, 2), PrecioVenta || 0)
        .input("ProveedorID", sql.Int, ProveedorID || null)
        .input("Lote", sql.NVarChar, Lote || null)
        .input("Alergenos", sql.NVarChar, Alergenos || null)
        .input(
          "FechaVencimiento",
          sql.Date,
          FechaVencimiento ? new Date(FechaVencimiento) : null
        ).query(`
          INSERT INTO ProductosInventario (
            SKU, Nombre, Descripcion, Categoria, UnidadMedida, 
            Cantidad, StockMinimo, CantidadReorden, PrecioCosto, PrecioVenta,
            ProveedorID, Lote, Alergenos, FechaVencimiento, Activo, FechaCreacion
          )
          VALUES (
            @SKU, @Nombre, @Descripcion, @Categoria, @UnidadMedida,
            @Cantidad, @StockMinimo, @CantidadReorden, @PrecioCosto, @PrecioVenta,
            @ProveedorID, @Lote, @Alergenos, @FechaVencimiento, 1, GETDATE()
          );
          SELECT SCOPE_IDENTITY() AS ProductoID;
        `);
    }

    const nuevoId = result.recordset[0][camposId[tabla]];
    console.log(`✅ Registro agregado con ID: ${nuevoId}`);

    res.status(201).json({
      message: "Registro agregado exitosamente",
      id: nuevoId,
    });
  } catch (err) {
    console.error("❌ Error al agregar registro:", err);
    res.status(500).json({
      message: "Error al agregar registro",
      error: err.message,
    });
  }
});

// ========================================
// RUTAS PUT - EDITAR REGISTROS
// ========================================

// Editar registro en una tabla específica
app.put("/editar-producto/:tabla/:id", async (req, res) => {
  console.log("✏️ PUT /editar-producto recibido");

  try {
    const { tabla, id } = req.params;
    console.log("Tabla:", tabla);
    console.log("ID:", id);
    console.log("Datos recibidos:", req.body);

    // Validar tabla permitida
    if (!tablasPermitidas.includes(tabla)) {
      return res.status(400).json({
        message: "Tabla no permitida",
      });
    }

    // No permitir editar MovimientosStock
    if (tabla === "MovimientosStock") {
      return res.status(403).json({
        message:
          "No se pueden editar movimientos de stock (registros históricos)",
      });
    }

    // Validación de ID
    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido",
      });
    }

    const pool = await sql.connect(dbConfig);
    const campoId = camposId[tabla];

    // Verificar si el registro existe
    const verificar = await pool
      .request()
      .input("id", sql.Int, id)
      .query(`SELECT ${campoId} FROM [${tabla}] WHERE ${campoId} = @id`);

    if (verificar.recordset.length === 0) {
      return res.status(404).json({
        message: "Registro no encontrado",
      });
    }

    // Actualizar según la tabla
    if (tabla === "ProductosPrueba") {
      const { nombre, precio } = req.body;

      if (!nombre || !precio) {
        return res.status(400).json({
          message: "Nombre y precio son obligatorios",
        });
      }

      await pool
        .request()
        .input("id", sql.Int, id)
        .input("nombre", sql.NVarChar, nombre)
        .input("precio", sql.Decimal(10, 2), precio).query(`
          UPDATE ProductosPrueba 
          SET Nombre = @nombre, Precio = @precio
          WHERE Id = @id
        `);
    } else if (tabla === "ProductosInventario") {
      const {
        SKU,
        Nombre,
        Descripcion,
        Categoria,
        UnidadMedida,
        Cantidad,
        StockMinimo,
        CantidadReorden,
        PrecioCosto,
        PrecioVenta,
        Lote,
        Alergenos,
        FechaVencimiento,
      } = req.body;

      await pool
        .request()
        .input("id", sql.Int, id)
        .input("SKU", sql.NVarChar, SKU)
        .input("Nombre", sql.NVarChar, Nombre)
        .input("Descripcion", sql.NVarChar, Descripcion)
        .input("Categoria", sql.NVarChar, Categoria)
        .input("UnidadMedida", sql.NVarChar, UnidadMedida)
        .input("Cantidad", sql.Decimal(10, 2), Cantidad)
        .input("StockMinimo", sql.Decimal(10, 2), StockMinimo)
        .input("CantidadReorden", sql.Decimal(10, 2), CantidadReorden)
        .input("PrecioCosto", sql.Decimal(10, 2), PrecioCosto)
        .input("PrecioVenta", sql.Decimal(10, 2), PrecioVenta)
        .input("Lote", sql.NVarChar, Lote)
        .input("Alergenos", sql.NVarChar, Alergenos)
        .input(
          "FechaVencimiento",
          sql.Date,
          FechaVencimiento ? new Date(FechaVencimiento) : null
        ).query(`
          UPDATE ProductosInventario 
          SET 
            SKU = @SKU,
            Nombre = @Nombre,
            Descripcion = @Descripcion,
            Categoria = @Categoria,
            UnidadMedida = @UnidadMedida,
            Cantidad = @Cantidad,
            StockMinimo = @StockMinimo,
            CantidadReorden = @CantidadReorden,
            PrecioCosto = @PrecioCosto,
            PrecioVenta = @PrecioVenta,
            Lote = @Lote,
            Alergenos = @Alergenos,
            FechaVencimiento = @FechaVencimiento,
            FechaModificacion = GETDATE()
          WHERE ProductoID = @id
        `);
    }

    console.log(`✅ Registro actualizado con ID: ${id}`);

    res.status(200).json({
      message: "Registro actualizado exitosamente",
      id: id,
    });
  } catch (err) {
    console.error("❌ Error al editar registro:", err);
    res.status(500).json({
      message: "Error al editar registro",
      error: err.message,
    });
  }
});

// ========================================
// RUTAS DELETE - ELIMINAR REGISTROS
// ========================================

// Eliminar registro de una tabla específica
app.delete("/eliminar-producto/:tabla/:id", async (req, res) => {
  console.log("🗑️ DELETE /eliminar-producto recibido");

  try {
    const { tabla, id } = req.params;
    console.log("Tabla:", tabla);
    console.log("ID a eliminar:", id);

    // Validar tabla permitida
    if (!tablasPermitidas.includes(tabla)) {
      return res.status(400).json({
        message: "Tabla no permitida",
      });
    }

    // No permitir eliminar MovimientosStock
    if (tabla === "MovimientosStock") {
      return res.status(403).json({
        message:
          "No se pueden eliminar movimientos de stock (registros históricos)",
      });
    }

    // Validación
    if (!id || isNaN(id)) {
      return res.status(400).json({
        message: "ID inválido",
      });
    }

    const pool = await sql.connect(dbConfig);
    const campoId = camposId[tabla];

    // Verificar si el registro existe
    const verificar = await pool
      .request()
      .input("id", sql.Int, id)
      .query(`SELECT ${campoId} FROM [${tabla}] WHERE ${campoId} = @id`);

    if (verificar.recordset.length === 0) {
      return res.status(404).json({
        message: "Registro no encontrado",
      });
    }

    // Eliminar el registro
    await pool
      .request()
      .input("id", sql.Int, id)
      .query(`DELETE FROM [${tabla}] WHERE ${campoId} = @id`);

    console.log(`✅ Registro eliminado de ${tabla}`);

    res.status(200).json({
      message: "Registro eliminado exitosamente",
      registro: verificar.recordset[0],
    });
  } catch (err) {
    console.error("❌ Error al eliminar registro:", err);
    res.status(500).json({
      message: "Error al eliminar registro",
      error: err.message,
    });
  }
});

// ========================================
// ENDPOINTS DE INVENTARIO
// ========================================

// Obtener inventario con filtros
app.get("/inventario", async (req, res) => {
  console.log("📦 GET /inventario recibido");

  try {
    const { buscar, activo } = req.query;

    const pool = await sql.connect(dbConfig);
    const request = pool.request();

    let query = `
      SELECT 
        ProductoID AS IngredienteID,
        Nombre,
        Cantidad AS CantidadDisponible,
        UnidadMedida,
        Activo
      FROM ProductosInventario
      WHERE 1=1
    `;

    if (activo !== undefined && activo !== "") {
      query += ` AND Activo = @Activo`;
      request.input("Activo", sql.Bit, parseInt(activo));
    }

    if (buscar) {
      query += ` AND Nombre LIKE @Buscar`;
      request.input("Buscar", sql.NVarChar(200), `%${buscar}%`);
    }

    query += ` ORDER BY Nombre ASC`;

    const result = await request.query(query);

    console.log(`✅ ${result.recordset.length} ingredientes encontrados`);

    res.status(200).json({
      success: true,
      inventario: result.recordset,
    });
  } catch (err) {
    console.error("❌ Error al obtener inventario:", err);
    res.status(500).json({
      success: false,
      message: "Error al obtener inventario",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Agregar ingrediente
app.post("/agregar-ingrediente", async (req, res) => {
  console.log("➕ POST /agregar-ingrediente recibido");

  try {
    const { nombre, cantidadDisponible, unidadMedida } = req.body;

    if (!nombre || cantidadDisponible === undefined || !unidadMedida) {
      return res.status(400).json({
        success: false,
        message: "Faltan campos obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    await pool
      .request()
      .input("Nombre", sql.NVarChar(200), nombre)
      .input("CantidadDisponible", sql.Decimal(10, 2), cantidadDisponible)
      .input("UnidadMedida", sql.NVarChar(50), unidadMedida).query(`
        INSERT INTO ProductosInventario (Nombre, Cantidad, UnidadMedida, Activo)
        VALUES (@Nombre, @CantidadDisponible, @UnidadMedida, 1)
      `);

    res.status(201).json({
      success: true,
      message: "Ingrediente agregado exitosamente",
    });
  } catch (err) {
    console.error("❌ Error al agregar ingrediente:", err);
    res.status(500).json({
      success: false,
      message: "Error al agregar ingrediente",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Editar ingrediente
app.put("/editar-ingrediente/:id", async (req, res) => {
  console.log("✏️ PUT /editar-ingrediente/:id recibido");

  try {
    const { id } = req.params;
    const { nombre, cantidadDisponible, unidadMedida } = req.body;

    if (!nombre || cantidadDisponible === undefined || !unidadMedida) {
      return res.status(400).json({
        success: false,
        message: "Faltan campos obligatorios",
      });
    }

    const pool = await sql.connect(dbConfig);

    await pool
      .request()
      .input("ID", sql.Int, id)
      .input("Nombre", sql.NVarChar(200), nombre)
      .input("CantidadDisponible", sql.Decimal(10, 2), cantidadDisponible)
      .input("UnidadMedida", sql.NVarChar(50), unidadMedida).query(`
        UPDATE ProductosInventario
        SET Nombre = @Nombre,
            Cantidad = @CantidadDisponible,
            UnidadMedida = @UnidadMedida
        WHERE ProductoID = @ID
      `);

    res.status(200).json({
      success: true,
      message: "Ingrediente actualizado exitosamente",
    });
  } catch (err) {
    console.error("❌ Error al editar ingrediente:", err);
    res.status(500).json({
      success: false,
      message: "Error al editar ingrediente",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Toggle activo/inactivo ingrediente
app.put("/toggle-ingrediente/:id", async (req, res) => {
  console.log("🔄 PUT /toggle-ingrediente/:id recibido");

  try {
    const { id } = req.params;
    const { activo } = req.body;

    const pool = await sql.connect(dbConfig);

    await pool
      .request()
      .input("ID", sql.Int, id)
      .input("Activo", sql.Bit, activo).query(`
        UPDATE ProductosInventario
        SET Activo = @Activo
        WHERE ProductoID = @ID
      `);

    res.status(200).json({
      success: true,
      message: `Ingrediente ${
        activo ? "activado" : "desactivado"
      } exitosamente`,
    });
  } catch (err) {
    console.error("❌ Error al cambiar estado:", err);
    res.status(500).json({
      success: false,
      message: "Error al cambiar estado del ingrediente",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// ========================================
// INICIAR SERVIDOR
// ========================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(
    `📁 Archivos estáticos servidos desde: ${path.join(__dirname, "../")}`
  );
  console.log("");
  console.log("📋 Rutas disponibles:");
  console.log("  GET    /");
  console.log("  GET    /test");
  console.log("  GET    /conexion");
  console.log("  GET    /test-db");
  console.log("  POST   /login");
  console.log("  POST   /verificar-sesion");
  console.log("  POST   /logout");
  console.log("  GET    /productos/:tabla");
  console.log("  POST   /agregar-productos/:tabla");
  console.log("  PUT    /editar-producto/:tabla/:id");
  console.log("  DELETE /eliminar-producto/:tabla/:id");
  console.log("");
  console.log("✅ Tablas permitidas:", tablasPermitidas.join(", "));
});
