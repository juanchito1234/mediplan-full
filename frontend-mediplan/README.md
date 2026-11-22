# MediPlan - Frontend

Sistema de gestión médica desarrollado en React con Vite, con autenticación segura de dos factores (2FA) y paneles basados en roles.

## 📁 Estructura del Proyecto

```
frontend-mediplan/
├── src/
│   ├── components/
│   │   ├── Login/
│   │   │   ├── Login.jsx
│   │   │   └── Login.css
│   │   ├── Dashboard/
│   │   │   ├── Dashboard.jsx
│   │   │   └── Dashboard.css
│   │   ├── Verify2fa/
│   │   │   ├── Verify2fa.jsx
│   │   │   └── Verify2fa.css
│   │   ├── AdminPanel/
│   │   │   ├── AdminPanel.jsx
│   │   │   └── AdminPanel.css
│   │   ├── MedicoPanel/
│   │   │   ├── MedicoPanel.jsx
│   │   │   └── MedicoPanel.css
│   │   ├── PacientePanel/
│   │   │   ├── PacientePanel.jsx
│   │   │   └── PacientePanel.css
│   │   └── Sidebar/
│   │       ├── Sidebar.jsx
│   │       └── Sidebar.css
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── Frontend/  # Archivos HTML originales
└── package.json
```

## 🚀 Instalación y Uso

1. **Instalar dependencias:**

   ```bash
   npm install
   ```

2. **Ejecutar en desarrollo:**

   ```bash
   npm run dev
   ```

3. **Construir para producción:**
   ```bash
   npm run build
   ```

## 🔐 Autenticación y Seguridad

### Integración con Backend API

- **URL del Backend:** `http://localhost:3000/api/v1`
- **Autenticación JWT:** Tokens de acceso con claims de rol
- **Autenticación de Dos Factores (2FA):** Verificación por email obligatoria

### Flujo de Autenticación

1. **Login** (`/`) - Ingreso de credenciales
2. **Verificación 2FA** (`/verify-2fa`) - Código enviado por email
3. **Redirección por Rol** - Automática según el rol del usuario

## 📄 Rutas y Paneles

- **`/`** - Página de login con integración backend
- **`/dashboard`** - Landing page informativa (acceso público)
- **`/verify-2fa`** - Verificación de código 2FA
- **`/admin`** - Panel de administración (rol: admin)
- **`/medico`** - Panel de médicos (rol: medico)
- **`/paciente`** - Panel de pacientes (rol: paciente)

## 🎯 Funcionalidades

### Sistema de Autenticación

- **Login Seguro:** Integración completa con API backend
- **2FA por Email:** Verificación obligatoria de código de seguridad
- **JWT Tokens:** Manejo seguro de sesiones con renovación automática
- **Roles de Usuario:** Admin, Médico, Paciente con permisos diferenciados

### Dashboard Público

- Landing page responsive con información corporativa
- Navegación hacia el sistema de login
- Diseño moderno con animaciones CSS3

### Paneles por Rol

#### Panel de Administración (`/admin`)

- Sidebar colapsable con navegación completa
- Gestión de usuarios y configuraciones del sistema
- Estadísticas y reportes administrativos
- Búsqueda avanzada en el menú lateral

#### Panel de Médicos (`/medico`)

- Gestión de pacientes asignados
- Historial médico y expedientes
- Citas y agenda médica
- Herramientas de diagnóstico

#### Panel de Pacientes (`/paciente`)

- Vista de citas programadas
- Historial médico personal
- Resultados de estudios
- Comunicación con médicos tratantes

### Características Técnicas

- **Responsive Design:** Optimizado para escritorio, tablet y móvil
- **Estado Persistente:** LocalStorage para mantener sesión
- **Validación en Tiempo Real:** Formularios con feedback inmediato
- **Navegación Protegida:** Rutas protegidas por autenticación

## 🛠️ Tecnologías

### Frontend

- **React 18** - Framework de interfaz de usuario
- **React Router DOM** - Navegación SPA con rutas protegidas
- **Vite** - Build tool y servidor de desarrollo
- **CSS3** - Estilos modulares con animaciones y responsive design
- **JWT Decode** - Decodificación de tokens JWT para extracción de roles

### Backend Integration

- **Fetch API** - Comunicación HTTP con el servidor
- **LocalStorage** - Persistencia de tokens y estado de sesión
- **JWT Authentication** - Tokens de acceso con claims personalizados
- **RESTful API** - Integración con endpoints de autenticación y datos

## 📱 Responsive Design

El proyecto está completamente optimizado para:

- 🖥️ Escritorio
- 📱 Tablet
- 📱 Móvil

## ⚙️ Configuración del Entorno

### Prerrequisitos

- Node.js (versión 16 o superior)
- NPM o Yarn
- Servidor backend corriendo en `localhost:3000`

### Variables de Entorno

El frontend está configurado para conectarse automáticamente con:

- **API Base URL:** `http://localhost:3000/api/v1`
- **Puerto de Desarrollo:** `5173` (Vite default)

## 🔧 Desarrollo

### Comandos Disponibles

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo
npm run dev

# Build para producción
npm run build

# Preview del build
npm run preview

# Linting
npm run lint
```

## 🚀 Estado del Proyecto

### ✅ Funcionalidades Implementadas

- **Autenticación Completa:** Login + 2FA + JWT
- **Paneles por Rol:** Admin, Médico, Paciente
- **Navegación Protegida:** Rutas basadas en autenticación
- **Integración Backend:** API REST completamente funcional
- **UI Responsiva:** Diseño adaptable a todos los dispositivos
- **Gestión de Estado:** LocalStorage para persistencia de sesión

### 🔄 Migración HTML → React

✅ Componentes React modulares  
✅ Hooks para manejo de estado  
✅ Routing con React Router  
✅ Estilos organizados por componente  
✅ Autenticación real vs. datos estáticos  
✅ Archivos originales preservados en `/Frontend/`

## 🔗 Integración con Backend

### Endpoints Utilizados

- `POST /auth/sign-in` - Login inicial
- `POST /auth/verify-2fa` - Verificación de código 2FA
- `GET /auth/me` - Información del usuario autenticado (futuro)
- `POST /auth/refresh` - Renovación de tokens (futuro)

### Flujo de Datos

1. **Credenciales** → Backend valida usuario
2. **Código 2FA** → Backend envía email y valida código
3. **JWT Token** → Frontend decodifica y extrae rol
4. **Redirección** → Usuario dirigido al panel correspondiente
5. **Persistencia** → Token guardado en LocalStorage

## 🤝 Contribución

Esta aplicación evolucionó desde páginas HTML estáticas hacia una SPA moderna con:

- Arquitectura basada en componentes React
- Autenticación segura con 2FA
- Integración completa con API backend
- Paneles diferenciados por rol de usuario
- Diseño responsive y accesible
