import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from './components/Login/Login'
import Dashboard from './components/Dashboard/Dashboard'
import AdminPanel from './components/AdminPanel/AdminPanel'
import MedicoPanel from './components/MedicoPanel/MedicoPanel'
import EnfermeroPanel from './components/EnfermeroPanel/EnfermeroPanel'
import PacientePanel from './components/PacientePanel/PacientePanel'
import FileUploaderTest from './components/test/FileUploaderTest'
import Verify2FA from './components/Login/Verify2fa'
import AccessDenied from './components/AccessDenied/AccessDenied'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute'
import { AuthProvider } from './contexts/AuthContext'
import './App.css'

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
        <Routes>
          {/* Ruta principal - Dashboard para usuarios no autenticados */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute requireAuth={false} restrictIfAuthenticated={true}>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Rutas públicas - Solo para usuarios NO autenticados */}
          <Route 
            path="/sign-in" 
            element={
              <ProtectedRoute requireAuth={false} restrictIfAuthenticated={true}>
                <Login />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/verify-2fa" 
            element={
              <ProtectedRoute requireAuth={false}>
                <Verify2FA />
              </ProtectedRoute>
            } 
          />
          <Route path="/access-denied" element={<AccessDenied />} />
          
          {/* Panel de Administrador - Solo ADMIN */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requiredRoles={['ADMIN']} restrictToRole={true}>
                <AdminPanel />
              </ProtectedRoute>
            } 
          />
          
          {/* Panel de Médico - Solo MEDICO */}
          <Route 
            path="/medico" 
            element={
              <ProtectedRoute requiredRoles={['MEDICO']} restrictToRole={true}>
                <MedicoPanel />
              </ProtectedRoute>
            } 
          />
          
          {/* Panel de Enfermero - Solo ENFERMERO */}
          <Route 
            path="/enfermero" 
            element={
              <ProtectedRoute requiredRoles={['ENFERMERO']} restrictToRole={true}>
                <EnfermeroPanel />
              </ProtectedRoute>
            } 
          />
          
          {/* Panel de Paciente - Solo PACIENTE */}
          <Route 
            path="/paciente" 
            element={
              <ProtectedRoute requiredRoles={['PACIENTE']} restrictToRole={true}>
                <PacientePanel />
              </ProtectedRoute>
            } 
          />
          {/* Ruta temporal para probar el uploader */}
          <Route 
            path="/file-uploader-test" 
            element={<FileUploaderTest />} 
          />
          {/* Ruta por defecto - Redirige a sign-in si no está autenticado */}
          <Route 
            path="*" 
            element={<Navigate to="/sign-in" replace />}
          />
          {/* Sign up solo para admins */}
          {/* <Route 
            path="/sign-up" 
            element={
              <ProtectedRoute requiredRoles={['ADMIN']} restrictToRole={true}>
                <SignUp />
              </ProtectedRoute>
            } 
          /> */}
        </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App
