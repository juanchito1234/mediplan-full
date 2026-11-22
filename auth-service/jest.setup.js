// cargar dotenv para pruebas
const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.resolve(process.cwd(), '.env.test') });

// conectar db de prueba 

const prisma = require('./src/db/prisma');

// limpia la base de datos antes de cada prueba
beforeEach(async () => {
  await prisma.auditLog.deleteMany({});
  await prisma.users.deleteMany({});
});

// cierra la conexión a la base de datos después de todas las pruebas
afterAll(async () => {
  await prisma.$disconnect();
});