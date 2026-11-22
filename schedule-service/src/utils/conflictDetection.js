const { PrismaClient } = require("../generated/prisma");
const prisma = new PrismaClient();

// Detectar conflictos de horario
async function detectConflict(field, userId, startTime, endTime, excludeId = null) {
  const start = new Date(startTime);
  const end = new Date(endTime);

  const conflicts = await prisma.schedule.findMany({
    where: {
      [field]: userId,
      id: excludeId ? { not: excludeId } : undefined,
      OR: [
        {
          startTime: { lte: end },
          endTime: { gte: start },
        },
      ],
    },
  });

  return conflicts.length > 0 ? conflicts : null;
}

// Sugerir nuevo horario (30 minutos más tarde)
async function suggestNewSlot(startTime, endTime) {
  const start = new Date(startTime);
  const end = new Date(endTime);

  const suggestedStart = new Date(start.getTime() + 30 * 60 * 1000);
  const suggestedEnd = new Date(end.getTime() + 30 * 60 * 1000);

  return {
    suggestedStart,
    suggestedEnd,
    msg: "Se sugiere reprogramar 30 minutos más tarde",
  };
}

module.exports = { detectConflict, suggestNewSlot };
