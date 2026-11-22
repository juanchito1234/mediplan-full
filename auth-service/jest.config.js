module.exports = {
  testEnvironment: 'node',
  clearMocks: true, // Limpia los mocks antes de cada prueba
  setupFilesAfterEnv: ['./jest.setup.js'], // Archivo de configuración adicional
  testTimeout: 10000, // Aumenta el timeout por si la BD es lenta
};