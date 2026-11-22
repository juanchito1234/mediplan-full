// Esta es la importación moderna y correcta de Prisma
const { PrismaClient } = require('../generated/prisma');
// Crea UNA SOLA instancia
const prisma = new PrismaClient(); 

// Exporta la INSTANCIA (no la clase)
module.exports = prisma;