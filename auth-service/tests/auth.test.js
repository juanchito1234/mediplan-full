// Mocks 

// Mock del servicio de correo electrónico
jest.mock('../src/config/emailConfig', () => {
console.log('--- USANDO EL MOCK DE EMAILCONFIG ---'); // <-- AÑADE ESTO
  return {
    generateVerificationCode: jest.fn(() => '123456'),
    sendVerificationEmail: jest.fn().mockResolvedValue({success: true}),    
    sendLoginVerificationEmail: jest.fn().mockResolvedValue({ success: true}),
    sendPasswordResetEmail: jest.fn().mockResolvedValue({ success: true}),
    transporter: {},
  };
});

//Mock del servicio de auditoria 
jest.mock('../src/services/auditService', () => {
  return {
    logEvent: jest.fn().mockResolvedValue(true),
  };
});

// tests de security, session, y RBAC 

const request = require('supertest');
const app = require('../src/app');
const bcrypt = require('bcryptjs');
const prisma = require('../src/db/prisma');

//importacion de mocks

const { sendVerificationEmail, sendLoginVerificationEmail, generateVerificationCode, transporter, sendPasswordResetEmail } = require('../src/config/emailConfig');
const { logEvent } = require('../src/services/auditService');

// inicio de pruebas 

describe('Auth Endpoints (Integration Tests)', () => {

    // Variables para compartir datos entre pruebas
  const password = 'Password123!';
  let hashedPassword;

    beforeAll(async () => {
        hashedPassword = await bcrypt.hash(password, 10);
    });

    // 1. Prueba de registro de usuario (Security testing)
    describe('POST /sign-up', () => {
        it('debería registrar un nuevo usuario (201) con estado PENDING', async () => {
            const res = await request(app)
                .post('/sign-up')
                .send({
                    email: 'test@hospital.com',
                    current_password: password,
                    fullname: 'Dr. Test',
                    date_of_birth: '1990-01-01',
                    role: 'MEDICO'
                });

            expect(res.statusCode).toEqual(201);
            expect(res.body.email).toBe('test@hospital.com');
            expect(res.body.status).toBe('PENDING'); // Verifica estado inicial
            expect(res.body.role).toBe('MEDICO'); // Verifica normalización de rol

            // Verifica que el email se intentó enviar
            expect(generateVerificationCode).toHaveBeenCalledTimes(1);
    });

    it('no debería registrar usuario con email existente (400)', async () => {
        // crear el usuario
        await request(app).post('/sign-up').send({
            email: 'duplicate@hospital.com',
            current_password: password,
            fullname: 'Dr. Duplicate',
            date_of_birth: '1990-01-01'
        });
        // intentar registrar de nuevo con el mismo email
        const res = await request(app).post('/sign-up').send({
            email: 'duplicate@hospital.com', 
            current_password: password,
            fullname: 'Dr. Duplicate2',
            date_of_birth: '1990-01-01'
        });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toBe('El correo electronico ya está registrado.');
    });

    it('no debería registrar usuario con contraseña corta (400)', async () => {
        const res = await request(app).post('/sign-up').send({
            email: 'weak@hospital.com',
            current_password: 'weak',
            fullname: 'Dr. Weak',
            date_of_birth: '1990-01-01'
        });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toBe('La contraseña debe tener al menos 6 caracteres.');
    });

    it('deberia fallar si faltan campos obligatorios (400)', async () => {
        const res = await request(app).post('/sign-up').send({
            email: 'test@hostital',
            current_password: password,
            // fullname falta y date_of_birth falta
        });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toBe('Faltan datos obligatorios.');
    });

    it('deberia fallar si la contraseña no es compleja (400)', async () => {
        const res = await request(app).post('/sign-up').send({
            email: 'complex@hostpital.com',
            current_password: 'password', // no es compleja
            fullname: 'Dr. Complex',
            date_of_birth: '1990-01-01'
        });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toContain('La contraseña debe contener al menos una letra mayúscula, una letra minúscula, un número, un carácter especial y no debe contener espacios.');
        
    });

    it('deberia fallar si el formato de email es inválido (400)', async () => {
        const res = await request(app).post('/sign-up').send({
            email: 'invalid-email-format',
            current_password: password,
            fullname: 'Dr. Invalid',
            date_of_birth: '1990-01-01'
        });
        expect(res.statusCode).toEqual(400);
        expect(res.body.msg).toBe('Formato de correo electronico incorrecto.');
    });
 });


  // 2. Pruebas para la verificación de email
    describe('POST /verify-email', () => {

        it('debería activar una cuenta con código correcto (200)', async () => {
            // 1. crear usuario
            await request(app).post('/sign-up').send({
                email: 'pending@hospital.com',
                current_password: password,
                fullname: 'Dr. Pending',
                date_of_birth: '1990-01-01', 
                role: 'MEDICO'
            });

            // 2. verificar el email
            const res = await request(app).post('/verify-email').send({
                email: 'pending@hospital.com', 
                verificationCode: '123456'
            });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toBe('Email verificado exitosamente. Tu cuenta está ahora activa.');
            expect(res.body.user.status).toBe('ACTIVE'); // Verifica estado actualizado
        
            // Verificar en BD
            const userInDb = await prisma.users.findUnique({ where: { email: 'pending@hospital.com' } });
            expect(userInDb.status).toBe('ACTIVE');
        });

        it('no debería activar cuenta con código incorrecto (400)', async () => {
            // crear usuario
            await request(app).post('/sign-up').send({
                email: 'pending2@hospital.com',
                current_password: password,
                fullname: 'Dr. Pending2',
                date_of_birth: '1990-01-01', 
                role: 'MEDICO'
            });

            const res = await request(app).post('/verify-email').send({
                email: 'pending2@hospital.com',
                verificationCode: '000000' // código incorrecto
            });

            expect(res.statusCode).toEqual(400);
            expect(res.body.message).toBe('Código de verificación incorrecto');
        
        });

    });

    // Pruebas para resend-verification-code 
    
    describe('POST /resend-verification', () => {

        // ---  (Usuario PENDING) ---
        it('debería generar un nuevo código, actualizar la BD y enviarlo (200)', async () => {
            // 1. (Mock) Simula que el primer código (de signUp) es '111111'
            generateVerificationCode.mockReturnValueOnce('111111');
            
            // 2. (Setup) Crear un usuario PENDING
          await request(app).post('/sign-up').send({ 
                email: 'resend@hospital.com',
                current_password: password,
                fullname: 'Dr. Resend',
                date_of_birth: '1990-01-01',
                role: 'MEDICO', 
                sendEmail: true
            });

            // 3. (Mock) Simula que el NUEVO código (de resend) es '222222'
            generateVerificationCode.mockReturnValueOnce('222222');

            // 4. (Acción) Llamar a la ruta para reenviar el código
            const res = await request(app).post('/resend-verification')
                .send({ email: 'resend@hospital.com' });

            // 5. (Assert) Verificar la respuesta
            expect(res.statusCode).toBe(200);
            expect(res.body.message).toBe("Nuevo código de verificación enviado a tu email");

            // 6. (Assert) Verificar que el email se envió con el NUEVO código
            expect(sendVerificationEmail).toHaveBeenCalledTimes(2); // 1 en signUp, 1 en resend
            expect(sendVerificationEmail).toHaveBeenLastCalledWith(
                'resend@hospital.com', 
                'Dr. Resend', 
                '222222' // Verifica que se usó el nuevo código
            );

            // 7. (Assert) Verificar que la BD se actualizó
            const userInDb = await prisma.users.findUnique({ where: { email: 'resend@hospital.com' } });
            expect(userInDb.verificationCode).toBe('222222'); // El código en la BD es el nuevo
        });
    })

    // 3. Pruebas de Login y 2FA (Security, Session y RBAC)

    describe('Flujo de Login con 2FA', () => {

        // antes de las pruebas, crear un usuario activo
        beforeEach(async () => {
            jest.clearAllMocks();

            await prisma.users.create({
                data: {
                    email: 'doctor@hospital.com',
                    current_password: hashedPassword,
                    fullname: 'Dr. Active',
                    date_of_birth: new Date('1980-05-15'),
                    role: 'MEDICO',
                    status: 'ACTIVE'
                }
            });
        });

        it('1. debería iniciar sesión y enviar código 2FA (200)', async () => {
            const res = await request(app).post('/sign-in').send({
                email: 'doctor@hospital.com',
                current_password: password
            });

            expect(res.statusCode).toEqual(200);
            expect(res.body.msg).toBe('Se envió el código de verificación. Revise su correo.');
            expect(sendLoginVerificationEmail).toHaveBeenCalledTimes(1);
        });

        it('2. debería devolver 401 con contraseña incorrecta y registrar el intento', async () => {
        const res = await request(app).post('/sign-in').send({
            email: 'doctor@hospital.com',
            current_password: 'wrongpassword'
        });
        expect(res.statusCode).toEqual(401);
        expect(res.body.msg).toBe('Contraseña incorrecta.');
        expect(res.body.attempts).toBe(1); // Verificar que el contador subió
        expect(logEvent).toHaveBeenCalledWith(expect.objectContaining({ action: 'LOGIN', outcome: 'FAILURE' }));
        });        

        it('3. debería completar login con código 2FA correcto (200)', async () => {
            // iniciar sesión para generar el código 2FA
            await request(app).post('/sign-in').send({
                email: 'doctor@hospital.com',
                current_password: password
            });
            // completar login con código correcto
            const res = await request(app).post('/verify-2fa').send({
                email: 'doctor@hospital.com',
                code: '123456',
            });

            // Prueba de Sesion y RBAC
            expect(res.statusCode).toEqual(200);
            expect(res.body.msg).toBe('Inicio de sesión exitoso.');
            expect(res.body.accessToken).toBeDefined();
            expect(res.body.refreshToken).toBeDefined();
            expect(res.body.user.role).toBe('MEDICO'); // Prueba del RBAC
            expect(logEvent).toHaveBeenCalledWith(expect.objectContaining({ action: 'LOGIN', outcome: 'SUCCESS' })); // verificar que la auditoia ha sido llamada 
        });

        it('4. no debería completar login con código 2FA incorrecto (401)', async () => {
            // iniciar sesión para generar el código 2FA
            await request(app).post('/sign-in').send({
                email: 'doctor@hospital.com',
                current_password: password
            });
            // completar login con código incorrecto
            const res = await request(app).post('/verify-2fa').send({
                email: 'doctor@hospital.com',
                code: '000000', // código incorrecto
            });

            expect(res.statusCode).toEqual(401);
            expect(res.body.msg).toBe('Código incorrecto.');
            expect(logEvent).toHaveBeenCalledWith(expect.objectContaining({ action: '2FA', outcome: 'FAILURE' }));

        });

    });
            
    // 4. Prueba de bloqueo de cuenta tras múltiples intentos fallidos (Security testing)
    describe('Bloqueo de cuenta tras múltiples intentos fallidos', () => {

        beforeEach(() => {
        jest.clearAllMocks();
        });

        it('debería bloquear la cuenta después de 5 intentos fallidos (403)', async () => {
            // crear usuario activo
            await prisma.users.create({
                data: {
                    email: 'locked@hospital.com',
                    current_password: hashedPassword,
                    fullname: 'Mr. Lock',
                    date_of_birth: new Date('1990-01-01'),
                    status: 'ACTIVE',
                    role: 'ADMIN'
                }
      });

      const email = 'locked@hospital.com';
      const wrongPassword = 'WrongPassword!';
      let res;

        // (Intentos 1 al 4) ---
        // Hacemos 4 intentos primero. Estos solo deben devolver 401.
        for (let i = 0; i < 4; i++) {
            await request(app).post('/sign-in').send({ 
                email,
                current_password: wrongPassword
            });
        }

        // (Intento 5 - El que bloquea) ---
        // Capturamos la respuesta del QUINTO intento
        const resFifthAttempt = await request(app).post('/sign-in').send({ 
            email,
            current_password: wrongPassword
        });

        // ---  ASSERT (Verificar el 5º intento) ---

        // El 5to intento DEBE devolver 401 y el mensaje de "incorrecta"
        expect(resFifthAttempt.statusCode).toEqual(401); 
        expect(resFifthAttempt.body.msg).toBe('Contraseña incorrecta.');
        expect(resFifthAttempt.body.attempts).toBe(5);

        // --- ASSERT (Verificar la BD) ---

        const userInDb = await prisma.users.findUnique({ where: { email } });
        expect(userInDb.status).toBe('LOCKED');
        expect(userInDb.failedAttempts).toBe(5); 

        // --- ASSERT (Verificar el Log) ---
        // Verificar que el evento de bloqueo se registró (solo 1 vez)
        expect(logEvent).toHaveBeenCalledWith(expect.objectContaining({ action: 'ACCOUNT_LOCK' }));

        // --- ACCIÓN (Intento 6 - Estando bloqueado) ---
        // Verificar que un intento extra (incluso con la contraseña correcta) falla
        const resLocked = await request(app)
            .post('/sign-in') // <-- Ruta corregida
            .send({ email, current_password: password }); // Contraseña CORRECTA
        
        // --- ASSERT (Verificar el 6º intento) ---
        expect(resLocked.statusCode).toBe(403);
        // Mensaje 
        expect(resLocked.body.msg).toBe('La cuenta está bloqueada por demasiados intentos fallidos.');
    });
  });

  // 5. Prueba de Refresh Token (Session testing)

    describe('/refresh-token', () => {
        let validRefreshToken;

        beforeEach(async () => {
            // setUp de usuario
            await prisma.users.create({
                data: {
                    email: 'refresh@hospital.com',
                    current_password: hashedPassword,
                    fullname: 'Ms. Refresh',
                    date_of_birth: new Date('1990-01-01'),
                    status: 'ACTIVE',
                    role: 'ENFERMERO'
                }
            });

            // sigIn
            const res = await request(app).post('/sign-in').send({
                email: 'refresh@hospital.com',
                current_password: password
            });
            // completar 2FA
            const res2fa = await request(app).post('/verify-2fa').send({
                email: 'refresh@hospital.com',
                code: '123456',
            }); 
            validRefreshToken = res2fa.body.refreshToken;
        });

        it('debería refrescar tokens con refresh token válido (200)', async () => {
            const res = await request(app).post('/refresh-token').send({
                refreshToken: validRefreshToken
            });

            expect(res.statusCode).toEqual(200);
            expect(res.body.accessToken).toBeDefined();
        });

        it('no debería refrescar tokens con refresh token inválido (403)', async () => {
            const res = await request(app).post('/refresh-token').send({
                refreshToken: 'invalid-token'
            });

            expect(res.statusCode).toEqual(403);

            expect(res.body.msg).toEqual(expect.stringContaining('Refresh token expirado o inválido'));
        });

        // --- Prueba 3: Token Faltante ---
        it('debería devolver 401 si no se envía el token', async () => {
            const res = await request(app)
                .post('/refresh-token')
                .send({}); // Body vacío

            expect(res.statusCode).toEqual(401);
            expect(res.body.msg).toBe('Refresh token requerido');
        });
        
        // --- Prueba 4: (Avanzada) Token Válido pero Revocado/Inválido en BD ---
        it('debería devolver 403 si el token es válido pero no coincide con la BD', async () => {
            // (Nota: validRefreshToken se obtuvo en el beforeEach)
            
            // 1. (Setup) Invalidamos el token en la BD manualmente
            await prisma.users.update({
                where: { email: 'refresh@hospital.com' },
                data: { refreshToken: await bcrypt.hash('otroTokenDiferente', 10) }
            });

            // 2. (Acción) Intentar usar el token original (que ya no está en la BD)
            const res = await request(app).post('/refresh-token').send({
                refreshToken: validRefreshToken
            });
            
            // 3. (Assert)
            expect(res.statusCode).toEqual(403);
            expect(res.body.msg).toBe('Refresh token inválido'); // Este es el error de !isMatch
        });

    });

        // 6. Prueba de Logout (Session testing)
    describe.only('POST /logout', () => {
        
        let validRefreshToken;
        const testEmail = 'logout@hospital.com';

        // --- SETUP ---
        // Antes de CADA prueba en este bloque, creamos un usuario
        // y simulamos un login completo para tener un refreshToken válido.

        beforeEach(async () => {
            // 1. Limpiar contadores de mocks
            jest.clearAllMocks();

            // 2. Crear el usuario ACTIVO
            await prisma.users.create({
                data: {
                    email: testEmail,
                    current_password: hashedPassword, 
                    fullname: 'Mr. Logout',
                    date_of_birth: new Date('1990-01-01'),
                    status: 'ACTIVE',
                    role: 'PACIENTE'
                }
            });

            // 3. Simular login (Paso 1: signIn)
            await request(app).post('/sign-in').send({
                email: testEmail,
                current_password: password // la variable de texto plano
            });

            // 4. Simular login (Paso 2: verify-2fa)
            const res2fa = await request(app)
                .post('/verify-2fa')
                .send({
                    email: testEmail,
                    code: '123456', // Código del mock
                }); 
            
            // 5. Guardar el token para usarlo en las pruebas
            validRefreshToken = res2fa.body.refreshToken;
        });

        // --- PRUEBA 1: CASO EXITO ---
        it('debería cerrar la sesión con un token válido (200)', async () => {

            jest.clearAllMocks();
            // 1. (Acción) Llamar a logout con el token bueno
            const res = await request(app)
                .post('/logout')
                .send({ refreshToken: validRefreshToken });

            // 2. (Assert) Verificar la respuesta
            expect(res.statusCode).toBe(200);
            expect(res.body.msg).toBe("Logout exitoso");

            // 3. (Assert) Verificar que el token fue borrado de la BD
            const userInDb = await prisma.users.findUnique({ where: { email: testEmail } });
            expect(userInDb.refreshToken).toBeNull();

            // 4. (Assert) Verificar que el evento se registró
            expect(logEvent).toHaveBeenCalledTimes(1);
            expect(logEvent).toHaveBeenCalledWith(expect.objectContaining({
                action: 'LOGOUT',
                outcome: 'SUCCESS'
            }));
        });

        // --- PRUEBA 2: TOKEN FALTANTE ---
        it('debería devolver 400 si no se envía el refresh token', async () => {
            const res = await request(app)
                .post('/logout')
                .send({}); // Body vacío

            expect(res.statusCode).toBe(400);
            expect(res.body.msg).toBe("Refresh token requerido");
        });

        // --- PRUEBA 3: TOKEN INVÁLIDO (FIRMA) ---
        it('debería devolver 403 si el token está malformado (firma inválida)', async () => {
            const res = await request(app)
                .post('/logout')
                .send({ refreshToken: 'un.token.falso' });

            expect(res.statusCode).toBe(403);
            // Usamos stringContaining porque el controlador añade el error de jwt
            expect(res.body.msg).toEqual(expect.stringContaining('Refresh token inválido o expirado'));
        });

        // --- PRUEBA 4: LOGOUT DOBLE (TOKEN YA INVALIDADO) ---
        it('debería devolver 403 si se intenta usar un token que ya fue invalidado', async () => {
            // 1. (Acción) Hacemos logout la primera vez (esto funciona)
            await request(app).post('/logout').send({ refreshToken: validRefreshToken });
            
            // 2. (Acción) Intentamos hacer logout OTRA VEZ con el MISMO token
            const res = await request(app)
                .post('/logout')
                .send({ refreshToken: validRefreshToken });

            // 3. (Assert) Debe fallar porque el token en la BD ya es 'null'
            // Esto activa el `if (!user || !user.refreshToken)` en el controlador
            expect(res.statusCode).toBe(403);
            expect(res.body.msg).toBe("Refresh token inválido");
        });
    });
});

    


