# MedCore (MediPlan) — Plataforma de Gestión Médica basada en Microservicios

**MedCore** es una arquitectura backend distribuida diseñada para la gestión integral de servicios clínicos y hospitalarios. El sistema desacopla las responsabilidades principales del dominio médico en microservicios independientes orquestados detrás de un **API Gateway** centralizado y desplegados mediante contenedores Docker.

---

## Arquitectura del Sistema

Todos los servicios operan dentro de una red interna aislada (`medcore_net`) y exponen sus endpoints a través del API Gateway:

```text
                    ┌─────────────────────────┐
                    │       API Gateway       │
                    │      (Puerto 3000)      │
                    └────────────┬────────────┘
                                 │
       ┌─────────────┬───────────┼───────────┬─────────────┐
       ▼             ▼           ▼           ▼             ▼
┌─────────────┐┌───────────┐┌──────────┐┌──────────┐┌─────────────┐
│    Auth     ││   Users   ││ Patients ││Schedules ││Notifications│
│   (:3001)   ││  (:3002)  ││ (:3003)  ││ (:3006)  ││   (:3007)   │
└─────────────┘└───────────┘└──────────┘└──────────┘└─────────────┘
                                 │
                   ┌─────────────┴─────────────┐
                   ▼                           ▼
            ┌─────────────┐             ┌─────────────┐
            │ Diagnostics │             │  Documents  │
            │   (:3004)   │             │   (:3005)   │
            └─────────────┘             └─────────────┘
```

### Catálogo de Microservicios

| Servicio | Contenedor | Directorio | Puerto | Responsabilidad Principal |
| :--- | :--- | :--- | :---: | :--- |
| **API Gateway** | `gateway` | `./API-gateway` | `3000` | Punto único de entrada, enrutamiento y agregación de peticiones hacia los microservicios internos. |
| **Auth Service** | `auth` | `./auth-service` | `3001` | Autenticación, emisión/validación de tokens JWT, cifrado de credenciales y recuperación de acceso. |
| **User Service** | `users` | `./user-service` | `3002` | Gestión de cuentas, perfiles administrativos, médicos y control de roles. |
| **Patient Service** | `patients` | `./patient-service` | `3003` | Registro, consulta y actualización de información demográfica e historial de pacientes. |
| **Diagnostic Service** | `diagnostics` | `./diagnostic-service` | `3004` | Administración de evaluaciones clínicas, diagnósticos y seguimiento médico. |
| **Document Service** | `documents` | `./document-service` | `3005` | Gestión y almacenamiento de documentos clínicos, órdenes y anexos médicos. |
| **Schedule Service** | `schedules` | `./schedule-service` | `3006` | Programación, disponibilidad y gestión de citas y agendas médicas. |
| **Notifications Service** | `notifications` | `./notifications-service` | `3007` | Envío de alertas, recordatorios de citas y notificaciones por correo electrónico. |

---

## Stack Tecnológico

* **Entorno de Ejecución & Framework:** Node.js, Express.js (v5)
* **Bases de Datos & ORMs / ODMs:** PostgreSQL / Relacional con **Prisma ORM**, MongoDB con **Mongoose**
* **Seguridad & Autenticación:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`
* **Notificaciones & Mensajería:** Nodemailer (SMTP)
* **Testing & Calidad de Código:** Jest, Supertest, Morgan (HTTP request logging)
* **Infraestructura & Orquestación:** Docker, Docker Compose (Red bridge `medcore_net`)

---

## Requisitos Previos

Antes de inicializar el proyecto, asegúrate de tener instalado en tu máquina:

* [Docker](https://www.docker.com/) y **Docker Compose** (v2 o superior)
* [Git](https://git-scm.com/)
* *(Opcional para ejecución sin contenedores)* Node.js v20+ y npm

---

## Instalación y Despliegue Rápido (Docker)

### 1. Clonar el repositorio

```bash
git clone https://github.com/juanchito1234/mediplan-full.git
cd mediplan-full
```

### 2. Configurar las variables de entorno

Crea los archivos `.env` correspondientes tomando como base los archivos `.env.example` de la raíz o de cada microservicio:

```bash
# Ejemplo de variables requeridas por servicio (ajustar según cada .env.example)
cp .env.example .env
```

> **Nota:** Si utilizas bases de datos externas o contenedores adicionales, asegúrate de configurar correctamente las cadenas de conexión (`DATABASE_URL`, `MONGO_URI`), claves secretas (`JWT_SECRET`) y credenciales SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`).

### 3. Construir y levantar todos los microservicios

Ejecuta el siguiente comando desde la raíz del proyecto donde se encuentra el archivo `docker-compose.yml`:

```bash
docker compose up --build -d
```

### 4. Verificar el estado de los contenedores

Comprueba que los 8 servicios estén corriendo correctamente:

```bash
docker compose ps
```

Para inspeccionar los logs en tiempo real de todos los servicios o de uno en específico:

```bash
# Todos los servicios
docker compose logs -f

# Un servicio específico (ej. gateway o auth)
docker compose logs -f gateway
```

### 5. Detener la infraestructura

Para apagar y eliminar los contenedores y la red creada:

```bash
docker compose down
```

---

## Ejecución en Modo Desarrollo (Local sin Docker)

Si deseas ejecutar un microservicio de forma aislada para desarrollo o pruebas unitarias:

```bash
cd auth-service
npm install
npm run dev
```

Para ejecutar la suite de pruebas automatizadas con Jest y Supertest dentro de un servicio:

```bash
npm test
```