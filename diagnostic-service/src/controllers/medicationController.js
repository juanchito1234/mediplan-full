const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const { logEvent } = require("../services/auditService");

const createMedication = async (req, res) => {
    try {
        const { name, genericName, presentation, category } = req.body;

        if (!name) {
            return res.status(400).json({ message: "El nombre del medicamento es obligatorio." });
        }

        const medication = await prisma.medication.create({
            data: { name, genericName, presentation, category },
        });

        await logEvent({
            userId: req.user.userId,
            email: req.user.email,
            action: "CREATE_MEDICATION",
            outcome: "SUCCESS",
            reason: `Medicamento ${name} creado`,
            ip: req.ip,
            userAgent: req.headers["user-agent"],
        });

        res.status(201).json(medication);
    } catch (error) {
        console.error("Error creando medicamento:", error);
        if (error.code === 'P2002') { // Error de unique constraint (nombre duplicado)
            return res.status(409).json({ message: "Ya existe un medicamento con ese nombre." });
        }
        res.status(500).json({ message: "Error interno del servidor", error: error.message });
    }
};

const getMedicationCatalog = async (req, res) => {
    try {
        const medications = await prisma.medication.findMany({
            orderBy: { name: 'asc' }
        });
        res.status(200).json(medications);
    } catch (error) {
        console.error("Error obteniendo catálogo:", error);
        res.status(500).json({ message: "Error interno del servidor", error: error.message });
    }
};

module.exports = {
    createMedication,
    getMedicationCatalog,
}