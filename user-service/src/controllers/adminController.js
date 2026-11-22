const fs = require("fs");
const csv = require("csv-parser");
const { PrismaClient, Role } = require("../generated/prisma");
const prisma = new PrismaClient();
const path = require("path");
const multer = require("multer");
const axios = require("axios");
const { logEvent } = require("../services/auditService");

// ================== Funciones auxiliares ==================
const calculateAge = (date) => {
  const today = new Date();
  const birthDate = new Date(date);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
};

const formatFullname = (name) => {
  if (!name) return null;
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const roleMap = {
  ADMINISTRADOR: Role.ADMIN,
  ADMIN: Role.ADMIN,
  MEDICO: Role.MEDICO,
  MEDICA: Role.MEDICO,
  ENFERMERA: Role.ENFERMERO,
  ENFERMERO: Role.ENFERMERO,
  PACIENTE: Role.PACIENTE,
  USER: Role.USER
};

const regex = {
  fullname: /^([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:-[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)(\s[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:-[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)*$/,
  license_number: /^[0-9A-Za-z\-]{4,20}$/,
  phone: /^\+?[0-9\s-]{7,20}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

const sanitizeInput = (value) => {
  if (!value || typeof value !== "string") return value;
  return value
    .replace(/<.*?>/g, "")
    .replace(/[^\w\s@.\-ÁÉÍÓÚÑáéíóú]/g, "");
};

const validateAge = (dob) => {
  const age = calculateAge(dob);
  if (age < 0 || age > 100) throw new Error(`Edad inválida (${age}). Debe estar entre 0 y 100 años.`);
  return age;
};

const validateFileFormat = (file) => {
  const allowedExt = [".csv", ".xlsx"];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExt.includes(ext)) throw new Error(`Formato no permitido (${ext}). Solo CSV o XLSX`);
};

async function checkExistingFile(req, res) {
  const existingFile = await prisma.fileUploadLog.findUnique({
    where: { filename: req.file.originalname },
  });

  if (existingFile) {
    fs.unlink(req.file.path, () => {});
    res.status(400).json({
      message: `El archivo ${req.file.originalname} ya fue cargado anteriormente.`,
    });
    return true;
  }
  return false;
}

// ================== Multer ==================
const upload = multer({
  limits: { fileSize: 60 * 1024 * 1024 },
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
  }),
});

// ================== CSV parsing ==================
function parseCsv(filePath) {
  return new Promise((resolve, reject) => {
    const users = [];
    fs.createReadStream(filePath, { encoding: "utf8" })
      .pipe(csv({ separator: ",", mapHeaders: ({ header }) => header.replace(/^\uFEFF/, "").trim() }))
      .on("data", row => users.push(row))
      .on("end", () => resolve(users))
      .on("error", err => reject(err));
  });
}

// ================== Validaciones ==================
function sanitizeUserFields(user) {
  user.fullname = formatFullname(sanitizeInput(user.fullname)?.trim());
  user.email = sanitizeInput(user.email)?.trim().toLowerCase();
  user.license_number = sanitizeInput(user.license_number)?.trim();
  user.phone = sanitizeInput(user.phone)?.trim();
}

function validateRequiredFields(user) {
  const requiredFields = ["email", "fullname", "date_of_birth"];
  for (const field of requiredFields) {
    if (!user[field]) {
      throw new Error(`Campo obligatorio faltante: ${field}`);
    }
  }
}

function validateUserFormats(user) {
  if (!regex.fullname.test(user.fullname)) throw new Error("Formato inválido en campo: fullname");
  if (user.license_number && !regex.license_number.test(user.license_number))
    throw new Error("Formato inválido en campo: license_number");
  if (user.phone && !regex.phone.test(user.phone))
    throw new Error("Formato inválido en campo: phone");
  if (!regex.email.test(user.email)) throw new Error("Formato inválido en campo: email");
}

async function preprocessUsers(usersToInsert) {
  const errorRecords = [];
  const validUsers = [];

  for (let i = 0; i < usersToInsert.length; i++) {
    const user = usersToInsert[i];
    try {
      sanitizeUserFields(user);
      validateRequiredFields(user);
      validateUserFormats(user);

      const dob = new Date(user.date_of_birth);
      user.age = validateAge(dob);
      user.date_of_birth = dob;
      user.role = roleMap[user.role?.toUpperCase()] || Role.USER;

      validUsers.push(user);
    } catch (err) {
        const match = err.message.match(/campo:? ?([a-z_]+)/i);
        const field = match ? match[1] : "desconocido";
        errorRecords.push({
          row: i + 1,
          email: user.email,
          field,
          error: err.message
        });
      }

  }

  return { validUsers, errorRecords };
}

// ================== Departamentos y especialidades ==================
async function ensureDepartmentsAndSpecialties(validUsers) {
  const uniqueDepartments = [...new Set(validUsers.map(u => u.department?.toUpperCase()).filter(Boolean))];

  const existingDepartments = await prisma.department.findMany({
    where: { name: { in: uniqueDepartments } },
    select: { name: true },
  });
  const existingDeptNames = new Set(existingDepartments.map(d => d.name));
  const newDepartments = uniqueDepartments.filter(d => !existingDeptNames.has(d)).map(name => ({ name }));

  if (newDepartments.length > 0) await prisma.department.createMany({ data: newDepartments });

  const deptMap = Object.fromEntries((await prisma.department.findMany()).map(d => [d.name, d.id]));

  const uniqueSpecs = [...new Set(validUsers.filter(u => u.specialty && u.department)
    .map(u => `${u.specialty.toUpperCase()}|${u.department.toUpperCase()}`))];

  const specData = uniqueSpecs.map(pair => {
    const [name, dept] = pair.split("|");
    return { name, departmentId: deptMap[dept] };
  });

  const existingSpecs = await prisma.specialty.findMany({
    where: { OR: specData.map(s => ({ name: s.name, departmentId: s.departmentId })) },
    select: { name: true, departmentId: true },
  });

  const existingSpecSet = new Set(existingSpecs.map(s => `${s.name}|${s.departmentId}`));
  const newSpecs = specData.filter(s => !existingSpecSet.has(`${s.name}|${s.departmentId}`));

  if (newSpecs.length > 0) await prisma.specialty.createMany({ data: newSpecs });

  const allSpecs = await prisma.specialty.findMany();
  const deptNameMap = Object.fromEntries((await prisma.department.findMany()).map(d => [d.id, d.name]));

  const specMap = Object.fromEntries(
   allSpecs.map(s => [`${s.name.toUpperCase()}|${deptNameMap[s.departmentId].toUpperCase()}`, s.id])
  );

  return { deptMap, specMap };
}

// ================== Crear usuario en Auth ==================
async function createUserInAuth(user, req, sendEmail = true) {
  try {
    const payload = {
      email: user.email,
      fullname: user.fullname,
      role: user.role,
      date_of_birth: user.date_of_birth,
      current_password: user.current_password,
      phone: user.phone || null,
      license_number: user.license_number || null,
      sendEmail
    };

    const res = await axios.post("http://auth:3001/sign-up", payload, {
      headers: {
        Authorization: req.headers.authorization,
      },
    });

    return {
      id: res.data.id,
      verificationCode: res.data.verificationCode
    };
  } catch (err) {
      const status = err.response?.status;
      let customMsg = err.response?.data?.msg || err.response?.data?.message || err.message;

      if (status === 404) customMsg = "No se encontró el recurso en el servicio de autenticación";
      if (status === 401) customMsg = "No autorizado para crear usuarios (token inválido o expirado)";
      if (status === 500) customMsg = "Error interno en el servicio de autenticación";

      throw new Error(`Error creando usuario en Auth: ${customMsg}`);
    }
}

// ================== Borrar usuario en Auth ==================
async function deleteUserInAuth(email, req) {
  try {
    await axios.delete(`http://auth:3001/users/${email}`, {
        headers: { Authorization: req.headers.authorization }
    });
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ================== Insertar usuarios en User ==================
async function insertUsers(validUsers, deptMap, specMap, req) {
  const { default: pLimit } = await import("p-limit");
  const limit = pLimit(20);
  const errors = [];
  const createdUsers = [];

  const tasks = validUsers.map((user, index) =>
    limit(async () => {
      try {
        const authResponse = await createUserInAuth(user, req, false);
        user.authId = authResponse.id;
        user.verificationCode = authResponse.verificationCode;

        await prisma.users.create({
          data: {
            id: user.authId,
            email: user.email,
            fullname: user.fullname,
            role: user.role,
            date_of_birth: user.date_of_birth,
            age: user.age,
            license_number: user.license_number || null,
            phone: user.phone || null,
            specialty:
              user.specialty && user.department
                ? {
                    connect: {
                      name_departmentId: {
                        name: user.specialty.toUpperCase().trim(),
                        departmentId: deptMap[user.department.toUpperCase().trim()],
                      },
                    },
                  }
                : undefined,
            department: user.department
              ? { connect: { id: deptMap[user.department.toUpperCase()] } }
              : undefined,
          },
        });

        createdUsers.push(user);
      } catch (err) {
        // Detectar el campo que causó el error
        const match = err.message.match(/campo:? ?([a-z_]+)/i);
        const field = match ? match[1] : "desconocido";

        errors.push({
          row: index + 1,
          email: user.email || null,
          field,
          error: err.message,
        });

        console.error(
          `❌ Error en fila ${index + 1} (${user.email || "sin email"}) - campo: ${field} → ${err.message}`
        );
      }
    })
  );

  await Promise.all(tasks);

  // Enviar correos después de crear los usuarios (sin tocar)
  setTimeout(async () => {
    const emailLimit = pLimit(3);

    const emailTasks = createdUsers.map((u) =>
      emailLimit(async () => {
        try {
          const data = {
            email: u.email,
            fullname: u.fullname,
            verificationCode: u.verificationCode,
          };
          const response = await axios.post(
            "http://auth:3001/send-welcome-email",
            data,
            { timeout: 10000 }
          );
          console.log(`✅ [${u.email}] Correo enviado:`, response.data);
        } catch (err) {
          if (err.response) {
            console.error(
              `🔍 [${u.email}] Error al enviar correo:`,
              err.response.status,
              err.response.data
            );
          }
        } finally {
          console.log(`📨 [${u.email}] Finalizó intento de envío.`);
        }
      })
    );

    await Promise.all(emailTasks);
  }, 2000);

  // Retornar resultado
  return { errors, count: createdUsers.length };
}

// ================== Procesar eliminación ==================
async function processUserDeletions(usersToDelete, req) {
  const successCount = { total: 0 };
  const errorRecords = [];

  for (let i = 0; i < usersToDelete.length; i++) {
    const user = usersToDelete[i];
    const row = i + 1;

    try {
      if (!user.email) throw new Error("El campo email es obligatorio");

      // Eliminar en Auth
      await deleteUserInAuth(user.email, req);

      // Eliminar en User-service
      const deleted = await prisma.users.deleteMany({ where: { email: user.email } });
      if (deleted.count === 0) {
        throw new Error(`No se encontró usuario en user-service con email: ${user.email}`);
      }

      successCount.total++;
    } catch (err) {
      const match = err.message.match(/campo:? ?([a-z_]+)/i);
      const field = match ? match[1] : (user.email ? "email" : "desconocido");

      errorRecords.push({
        row,
        email: user.email || null,
        field,
        error: err.message,
      });

      console.error(
        `❌ Error eliminando fila ${row} (${user.email || "sin email"}) - campo: ${field} → ${err.message}`
      );
    }
  }

  return { successCount: successCount.total, errorRecords };
}

// ================== Finalizar carga ==================
async function finalizeUpload(req, validUsers) {
  fs.unlink(req.file.path, () => {});
  await prisma.fileUploadLog.create({
    data: { filename: req.file.originalname, userId: req.user?.id || null },
  });

  await logEvent({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: "BULK_UPLOAD_USERS",
    outcome: "SUCCESS",
    reason: `Carga masiva de ${validUsers.length} usuarios`,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });
}

// ================== Finalizar eliminación ==================
async function finalizeDelete(req, successRecords, errorRecords) {
  fs.unlink(req.file.path, () => {});
  await prisma.fileUploadLog.deleteMany({
    where: { filename: req.file.originalname },
  });

  await logEvent({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: "BULK_DELETE_USERS",
    outcome: "SUCCESS",
    reason: `Eliminación masiva: ${successRecords.length} exitosos, ${errorRecords.length} fallidos`,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });
}

// ================== MÉTODO PRINCIPAL ==================
const bulkUploadUsers = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Archivo CSV requerido." });

  if (await checkExistingFile(req, res)) return;

  try { validateFileFormat(req.file); } 
  catch (err) { return res.status(400).json({ message: err.message }); }

  try {
    const usersToInsert = await parseCsv(req.file.path);
    usersToInsert.forEach(user => {
    user.fullname = user["fullname"] || user.fullname;
    user.email = user["email"] || user.email;
    user.status = user["status"] || user.status
    user.specialty = user["specialization"]?.trim() || null;
    user.department = user["department"]?.trim() || null;
    user.date_of_birth = user["date_of_birth"] || user.date_of_birth;
    user.role = user["role"] || user.role;
    user.license_number = user["license_number"] || user.license_number;
    user.phone = user["phone"] || user.phone;
  });
    const { validUsers, errorRecords } = await preprocessUsers(usersToInsert);

    if (validUsers.length === 0) return res.status(400).json({ message: "Todos los registros son inválidos", errors: errorRecords });

    const { deptMap, specMap } = await ensureDepartmentsAndSpecialties(validUsers);

    await insertUsers(validUsers, deptMap, specMap, req);

    await finalizeUpload(req, validUsers);

    res.status(200).json({
      message: "Carga masiva completada",
      success: validUsers.length,
      failed: errorRecords.length,
      errors: errorRecords,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error procesando CSV", error: err.message });
  }
};

// ================== MÉTODO PRINCIPAL ==================
const bulkDeleteUsers = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Archivo CSV requerido." });

  try {
    const usersToDelete = await parseCsv(req.file.path);
    const { successCount, errorRecords } = await processUserDeletions(usersToDelete, req);

    await finalizeDelete(req, [], errorRecords);

    const response = {
      message: "Eliminación masiva procesada",
      success: successCount,
      failed: errorRecords.length,
    };

    if (errorRecords.length > 0) {
      response.errors = errorRecords;
    }

    res.status(200).json(response);
  } catch (err) {
    res.status(400).json({ message: "Error en eliminación masiva", error: err.message });
  }
};

module.exports = { bulkUploadUsers, bulkDeleteUsers };
