const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const axios = require('axios');

// Expresiones regulares para validación/sanitización
const regex = {
  documentNumber: /^\d{5,15}$/, // solo números, con longitud de 5 a 15
  phone: /^[0-9+\s()-]{7,20}$/, // números, +, (), -, espacios
  address: /^[a-zA-Z0-9À-ÿ\s,.-]{5,100}$/, // letras, números y signos básicos
  gender: /^(Masculino|Femenino|Otro)$/i,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, // formato estándar de email
  state: /^(ACTIVE|INACTIVE)$/i,
};

// Sanitizador genérico: elimina etiquetas HTML
const sanitize = (value) => {
  if (typeof value !== "string") return value;
  return value.replace(/<[^>]*>?/gm, "").trim();
};

const createPatient = async (req, res) => {
  try {
    let {
      userId,
      documentNumber,
      date_of_birth,
      gender,
      phone,
      address,
      state,
    } = req.body;

    if (!userId) return res.status(400).json({ error: "userId es obligatorio" });

    // === 1. Sanitización básica ===
    documentNumber = sanitize(documentNumber);
    phone = sanitize(phone);
    address = sanitize(address);
    gender = sanitize(gender);
    state = sanitize(state);

    // === 2. Validaciones de campos obligatorios ===
    if (!documentNumber || !date_of_birth) {
      return res.status(400).json({
        error: "Los campos identificación y fecha de nacimiento son obligatorios.",
      });
    }

    if (!regex.documentNumber.test(documentNumber))
      return res.status(400).json({ error: "La identificación tiene un formato inválido." });

    if (phone && !regex.phone.test(phone))
      return res.status(400).json({ error: "El teléfono tiene un formato inválido." });

    if (address && !regex.address.test(address))
      return res.status(400).json({ error: "La dirección contiene caracteres no permitidos." });

    if (gender && !regex.gender.test(gender))
      return res.status(400).json({ error: "El género debe ser Masculino, Femenino u Otro." });

    if (state && !regex.state.test(state))
      return res.status(400).json({ error: "El estado debe ser ACTIVE o INACTIVE." });

    // === 4. Validar identificación única ===
    const existingDoc = await prisma.patient.findUnique({ where: { documentNumber } });
    if (existingDoc) {
      return res.status(400).json({ error: "Ya existe un paciente con esa identificación." });
    }

    // === 5. Validar duplicado por userId ===
    if (userId) {
      const existingUser = await prisma.patient.findUnique({ where: { userId } });
      if (existingUser) {
        return res.status(400).json({ error: "El paciente ya está registrado con ese userId." });
      }
    }

    // === 6. Validar edad (entre 0 y 100 años) ===
    const dob = new Date(date_of_birth);
    const age = new Date().getFullYear() - dob.getFullYear();
    if (age < 0 || age > 100) {
      return res.status(400).json({ error: "La edad debe estar entre 0 y 100 años." });
    }

    // === 7. Crear paciente ===
    const patient = await prisma.patient.create({
      data: {
        userId,
        documentNumber,
        date_of_birth: dob,
        age,
        gender: gender ? gender.toUpperCase() : null,
        phone,
        address,
        state: state ? state.toUpperCase() : "ACTIVE",
      },
    });

    await prisma.patientHistory.create({
      data: { patientId: patient.id },
    });

    res.status(201).json({
      message: "Paciente creado correctamente con su historial médico.",
      patient,
    });
  } catch (error) {
    console.error("❌ Error creando paciente:", error);
    res.status(500).json({ error: "Error al crear paciente" });
  }
};

const getAllPatients = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;
    const take = parseInt(limit);

    const where = search
      ? {
          OR: [
            { documentNumber: { contains: search, mode: "insensitive" } },
            { phone: { contains: search } },
            { address: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const total = await prisma.patient.count({ where });

    const patients = await prisma.patient.findMany({
      where,
      include: { patientHistory: true },
      skip,
      take,
      orderBy: { id: "asc" },
    });

    res.status(200).json(patients);
  } catch (error) {
    console.error("❌ Error listando pacientes:", error);
    res.status(500).json({ error: "Error al listar pacientes" });
  }
};

// Obtener paciente por ID
const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: { patientHistory: true },
    });

    if (!patient) return res.status(404).json({ error: "Paciente no encontrado" });

    res.json(patient);
  } catch (error) {
    console.error("❌ Error obteniendo paciente:", error);
    res.status(500).json({ error: "Error al obtener paciente" });
  }
};

const getPatientByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const patient = await prisma.patient.findUnique({
      where: { userId },
      include: { patientHistory: true },
    });

    if (!patient) {
      return res.status(404).json({ error: "Paciente no encontrado para ese userId" });
    }

    res.status(200).json(patient);
  } catch (error) {
    console.error("❌ Error obteniendo paciente por userId:", error);
    res.status(500).json({ error: "Error al obtener paciente por userId" });
  }
};

const updatePatient = async (req, res) => {
  try {
    const { id } = req.params;
    const data = {};

    for (const key of ["phone", "email", "address", "state", "gender"]) {
      if (req.body[key]) data[key] = sanitize(req.body[key]);
    }

    const updated = await prisma.patient.update({
      where: { id },
      data,
    });

    res.json({ message: "Paciente actualizado correctamente", updated });
  } catch (error) {
    console.error("❌ Error actualizando paciente:", error);
    res.status(500).json({ error: "Error al actualizar paciente" });
  }
};

const updatePatientState = async (req, res) => {
  try {
    const { id } = req.params;
    let { state } = req.body;

    if (!state || !["ACTIVE", "INACTIVE"].includes(state.toUpperCase())) {
      return res.status(400).json({ error: "El estado debe ser ACTIVE o INACTIVE" });
    }

    state = state.toUpperCase();

    const updated = await prisma.patient.update({
      where: { id },
      data: { state },
    });

    res.json({ message: `Estado del paciente actualizado a ${state}`, updated });
  } catch (error) {
    console.error("❌ Error actualizando estado del paciente:", error);
    res.status(500).json({ error: "Error al actualizar estado del paciente" });
  }
};

const advancedSearchPatients = async (req, res) => {
  try {
    const { diagnostic, dateFrom, dateTo, age, gender } = req.query;

    // 1️⃣ Validaciones iniciales
    const filters = {};
    if (age && !isNaN(Number(age))) filters.age = Number(age);
    if (gender && typeof gender === "string") filters.gender = gender.trim().toUpperCase();

    // 2️⃣ Buscar pacientes locales
    const localPatients = await prisma.patient.findMany({
      where: filters,
      include: { patientHistory: true },
    });

    // 3️⃣ Buscar diagnósticos externos
    let diagnosticPatientsIds = [];

    if (diagnostic || dateFrom || dateTo) {
      try {
        const response = await axios.get("http://diagnostics:3004/search-params", {
          params: { diagnostic, dateFrom, dateTo },
          headers: {
            Authorization: req.headers.authorization,
          },
        });

        if (Array.isArray(response.data)) {
          diagnosticPatientsIds = response.data
            .filter((d) => d.patientId)
            .map((d) => d.patientId);
        }
      } catch (axiosError) {
        if (axiosError.response?.status === 401 || axiosError.response?.status === 403) {
          // 🚫 Sin permisos o token inválido
          return res.status(axiosError.response.status).json({
            error: "No autorizado para consultar diagnósticos.",
            details: "Tu token no tiene permisos o no es válido para acceder al microservicio de diagnósticos.",
          });
        }

        console.error("⚠️ Error consultando microservicio de diagnósticos:", axiosError.message);
        // Si es otro tipo de error (por ejemplo, el microservicio está caído)
        return res.status(502).json({
          error: "Error consultando microservicio de diagnósticos.",
          details: axiosError.message,
        });
      }
    }

    // 4️⃣ Filtrar resultados
    let filteredPatients = [];

    if (diagnostic || dateFrom || dateTo) {
      if (diagnosticPatientsIds.length === 0) {
        // Si se pidió filtro diagnóstico, pero no hay resultados, devolvemos vacío
        return res.status(404).json({
          message: "No se encontraron pacientes con los parámetros especificados.",
          total: 0,
          patients: [],
        });
      }

      // Si sí hay resultados de diagnósticos, filtramos los locales
      filteredPatients = localPatients.filter((p) =>
        diagnosticPatientsIds.includes(p.id)
      );
    } else {
      // Si no se filtró por diagnóstico ni fechas, devolvemos los locales normales
      filteredPatients = localPatients;
    }

    // 5️⃣ Respuesta final
    res.status(200).json({
      total: filteredPatients.length,
      patients: filteredPatients,
    });
  } catch (error) {
    console.error("❌ Error en búsqueda avanzada:", error);
    res.status(500).json({
      error: "Error en búsqueda avanzada",
      details: error.message,
    });
  }
};

module.exports = {
  createPatient,
  getAllPatients,
  getPatientById,
  getPatientByUserId,
  updatePatient,
  updatePatientState,
  advancedSearchPatients
};
