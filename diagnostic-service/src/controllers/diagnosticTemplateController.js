const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const { logEvent } = require("../services/auditService");

// Crear plantilla
const createTemplate = async (req, res) => {
  try {
    const { name, title, description, symptoms, treatment } = req.body;
    if (!name || !title || !description) {
      return res.status(400).json({
        message: "Faltan campos obligatorios",
        required: ["name", "title", "description"]
      });
    }

    const template = await prisma.diagnosticTemplate.create({
      data: { name, title, description, symptoms: symptoms || null, treatment: treatment || null }
    });

    // Auditoría (opcional)
    await logEvent({
      userId: req.user?.userId || null,
      email: req.user?.email || "system",
      role: req.user?.role || "UNKNOWN",
      action: "CREATE_DIAGNOSTIC_TEMPLATE",
      outcome: "SUCCESS",
      reason: `Template ${template.id} creado`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(201).json(template);
  } catch (err) {
    console.error("Error createTemplate:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Listar plantillas (con búsqueda opcional)
const listTemplates = async (req, res) => {
  try {
    const { q } = req.query;
    const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }] } : {};
    const templates = await prisma.diagnosticTemplate.findMany({ where, orderBy: { createdAt: "desc" } });
    return res.status(200).json(templates);
  } catch (err) {
    console.error("Error listTemplates:", err);
    return res.status(500).json({ message: err.message });
  }
};

const getTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await prisma.diagnosticTemplate.findUnique({ where: { id } });
    if (!template) return res.status(404).json({ message: "Plantilla no encontrada" });
    return res.status(200).json(template);
  } catch (err) {
    console.error("Error getTemplateById:", err);
    return res.status(500).json({ message: err.message });
  }
};

const updateTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, title, description, symptoms, treatment } = req.body;
    const existing = await prisma.diagnosticTemplate.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: "Plantilla no encontrada" });

    const updated = await prisma.diagnosticTemplate.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        title: title ?? existing.title,
        description: description ?? existing.description,
        symptoms: symptoms ?? existing.symptoms,
        treatment: treatment ?? existing.treatment,
      },
    });

    await logEvent({
      userId: req.user?.userId || null,
      email: req.user?.email || "system",
      role: req.user?.role || "UNKNOWN",
      action: "UPDATE_DIAGNOSTIC_TEMPLATE",
      outcome: "SUCCESS",
      reason: `Template ${id} actualizado`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(200).json(updated);
  } catch (err) {
    console.error("Error updateTemplate:", err);
    return res.status(500).json({ message: err.message });
  }
};

const deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.diagnosticTemplate.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: "Plantilla no encontrada" });

    await prisma.diagnosticTemplate.delete({ where: { id } });

    await logEvent({
      userId: req.user?.userId || null,
      email: req.user?.email || "system",
      role: req.user?.role || "UNKNOWN",
      action: "DELETE_DIAGNOSTIC_TEMPLATE",
      outcome: "SUCCESS",
      reason: `Template ${id} eliminado`,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.status(204).send();
  } catch (err) {
    console.error("Error deleteTemplate:", err);
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createTemplate,
  listTemplates,
  getTemplateById,
  updateTemplate,
  deleteTemplate,
};
