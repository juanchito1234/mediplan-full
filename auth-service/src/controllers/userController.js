const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

/**
 * Listar todos los usuarios (puedes agregar paginación o filtros después si quieres)
 */
const listUsers = async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: {
        id: true,
        email: true,
        fullname: true,
        role: true,
        status: true,
        date_of_birth: true,
        verificationCode: true,
        age: true,
        phone: true,
        license_number: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return res.status(200).json(users);
  } catch (error) {
    console.error("Error al listar usuarios:", error);
    return res.status(500).json({ msg: "Error interno del servidor." });
  }
};

/**
 * Eliminar un usuario por email
 */
const deleteUser = async (req, res) => {
  const { email } = req.params;

  try {
    // Verificamos si existe
    const user = await prisma.users.findUnique({ where: { email } });

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado." });
    }

    await prisma.users.delete({ where: { email } });

    return res.status(200).json({ msg: "Usuario eliminado correctamente." });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    return res.status(500).json({ msg: "Error interno del servidor." + error });
  }
};

// Actualizar estado del usuario
const updateUserStatus = async (req, res) => {
  const { email, status } = req.body;

  if (!["ACTIVE", "INACTIVE"].includes(status)) {
    return res.status(400).json({ msg: "Estado inválido (use ACTIVE o INACTIVE)" });
  }

  try {
    const user = await prisma.users.findUnique({ where: { email } });

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado en Auth." });
    }

    const updatedUser = await prisma.users.update({
      where: { email },
      data: { status },
    });

    res.status(200).json({ msg: "Estado actualizado en Auth", user: updatedUser });
  } catch (error) {
    console.error("Error actualizando estado en Auth:", error);
    res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id, newEmail, fullname, date_of_birth, role } = req.body;

    if (!id) {
      return res.status(400).json({ msg: "Debe enviarse el id del usuario." });
    }

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado en Auth-service." });
    }

    if (newEmail && newEmail !== user.email) {
      const emailExists = await prisma.users.findUnique({ where: { email: newEmail } });
      if (emailExists) {
        return res.status(400).json({ msg: "El nuevo correo ya está registrado en otro usuario." });
      }
    }

    const updatedUser = await prisma.users.update({
      where: { id },
      data: {
        email: newEmail || user.email,
        fullname: fullname || user.fullname,
        date_of_birth: date_of_birth ? new Date(date_of_birth) : user.date_of_birth,
        role: role || user.role,
      },
    });

    return res.status(200).json({
      msg: "Usuario actualizado correctamente en Auth-service",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error actualizando usuario en Auth-service:", error);
    return res.status(500).json({ msg: "Error interno del servidor", error: error.message });
  }
};

module.exports = {
  listUsers,
  deleteUser,
  updateUserStatus,
  updateUser
};
