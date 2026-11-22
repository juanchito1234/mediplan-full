const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

// Catálogos permitidos
const LAB_EXAMS = ["Hemograma", "Química sanguínea", "Orina"];
const RADIOLOGY_EXAMS = ["Rayos X", "TAC", "Resonancia", "Ecografía"];

/**
 * @swagger
 * /api/v1/diagnostics/medical-orders/laboratory:
 *   post:
 *     summary: Crear una orden de laboratorio
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - medicalRecordId
 *               - exams
 *             properties:
 *               medicalRecordId:
 *                 type: string
 *               exams:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [Hemograma, Química sanguínea, Orina]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Orden creada exitosamente
 *       400:
 *         description: Datos inválidos
 *       404:
 *         description: Diagnóstico no encontrado
 *       403:
 *         description: No autorizado
 */
const createLaboratoryOrder = async (req, res) => {
  try {
    const { medicalRecordId, exams, notes } = req.body;
    const doctorId = req.user.userId;

    if (!medicalRecordId || !exams || !Array.isArray(exams) || exams.length === 0) {
      return res.status(400).json({
        msg: "Faltan datos obligatorios",
        required: ["medicalRecordId", "exams[]"]
      });
    }

    // Validar que todos los exámenes sean válidos
    const invalidExams = exams.filter(e => !LAB_EXAMS.includes(e));
    if (invalidExams.length > 0) {
      return res.status(400).json({
        msg: "Exámenes inválidos para laboratorio",
        invalidExams,
        allowed: LAB_EXAMS
      });
    }

    // Verificar diagnóstico
    const record = await prisma.medicalRecord.findUnique({
      where: { id: medicalRecordId }
    });

    if (!record) {
      return res.status(404).json({ msg: "Diagnóstico no encontrado" });
    }

    // Verificar que el diagnóstico pertenece al mismo doctor
    if (record.doctorId !== doctorId) {
      return res.status(403).json({ msg: "No autorizado para crear una orden sobre este diagnóstico" });
    }

    // Crear orden
    const order = await prisma.medicalOrder.create({
      data: {
        type: "LABORATORY",
        exams,
        notes: notes || null,
        patientId: record.patientId,
        doctorId,
        appointmentId: record.appointmentId,
        medicalRecordId
      }
    });

    return res.status(201).json({
      msg: "Orden de laboratorio creada",
      order
    });

  } catch (error) {
    console.error("Error creando orden:", error);
    return res.status(500).json({ msg: error.message });
  }
};

/**
 * @swagger
 * /api/v1/diagnostics/medical-orders/radiology:
 *   post:
 *     summary: Crear una orden de radiología
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - medicalRecordId
 *               - exams
 *             properties:
 *               medicalRecordId:
 *                 type: string
 *               exams:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [Rayos X, TAC, Resonancia, Ecografía]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Orden creada exitosamente
 */
const createRadiologyOrder = async (req, res) => {
  try {
    const { medicalRecordId, exams, notes } = req.body;
    const doctorId = req.user.userId;

    if (!medicalRecordId || !exams || !Array.isArray(exams) || exams.length === 0) {
      return res.status(400).json({
        msg: "Faltan datos obligatorios",
        required: ["medicalRecordId", "exams[]"]
      });
    }

    // Validar exámenes válidos
    const invalidExams = exams.filter(e => !RADIOLOGY_EXAMS.includes(e));
    if (invalidExams.length > 0) {
      return res.status(400).json({
        msg: "Exámenes inválidos para radiología",
        invalidExams,
        allowed: RADIOLOGY_EXAMS
      });
    }

    const record = await prisma.medicalRecord.findUnique({
      where: { id: medicalRecordId }
    });

    if (!record) {
      return res.status(404).json({ msg: "Diagnóstico no encontrado" });
    }

    if (record.doctorId !== doctorId) {
      return res.status(403).json({ msg: "No autorizado para crear orden sobre este diagnóstico" });
    }

    const order = await prisma.medicalOrder.create({
      data: {
        type: "RADIOLOGY",
        exams,
        notes: notes || null,
        patientId: record.patientId,
        doctorId,
        appointmentId: record.appointmentId,
        medicalRecordId
      }
    });

    return res.status(201).json({
      msg: "Orden de radiología creada",
      order
    });

  } catch (error) {
    return res.status(500).json({ msg: error.message });
  }
};

// Listar todas las órdenes médicas
const getAllOrders = async (req, res) => {
  try {
    const orders = await prisma.medicalOrder.findMany({
      orderBy: { createdAt: "desc" }
    });

    return res.status(200).json(orders);

  } catch (error) {
    console.error("Error listando órdenes:", error);
    return res.status(500).json({ msg: error.message });
  }
};


/**
 * @swagger
 * /api/v1/diagnostics/medical-orders/{id}:
 *   get:
 *     summary: Obtener una orden médica por ID
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Orden encontrada
 *       404:
 *         description: No encontrada
 */
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.medicalOrder.findUnique({
      where: { id }
    });

    if (!order) {
      return res.status(404).json({ msg: "Orden no encontrada" });
    }

    return res.status(200).json(order);

  } catch (error) {
    return res.status(500).json({ msg: error.message });
  }
};

/**
 * @swagger
 * /api/v1/diagnostics/medical-orders/patient/{patientId}:
 *   get:
 *     summary: Listar órdenes médicas de un paciente
 *     tags:
 *       - Orders
 *     parameters:
 *       - name: patientId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Órdenes del paciente
 */
const getOrdersByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;

    const orders = await prisma.medicalOrder.findMany({
      where: { patientId }
    });

    return res.status(200).json(orders);

  } catch (error) {
    return res.status(500).json({ msg: error.message });
  }
};

/**
 * @swagger
 * /api/v1/diagnostics/medical-orders/doctor/{doctorId}:
 *   get:
 *     summary: Listar órdenes médicas creadas por un doctor
 *     tags:
 *       - Orders
 *     parameters:
 *       - name: doctorId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Órdenes del doctor
 */
const getOrdersByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const orders = await prisma.medicalOrder.findMany({
      where: { doctorId }
    });

    return res.status(200).json(orders);

  } catch (error) {
    return res.status(500).json({ msg: error.message });
  }
};

module.exports = {
  createLaboratoryOrder,
  createRadiologyOrder,
  getAllOrders,
  getOrderById,
  getOrdersByPatient,
  getOrdersByDoctor
};
