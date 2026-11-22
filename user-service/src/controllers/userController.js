const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const axios = require('axios');
const { logEvent } = require("../services/auditService");

// URL del servicio Auth - configurable por entorno
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth:3001';

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const createUser = async (req, res) => {
  const {
    fullname,
    email,
    current_password,
    specialtyId,
    departmentId,
    date_of_birth,
    phone,
    license_number,
    gender,
    documentNumber,
  } = req.body;

  const { role } = req.params;
  let authUser = null;

  try {
    if (!role) {
      return res.status(400).json({ msg: "Debe especificar el rol en la URL" });
    }

    const allowedRoles = ["MEDICO", "ENFERMERO", "PACIENTE", "ADMIN"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ msg: `Rol inválido. Roles permitidos: ${allowedRoles.join(", ")}` });
    }

    // Validar combinaciones permitidas
    if (role === "MEDICO") {
      if (!departmentId || !specialtyId) {
        return res.status(400).json({ msg: "El médico debe tener departamento y especialidad." });
      }
    }

    if (role === "ENFERMERO") {
      if (!departmentId) {
        return res.status(400).json({ msg: "El enfermero debe tener departamento." });
      }
      if (specialtyId) {
        return res.status(400).json({ msg: "El enfermero no puede tener especialidad." });
      }
    }

    if (role === "PACIENTE") {
      if (departmentId || specialtyId) {
        return res.status(400).json({ msg: "El paciente no debe tener departamento ni especialidad." });
      }
    }

    let specialty = null;
    let department = null;

    if (departmentId) {
      if (!isValidObjectId(departmentId)) {
        return res.status(400).json({ msg: "Formato de ID de departamento inválido." });
      }

      department = await prisma.department.findUnique({
        where: { id: departmentId },
      });

      if (!department) {
        return res.status(404).json({ msg: "Departamento no encontrado." });
      }
    }

    if (specialtyId) {
      if (!isValidObjectId(specialtyId)) {
        return res.status(400).json({ msg: "Formato de ID de especialidad inválido." });
      }

      specialty = await prisma.specialty.findUnique({
        where: { id: specialtyId },
        include: { department: true },
      });

      if (!specialty) {
        return res.status(404).json({ msg: "Especialidad no encontrada." });
      }

      if (department && specialty.departmentId !== department.id) {
        return res.status(400).json({ msg: "La especialidad no pertenece al departamento indicado." });
      }
    }

    // === 1. Crear usuario en Auth Service ===
    try {
      const authResponse = await axios.post(`${AUTH_SERVICE_URL}/sign-up`, {
        email,
        fullname,
        current_password,
        role,
        date_of_birth,
      }, {
        headers: { Authorization: req.headers.authorization },
      });

      authUser = authResponse.data;
    } catch (authError) {
      if (authError.response) {
        return res.status(authError.response.status).json(authError.response.data);
      }
      return res.status(500).json({ msg: "Error en Auth Service", error: authError.message });
    }

    const age = date_of_birth ? new Date().getFullYear() - new Date(date_of_birth).getFullYear() : null;

    // === 2. Crear usuario en Patient Service si es PACIENTE ===
    if (role === "PACIENTE") {
      try {
        await axios.post("http://patients:3003/", {
          userId: authUser.id,
          date_of_birth,
          age,
          gender,
          documentNumber,
          phone,
        }, {
          headers: { Authorization: req.headers.authorization },
        });
      } catch (patientError) {
        // Rollback en Auth
        if (authUser?.id) {
          try {
            await axios.delete(`${AUTH_SERVICE_URL}/users/${authUser.email}`, {
              headers: { Authorization: req.headers.authorization },
            });
            console.log("Rollback: usuario Auth eliminado");
          } catch (rollbackError) {
            console.error("Error haciendo rollback en Auth Service:", rollbackError.message);
          }
        }
        if (patientError.response) {
          return res.status(patientError.response.status).json(patientError.response.data);
        }
        return res.status(500).json({ msg: "Error en Patients Service", error: patientError.message });
      }
    }

    // === 3. Crear usuario en Prisma ===
    const newUser = await prisma.users.create({
      data: {
        id: authUser.id,
        email,
        fullname,
        current_password,
        role,
        specialtyId: specialty ? specialty.id : null,
        departmentId: department ? department.id : null,
        date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
        age,
        phone: phone || null,
        license_number: license_number || null,
        status: "PENDING",
      },
      include: {
        specialty: { include: { department: true } },
        department: true,
      },
    });

    res.status(201).json({ user: newUser });

  } catch (error) {
    console.error("Error inesperado creando usuario:", error.message);

    // Rollback si ya se creó el usuario en Auth
    if (authUser?.id) {
      try {
        await axios.delete(`${AUTH_SERVICE_URL}/users/${authUser.email}`, {
          headers: { Authorization: req.headers.authorization },
        });
        console.log("Rollback: usuario Auth eliminado por error inesperado");
      } catch (rollbackError) {
        console.error("Error haciendo rollback en Auth Service:", rollbackError.message);
      }
    }

    res.status(500).json({ msg: "Error inesperado creando usuario", error: error.message });
  }
};

// Listar todos los usuarios
const getAllUsers = async (req, res) => {
  try {
    const { role, departmentId, specialtyId, status, page, limit } = req.query;

    let where = {};
    if (role) where.role = role;
    if (departmentId) where.departmentId = departmentId;
    if (specialtyId) where.specialtyId = specialtyId;
    if (status) where.status = status;

    let users;
    let total = 0;

    // Si se envían parámetros de paginación, aplicar paginado
    if (page || limit) {
      const pageNumber = parseInt(page) || 1;
      const pageSize = parseInt(limit) || 10;
      const skip = (pageNumber - 1) * pageSize;

      total = await prisma.users.count({ where });

      users = await prisma.users.findMany({
        where,
        include: {
          department: true,
          specialty: true,
        },
        skip,
        take: pageSize,
        orderBy: { id: 'asc' }, // opcional
      });

      // Enviar total y totalPages en cabeceras
      res
        .set('X-Total-Count', total)
        .set('X-Total-Pages', Math.ceil(total / pageSize))
        .status(200)
        .json(users);
    } else {
      // Si no hay paginación, devolver todos
      users = await prisma.users.findMany({
        where,
        include: {
          specialty: { include: { department: true } },
          department: true
        },
        orderBy: { id: 'asc' },
      });

      res.status(200).json(users);
    }

    // Registrar evento exitoso
    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_ALL_USERS",
      outcome: "SUCCESS",
      reason: `Listó usuarios con filtros ${JSON.stringify(req.query)}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("Error fetching users:", error);

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_ALL_USERS",
      outcome: "FAILURE",
      reason: `Error al listar usuarios con filtros ${JSON.stringify(req.query)}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({ msg: "Error interno del servidor" });
  }
};

// Listar usuarios por rol
const getUsersByRole = async (req, res) => {
  try {
    const { role } = req.params;
    const { page, limit } = req.query;

    const where = { role };
    let users;

    if (page && limit) {
      const pageNumber = parseInt(page);
      const pageSize = parseInt(limit);

      const [data, total] = await Promise.all([
        prisma.users.findMany({
          where,
          skip: (pageNumber - 1) * pageSize,
          take: pageSize,
          include: { department: true, specialty: true },
          orderBy: { id: 'asc' },
        }),
        prisma.users.count({ where }),
      ]);

      users = data;

      res
        .set('X-Total-Count', total)
        .set('X-Total-Pages', Math.ceil(total / pageSize))
        .status(200)
        .json(users);
    } else {
      users = await prisma.users.findMany({
        where,
        include: { department: true, specialty: true },
        orderBy: { id: 'asc' },
      });

      if (users.length === 0) {
        return res.status(404).json({ msg: `No se encontraron usuarios con el rol ${role}` });
      }

      res.status(200).json(users);
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USERS_BY_ROLE",
      outcome: "SUCCESS",
      reason: `Listó usuarios con rol ${role}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("Error fetching users by role:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

// Listar usuarios por departamento
const getUsersByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { page, limit } = req.query;

    if (!isValidObjectId(departmentId)) {
      return res.status(400).json({ msg: "Formato de ID de departamento inválido" });
    }

    const department = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!department) {
      return res.status(404).json({ msg: `No existe el departamento con id ${departmentId}` });
    }

    const where = { departmentId };
    let users;

    if (page && limit) {
      const pageNumber = parseInt(page);
      const pageSize = parseInt(limit);

      const [data, total] = await Promise.all([
        prisma.users.findMany({
          where,
          skip: (pageNumber - 1) * pageSize,
          take: pageSize,
          include: { department: true, specialty: true },
          orderBy: { id: 'asc' },
        }),
        prisma.users.count({ where }),
      ]);

      users = data;

      res
        .set('X-Total-Count', total)
        .set('X-Total-Pages', Math.ceil(total / pageSize))
        .status(200)
        .json(users);
    } else {
      users = await prisma.users.findMany({
        where,
        include: { department: true, specialty: true },
        orderBy: { id: 'asc' },
      });

      if (users.length === 0) {
        return res.status(404).json({ msg: `No hay usuarios asociados al departamento ${department.name}` });
      }

      res.status(200).json(users);
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USERS_BY_DEPARTMENT",
      outcome: "SUCCESS",
      reason: `Listó usuarios del departamento ${department.name}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("Error fetching users by department:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

// Listar usuarios por especialidad
const getUsersBySpecialty = async (req, res) => {
  try {
    const { specialtyId } = req.params;
    const { page, limit } = req.query;

    if (!isValidObjectId(specialtyId)) {
      return res.status(400).json({ msg: "Formato de ID de especialidad inválido" });
    }

    const specialty = await prisma.specialty.findUnique({ where: { id: specialtyId } });
    if (!specialty) {
      return res.status(404).json({ msg: `No existe la especialidad con id ${specialtyId}` });
    }

    const where = { specialtyId };
    let users;

    if (page && limit) {
      const pageNumber = parseInt(page);
      const pageSize = parseInt(limit);

      const [data, total] = await Promise.all([
        prisma.users.findMany({
          where,
          skip: (pageNumber - 1) * pageSize,
          take: pageSize,
          include: { department: true, specialty: true },
          orderBy: { id: 'asc' },
        }),
        prisma.users.count({ where }),
      ]);

      users = data;

      res
        .set('X-Total-Count', total)
        .set('X-Total-Pages', Math.ceil(total / pageSize))
        .status(200)
        .json(users);
    } else {
      users = await prisma.users.findMany({
        where,
        include: { department: true, specialty: true },
        orderBy: { id: 'asc' },
      });

      if (users.length === 0) {
        return res.status(404).json({ msg: `No hay usuarios asociados a la especialidad ${specialty.name}` });
      }

      res.status(200).json(users);
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USERS_BY_SPECIALTY",
      outcome: "SUCCESS",
      reason: `Listó usuarios con especialidad ${specialty.name}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("Error fetching users by specialty:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

// Listar usuarios por estado
const getUsersByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const { page, limit } = req.query;
    const normalizedStatus = status.toUpperCase();

    if (!["ACTIVE", "INACTIVE", "PENDING", "LOCKED"].includes(normalizedStatus)) {
      return res.status(400).json({ msg: "Estado inválido (use ACTIVE, INACTIVE, PENDING o LOCKED)" });
    }

    const where = { status: normalizedStatus };
    let users;

    if (page && limit) {
      const pageNumber = parseInt(page);
      const pageSize = parseInt(limit);

      const [data, total] = await Promise.all([
        prisma.users.findMany({
          where,
          skip: (pageNumber - 1) * pageSize,
          take: pageSize,
          include: { department: true, specialty: true },
          orderBy: { id: 'asc' },
        }),
        prisma.users.count({ where }),
      ]);

      users = data;

      res
        .set('X-Total-Count', total)
        .set('X-Total-Pages', Math.ceil(total / pageSize))
        .status(200)
        .json(users);
    } else {
      users = await prisma.users.findMany({
        where,
        include: { department: true, specialty: true },
        orderBy: { id: 'asc' },
      });

      if (users.length === 0) {
        return res.status(404).json({ msg: `No se encontraron usuarios con estado ${normalizedStatus}` });
      }

      res.status(200).json(users);
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USERS_BY_STATUS",
      outcome: "SUCCESS",
      reason: `Listó usuarios con estado ${normalizedStatus}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("Error fetching users by status:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

// Obtener usuario por ID y validar rol
const getUserById = async (req, res) => {
  const { id, role } = req.params;

  try {
    // === VALIDAR ROL EN LA URL ===
    if (!role) {
      return res.status(400).json({ msg: "Debe especificar el rol en la URL" });
    }

    const allowedRoles = ["MEDICO", "ENFERMERO", "PACIENTE", "ADMIN"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        msg: `Rol inválido. Roles permitidos: ${allowedRoles.join(", ")}`,
      });
    }

    // === BUSCAR USUARIO ===
    const user = await prisma.users.findUnique({
      where: { id },
      include: { department: true, specialty: true },
    });

    if (!user) {
      await logEvent({
        userId: req.user.id,
        email: req.user.email,
        role: req.user.role,
        action: "GET_USER",
        outcome: "FAILURE",
        reason: `Usuario ${id} no encontrado`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });

      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    // === VALIDAR COINCIDENCIA DE ROL ===
    if (user.role !== role) {
      await logEvent({
        userId: req.user.id,
        email: req.user.email,
        role: req.user.role,
        action: "GET_USER",
        outcome: "FAILURE",
        reason: `El rol del usuario (${user.role}) no coincide con el rol de la URL (${role})`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });

      return res.status(403).json({
        msg: `El usuario con id ${id} no pertenece al rol ${role}.`,
      });
    }

    // === LOG DE ÉXITO ===
    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USER",
      outcome: "SUCCESS",
      reason: `Consultó al usuario ${id} (${role})`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json(user);
  } catch (error) {
    console.error("Error obteniendo usuario:", error);

    await logEvent({
      userId: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      action: "GET_USER",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({
      msg: "Error obteniendo usuario",
      error: error.message,
    });
  }
};

// Actualizar usuario
const updateUser = async (req, res) => {
  const { id, role } = req.params;
  const {
    fullname,
    email,
    date_of_birth,
    phone,
    departmentId,
    specialtyId,
    license_number,
  } = req.body;

  try {
    if (!role) {
      return res.status(400).json({ msg: "Debe especificar el rol en la URL" });
    }

    const allowedRoles = ["MEDICO", "ENFERMERO", "PACIENTE", "ADMIN"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        msg: `Rol inválido. Roles permitidos: ${allowedRoles.join(", ")}`,
      });
    }

    const existingUser = await prisma.users.findUnique({ where: { id } });
    if (!existingUser) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    if (role === "MEDICO") {
      // Si se envía alguno de los dos, hacemos validaciones
      if (departmentId || specialtyId) {
        // Obtenemos los valores actuales o nuevos
        const currentDepartmentId = departmentId ?? existingUser.departmentId;
        const currentSpecialtyId = specialtyId ?? existingUser.specialtyId;

        // Verificamos que el departamento exista
        if (departmentId) {
          const department = await prisma.department.findUnique({
            where: { id: currentDepartmentId },
          });
          if (!department) {
            return res.status(404).json({ msg: "Departamento no encontrado" });
          }
        }

        if (specialtyId) {
          const specialty = await prisma.specialty.findUnique({
            where: { id: currentSpecialtyId },
            include: { department: true },
          });

          if (!specialty) {
            return res.status(404).json({ msg: "Especialidad no encontrada" });
          }

          if (specialty.departmentId !== currentDepartmentId) {
            return res.status(400).json({
              msg: "La especialidad no pertenece al departamento indicado.",
            });
          }
        }
      }
    }

    if (role === "ENFERMERO") {
      // Enfermero puede o no cambiar departamento, pero no tener especialidad
      if (specialtyId) {
        return res
          .status(400)
          .json({ msg: "El enfermero no puede tener especialidad." });
      }
    }

    if (role === "PACIENTE") {
      // Paciente no puede tener ni departamento ni especialidad
      if (departmentId || specialtyId) {
        return res.status(400).json({
          msg: "El paciente no debe tener departamento ni especialidad.",
        });
      }
    }

    let age = existingUser.age;
    let dob = existingUser.date_of_birth;
    if (date_of_birth) {
      dob = new Date(date_of_birth);
      age = new Date().getFullYear() - dob.getFullYear();
    }

    const updatedUser = await prisma.users.update({
      where: { id },
      data: {
        fullname: fullname ? fullname.trim().toUpperCase() : undefined,
        email: email || undefined,
        phone: phone || undefined,
        date_of_birth: dob || undefined,
        age: age || undefined,
        license_number: license_number || undefined,
        departmentId: departmentId ?? existingUser.departmentId,
        specialtyId: specialtyId ?? existingUser.specialtyId,
        role,
      },
      include: { department: true, specialty: true },
    });

    if (fullname || email || date_of_birth || role) {
      try {
        await axios.put(
          `${AUTH_SERVICE_URL}/users/update`,
          {
            id: updatedUser.id,
            currentEmail: existingUser.email,
            newEmail: email || existingUser.email,
            fullname: fullname || existingUser.fullname,
            date_of_birth: date_of_birth || existingUser.date_of_birth,
            role,
          },
          { headers: { Authorization: req.headers.authorization } }
        );
      } catch (authError) {
        console.error(
          "Error actualizando usuario en Auth-service:",
          authError.message
        );
      }
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "UPDATE_USER",
      outcome: "SUCCESS",
      reason: `Usuario ${id} (${role}) actualizado`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error actualizando usuario:", error);

    await logEvent({
      userId: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      action: "UPDATE_USER",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({
      msg: "Error actualizando usuario",
      error: error.message,
    });
  }
};

// Cambiar estado del usuario (ACTIVO/INACTIVO)
const updateUserState = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["ACTIVE", "INACTIVE"].includes(status)) {
    return res.status(400).json({ msg: "Estado inválido (use ACTIVE o INACTIVE)" });
  }

  try {
    const user = await prisma.users.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    const updatedUser = await prisma.users.update({
      where: { id },
      data: { status },
    });

    // Llamar al microservicio Auth para actualizar el estado también
    try {
      await axios.put(`${AUTH_SERVICE_URL}/users/status`, {
        email: user.email,
        status,
      });
    } catch (authError) {
      console.error("Error actualizando estado en Auth-service:", authError.message);
    }

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "UPDATE_USER_STATE",
      outcome: "SUCCESS",
      reason: `Estado cambiado a ${status} para usuario ${id}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error updating user state:", error);
    await logEvent({
      userId: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      action: "UPDATE_USER_STATE",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
    res.status(500).json({ msg: "Error cambiando estado", error: error.message });
  }
};

// Listado paginado de usuarios
const getUserPage = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    let where = {};
    if (status) where.status = status;

    const [users, total] = await Promise.all([
      prisma.users.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: "desc" },
        include: { department: true, specialty: true },
      }),
      prisma.users.count({ where }),
    ]);

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USER_PAGE",
      outcome: "SUCCESS",
      reason: `Página ${page}, límite ${limit}, filtros ${JSON.stringify(req.query)}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(200).json({
      data: users,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USER_PAGE",
      outcome: "FAILURE",
      reason: `Página ${page}, límite ${limit}, filtros ${JSON.stringify(req.query)}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({ msg: "Error listando usuarios", error: error.message });
  }
};

const getUsersFiltered = async (req, res) => {
  try {
    const { role, specialty, state, page = 1, limit = 20 } = req.query;

    const where = {};

    // === 1. Filtrar por rol ===
    if (role && typeof role === "string") {
      where.role = role.trim().toUpperCase();
    }

    // === 2. Filtrar por especialidad (solo para médicos) ===
    if (specialty && typeof specialty === "string") {
      const specialtyNormalized = specialty.trim().toUpperCase();

      const specialtyObj = await prisma.specialty.findFirst({
        where: { name: specialtyNormalized },
      });

      if (!specialtyObj) {
        return res
          .status(404)
          .json({ msg: `No existe la especialidad ${specialtyNormalized}` });
      }

      // Filtrar todos los usuarios que tengan esa especialidad
      where.specialtyId = specialtyObj.id;
    }

    // === 3. Filtrar por estado ===
    if (state && typeof state === "string") {
      const normalizedState = state.trim().toUpperCase();
      const validStates = ["ACTIVE", "INACTIVE", "PENDING", "LOCKED"];

      if (!validStates.includes(normalizedState)) {
        return res.status(400).json({
          msg: "Estado inválido. Use: ACTIVE, INACTIVE, PENDING o LOCKED",
        });
      }

      where.status = normalizedState;
    }

    // === 4. Paginación ===
    const pageNumber = Number(page) > 0 ? Number(page) : 1;
    const pageSize = Number(limit) > 0 ? Number(limit) : 20;
    const skip = (pageNumber - 1) * pageSize;

    // === 5. Consulta en paralelo ===
    const [users, total] = await Promise.all([
      prisma.users.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          department: true,
          specialty: true,
        },
        orderBy: { id: "asc" },
      }),
      prisma.users.count({ where }),
    ]);

    // === 6. Respuesta con paginación ===
    res
      .set("X-Total-Count", total)
      .set("X-Total-Pages", Math.ceil(total / pageSize))
      .status(200)
      .json(users);

    // === 7. Auditoría ===
    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "GET_USERS_FILTERED",
      outcome: "SUCCESS",
      reason: `Filtros aplicados: ${JSON.stringify(req.query)}`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (error) {
    console.error("❌ Error fetching filtered users:", error);

    await logEvent({
      userId: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      action: "GET_USERS_FILTERED",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res
      .status(500)
      .json({ msg: "Error listando usuarios", error: error.message });
  }
};

// Eliminar usuario
const deleteUser = async (req, res) => {
  const { id, role } = req.params;

  try {
    if (!role) {
      return res.status(400).json({ msg: "Debe especificar el rol en la URL" });
    }

    const allowedRoles = ["MEDICO", "ENFERMERO", "PACIENTE", "ADMIN"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ msg: `Rol inválido. Roles permitidos: ${allowedRoles.join(", ")}` });
    }

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ msg: `No se encontró el usuario con id ${id}` });
    }

    if (user.role !== role) {
      return res.status(400).json({
        msg: `El rol enviado (${role}) no coincide con el rol real del usuario (${user.role}).`,
      });
    }

    try {
      await axios.delete(`${AUTH_SERVICE_URL}/users/${user.email}`, {
        headers: { Authorization: req.headers.authorization },
      });
    } catch (authErr) {
      console.error("Error eliminando en Auth:", authErr.response?.data || authErr.message);
      return res.status(500).json({
        msg: "Error eliminando usuario en Auth",
        error: authErr.response?.data?.msg || authErr.message,
      });
    }

    await prisma.users.delete({ where: { id } });

    await logEvent({
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
      action: "DELETE_USER",
      outcome: "SUCCESS",
      reason: `Usuario ${id} (${role}) eliminado`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.json({ msg: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error("Error eliminando usuario:", error);

    await logEvent({
      userId: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      action: "DELETE_USER",
      outcome: "FAILURE",
      reason: error.message,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.status(500).json({ msg: "Error eliminando usuario", error: error.message });
  }
};

const calculateAge = (date) => {
  const today = new Date();
  const birthDate = new Date(date);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

module.exports = { createUser, getAllUsers, getUserById,
  updateUser, updateUserState, getUserPage, deleteUser, 
  getUsersByRole, getUsersByDepartment, getUsersBySpecialty, 
  getUsersByStatus, getUsersFiltered };