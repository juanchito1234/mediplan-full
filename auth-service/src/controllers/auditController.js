const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

/**
 * Listar todos los registros de auditoría
 */
const getAllAudits = async (req, res) => {
  try {
    const { action, outcome, email, page, limit } = req.query;

    // Construir filtros dinámicos
    let where = {};
    if (action) where.action = action;
    if (outcome) where.outcome = outcome;
    if (email) where.email = email;

    let audits;
    let total = 0;

    // Si hay parámetros de paginación, aplicar paginado
    if (page || limit) {
      const pageNumber = parseInt(page) || 1;
      const pageSize = parseInt(limit) || 10;
      const skip = (pageNumber - 1) * pageSize;

      total = await prisma.auditLog.count({ where });

      audits = await prisma.auditLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      });

      // Enviar total y totalPages en cabeceras
      res
        .set("X-Total-Count", total)
        .set("X-Total-Pages", Math.ceil(total / pageSize))
        .status(200)
        .json({
          success: true,
          count: audits.length,
          total,
          totalPages: Math.ceil(total / pageSize),
          currentPage: pageNumber,
          data: audits,
        });
    } else {
      // Si no hay paginación, devolver todos
      audits = await prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
      });

      res.status(200).json({
        success: true,
        count: audits.length,
        data: audits,
      });
    }
  } catch (error) {
    console.error("Error al listar auditorías:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener los registros de auditoría",
      error: error.message,
    });
  }
};

module.exports = {
  getAllAudits,
};
