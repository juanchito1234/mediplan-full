const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();
const { logEvent } = require("../services/auditService");
const fs = require("fs");
const axios = require("axios");
const PDFDocument = require("pdfkit");
const path = require("path");

const PATIENT_SERVICE_URL = process.env.PATIENT_SERVICE_URL;
const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

function formatColombiaDate(dateInput) {
  const options = {
    timeZone: "America/Bogota",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  return new Intl.DateTimeFormat("es-CO", options).format(new Date(dateInput));
}

function getDefaultDuration(type) {
  switch (type) {
    case "TABLET": return "7 días"; 
    case "SYRUP": return "5 días";
    case "INJECTION": return "Dosis única";
    case "OINTMENT": return "14 días";
    default: return "Según indicación médica";
  }
}

const getMedicationCatalogInfo = async (medicationId) => {
    return prisma.medication.findUnique({
        where: { id: medicationId },
        select: { 
            name: true, 
            genericName: true, 
            presentation: true, 
            category: true 
        }
    });
};

/**
 * @swagger
 * /api/v1/diagnostics/prescriptions:
 *   post:
 *     summary: Crear una prescripción médica
 *     tags:
 *       - Prescriptions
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
 *               - items
 *             properties:
 *               medicalRecordId:
 *                 type: string
 *               notes:
 *                 type: string
 *               items:
 *                 type: array
 *                 description: Lista de medicamentos prescritos
 *                 items:
 *                   type: object
 *                   required:
 *                     - medicationId
 *                     - dose
 *                     - frequency
 *                     - type
 *                   properties:
 *                     medicationId:
 *                       type: string
 *                       example: "MED1234"
 *                     dose:
 *                       type: string
 *                       example: "500mg"
 *                     frequency:
 *                       type: string
 *                       example: "Cada 8 horas"
 *                     type:
 *                       type: string
 *                       enum: [TABLET, SYRUP, OINTMENT, INJECTION]
 *                       example: "TABLET"
 *                     duration:
 *                       type: string
 *                       description: Duración del tratamiento (opcional, si no se envía se asigna una por defecto)
 *                       example: "7 días"
 *     responses:
 *       201:
 *         description: Prescripción creada exitosamente
 *       400:
 *         description: Faltan datos obligatorios
 *       403:
 *         description: El médico no tiene permisos para prescribir sobre este diagnóstico
 *       404:
 *         description: Historia clínica no encontrada
 *       409:
 *         description: El paciente es alérgico a alguno de los medicamentos
 *       500:
 *         description: Error interno del servidor
 */
const createPrescription = async (req, res) => {
    const { medicalRecordId, items, notes } = req.body; 
    const requestUserId = req.user.userId;

    if (!medicalRecordId || !items || items.length === 0) {
        return res.status(400).json({ message: "Faltan campos obligatorios o medicamentos." });
    }

    try {
        const record = await prisma.medicalRecord.findUnique({ where: { id: medicalRecordId } });
        if (!record) return res.status(404).json({ message: "Historia médica no encontrada." });
        if (record.doctorId !== requestUserId && req.user.role === "MEDICO") {
            return res.status(403).json({ message: "No tienes permiso para recetar sobre este diagnóstico." });
        }

        let patientAllergies = "";
        try {
            const historyResponse = await axios.get(
                `${PATIENT_SERVICE_URL}/history/${record.patientId}`,
                { headers: { Authorization: req.headers.authorization, "x-api-key": INTERNAL_API_KEY } }
            );
            patientAllergies = historyResponse.data?.allergies?.toLowerCase() || "";
        } catch (err) {
            console.warn("⚠️ No se pudo verificar alergias:", err.message);
        }

        const itemsWithCatalogData = await Promise.all(items.map(async (item) => {
            if (!item.medicationId || !item.dose || !item.frequency || !item.type) {
                throw new Error("Faltan datos obligatorios en un ítem de medicamento.");
            }
            const catalogInfo = await getMedicationCatalogInfo(item.medicationId);

            if (!catalogInfo) {
                throw new Error(`Medication ID ${item.medicationId} no encontrado en el catálogo.`);
            }
            
            const medicationName = catalogInfo.name;

            const allergy = patientAllergies.toLowerCase();
            const medName = medicationName.toLowerCase();
            const generic = catalogInfo.genericName?.toLowerCase() || "";

            if (allergy.includes(medName) || allergy.includes(generic)) {
                throw new Error(`ALERTA: El paciente es alérgico a ${medicationName}`);
            }

            return {
                ...item,
                ...catalogInfo,
                duration: item.duration || getDefaultDuration(item.type),
            };
        }));
        
        const prescription = await prisma.$transaction(async (tx) => {
            
            const newPrescription = await tx.prescription.create({
                data: {
                    medicalRecordId,
                    patientId: record.patientId,
                    doctorId: record.doctorId,
                    notes,
                    status: "ACTIVE"
                }
            });

            const itemCreationData = itemsWithCatalogData.map(item => ({
                prescriptionId: newPrescription.id, 
                
                name: item.name,
                genericName: item.genericName,
                presentation: item.presentation,
                category: item.category,
                
                dose: item.dose,
                frequency: item.frequency,
                type: item.type,
                duration: item.duration
            }));

            await tx.prescriptionItem.createMany({
                data: itemCreationData
            });

            return newPrescription;
        });

        const fullPrescription = await prisma.prescription.findUnique({
            where: { id: prescription.id },
            include: { 
                items: {
                    orderBy: { createdAt: 'asc' }
                },
                medicalRecord: true
            } 
        });

        const [patientResponse, doctorResponse] = await Promise.all([
            axios.get(`${PATIENT_SERVICE_URL}/${record.patientId}`, {
                headers: { "x-api-key": INTERNAL_API_KEY }
            }),
            axios.get(`${USER_SERVICE_URL}/id/MEDICO/${record.doctorId}`, {
                headers: { "x-api-key": INTERNAL_API_KEY, Authorization: req.headers.authorization }
            })
        ]);

        const patient = patientResponse.data;
        const doctor = doctorResponse.data;

        const PDFDocument = require("pdfkit");
        const stream = require("stream");
        const pdfStream = new stream.PassThrough();
        const doc = new PDFDocument({ margin: 50 });

        let pdfBuffer = [];

        doc.on("data", chunk => pdfBuffer.push(chunk));
        doc.on("end", () => {
            pdfBuffer = Buffer.concat(pdfBuffer);
        });

        doc.fontSize(20).text("Receta Médica", { align: "center" });
        doc.moveDown();

        doc.fontSize(12).font("Helvetica-Bold").text(`Dr. ${doctor.name} ${doctor.lastName || ''}`);
        doc.fontSize(10).font("Helvetica").text(`Especialidad ID: ${doctor.specialtyId}`);
        doc.text(`Fecha: ${formatColombiaDate(prescription.createdAt)}`);
        doc.moveDown();

        doc.fontSize(12).font("Helvetica-Bold").text("Información del Paciente:");
        doc.fontSize(10).font("Helvetica").text(`Nombre: ${patient.name} (Doc: ${patient.documentNumber})`);
        doc.text(`Diagnóstico: ${prescription.medicalRecord.diagnosis}`);
        doc.moveDown();

        doc.fontSize(12).font("Helvetica-Bold").text("Medicamentos Prescritos:");
        fullPrescription.items.forEach((item, index) => {
            doc.fontSize(11).font("Helvetica-Bold").text(`${index + 1}. ${item.name} (${item.presentation})`);
            doc.fontSize(10).font("Helvetica")
                .text(`  Dosis: ${item.dose}`)
                .text(`  Frecuencia: ${item.frequency}`)
                .text(`  Duración: ${item.duration}`);
            doc.moveDown(0.5);
        });

        if (fullPrescription.notes) {
            doc.moveDown();
            doc.fontSize(11).font("Helvetica-Bold").text("Observaciones:");
            doc.fontSize(10).font("Helvetica").text(fullPrescription.notes);
        }

        doc.moveDown(4);
        doc.fontSize(10).text("_________________________", { align: "center" });
        doc.text("Firma del Médico", { align: "center" });

        doc.end();

        await new Promise(resolve => doc.on("finish", resolve));

        await sendAppointmentNotification({
            toEmail: patient.email,    
            name: patient.name,
            reason: "Prescripción médica",
            date: formatColombiaDate(new Date()),
            userId: record.patientId,
            appointmentId: prescription.id,
            eventType: "CREATED",
            attachments: [
                {
                    buffer: pdfBuffer,
                    originalname: `prescripcion-${prescription.id}.pdf`,
                    mimetype: "application/pdf"
                }
            ]
        });
        
        await logEvent({
            userId: requestUserId,
            email: req.user.email,
            role: req.user.role,
            action: "CREATE_PRESCRIPTION",
            outcome: "SUCCESS",
            reason: `Prescripción creada ${prescription.id}`,
            ip: req.ip,
            userAgent: req.headers["user-agent"],
        });

        res.status(201).json({
            message: "Prescripción creada exitosamente.",
            prescription: fullPrescription
        });

    } catch (error) {
        console.error("Error creando prescripción:", error);
        
        if (error.message.includes("ALERTA")) {
            return res.status(409).json({ message: error.message });
        }
        res.status(500).json({ message: "Error interno del servidor", error: error.message });
    }
};

/**
 * @swagger
 * /api/v1/diagnostics/prescriptions/patient/{patientId}:
 *   get:
 *     summary: Obtener el historial de prescripciones de un paciente
 *     tags:
 *       - Prescriptions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: patientId
 *         in: path
 *         required: true
 *         description: ID del paciente
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de prescripciones del paciente
 *       500:
 *         description: Error interno del servidor
 */
const getPrescriptionsByPatient = async (req, res) => {
    try {
        const { patientId } = req.params;

        const prescriptions = await prisma.prescription.findMany({
            where: { patientId },
            include: {
                medicalRecord: {
                    select: { diagnosis: true, diagnosticDate: true }
                },
                items: {
                    orderBy: { createdAt: 'asc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json(prescriptions);
    } catch (error) {
        console.error("Error obteniendo historial:", error);
        res.status(500).json({ message: "Error interno del servidor", error: error.message });
    }
};

/**
 * @swagger
 * /api/v1/diagnostics/prescriptions/doctor/{doctorId}:
 *   get:
 *     summary: Obtener las prescripciones realizadas por un doctor
 *     tags:
 *       - Prescriptions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: doctorId
 *         in: path
 *         required: true
 *         description: ID del doctor
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de prescripciones del doctor
 *       400:
 *         description: Falta el ID del doctor
 *       500:
 *         description: Error interno del servidor
 */
const getPrescriptionsByDoctor = async (req, res) => {
    try {
        const { doctorId } = req.params;

        if (!doctorId) {
            return res.status(400).json({ message: "Debe especificar el ID del doctor." });
        }

        // Buscar prescripciones asociadas al doctor
        const prescriptions = await prisma.prescription.findMany({
            where: { doctorId },
            include: {
                medicalRecord: {
                    select: { diagnosis: true, diagnosticDate: true }
                },
                items: {
                    orderBy: { createdAt: 'asc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json(prescriptions);

    } catch (error) {
        console.error("Error obteniendo prescripciones del doctor:", error);
        res.status(500).json({ 
            message: "Error interno del servidor", 
            error: error.message 
        });
    }
};

/**
 * @swagger
 * /api/v1/diagnostics/prescriptions/generate-pdf/{id}:
 *   get:
 *     summary: Generar y descargar el PDF de una prescripción
 *     tags:
 *       - Prescriptions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID de la prescripción
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Archivo PDF generado exitosamente
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Prescripción no encontrada
 *       500:
 *         description: Error generando el PDF
 */
const generatePrescriptionPDF = async (req, res) => {
    try {
        const { id } = req.params;

        // Incluimos los ítems para el PDF
        const prescription = await prisma.prescription.findUnique({
            where: { id },
            include: { 
                medicalRecord: true,
                items: { 
                    orderBy: { createdAt: 'asc' }
                } 
            }
        });

        if (!prescription) {
            return res.status(404).json({ msg: "Prescripción no encontrada" });
        }
        
        if (!prescription.items || prescription.items.length === 0) {
            console.warn(`Prescripción ${id} no tiene ítems.`);
        }

        const [patientResponse, doctorResponse] = await Promise.all([
            axios.get(`${PATIENT_SERVICE_URL}/${prescription.patientId}`, {
                headers: { "x-api-key": INTERNAL_API_KEY }
            }),
            axios.get(`${USER_SERVICE_URL}/id/MEDICO/${prescription.doctorId}`, {
                headers: { "x-api-key": INTERNAL_API_KEY, Authorization: req.headers.authorization }
            })
        ]);

        const patient = patientResponse.data;
        const doctor = doctorResponse.data;

        const doc = new PDFDocument({ margin: 50 });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=prescripcion-${id}.pdf`);

        doc.pipe(res);

        doc.fontSize(20).text("Receta Médica", { align: "center" });
        doc.moveDown();
        
        doc.fontSize(12).font("Helvetica-Bold").text(`Dr. ${doctor.name} ${doctor.lastName || ''}`);
        doc.fontSize(10).font("Helvetica").text(`Especialidad ID: ${doctor.specialtyId}`);
        doc.text(`Fecha: ${formatColombiaDate(prescription.createdAt)}`);
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
        doc.moveDown();

        doc.fontSize(12).font("Helvetica-Bold").text("Información del Paciente:");
        doc.fontSize(10).font("Helvetica").text(`Nombre: ${patient.name || 'Paciente'} (Doc: ${patient.documentNumber})`);
        doc.text(`Diagnóstico: ${prescription.medicalRecord.diagnosis}`);
        doc.moveDown();

        doc.fontSize(12).font("Helvetica-Bold").text("Medicamentos Prescritos:");
        doc.moveDown(0.5);

        prescription.items.forEach((item, index) => {
            doc.fontSize(11).font("Helvetica-Bold").text(`${index + 1}. ${item.name} (${item.presentation || item.type})`); 
            doc.fontSize(10).font("Helvetica")
                .text(`   Dosis: ${item.dose}`)
                .text(`   Frecuencia: ${item.frequency}`)
                .text(`   Duración: ${item.duration}`);
            doc.moveDown(0.5);
        });

        if (prescription.notes) {
            doc.moveDown();
            doc.fontSize(11).font("Helvetica-Bold").text("Observaciones:");
            doc.fontSize(10).font("Helvetica").text(prescription.notes);
        }

        doc.moveDown(4);
        doc.fontSize(10).text("_________________________", { align: "center" });
        doc.text("Firma del Médico", { align: "center" });

        doc.end();

        await logEvent({
            userId: req.user?.userId || "SYSTEM",
            email: req.user?.email || "system",
            action: "DOWNLOAD_PRESCRIPTION_PDF",
            outcome: "SUCCESS",
            reason: `PDF generado para prescripción ${id}`,
        });

    } catch (error) {
        console.error("Error generando PDF:", error);
        if (!res.headersSent) {
            res.status(500).json({ msg: "Error generando PDF", error: error.message });
        }
    }
};


module.exports = {
    createPrescription,
    getPrescriptionsByPatient,
    getPrescriptionsByDoctor,
    generatePrescriptionPDF,
};