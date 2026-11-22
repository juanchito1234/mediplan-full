import React, { useState, useEffect } from 'react';
import { Button, Input } from './index';
import './UserEditModal.css';

const UserEditModal = ({ 
  isOpen, 
  onClose, 
  user, // Usuario a editar
  onSuccess
}) => {
  // Estados del formulario
  const [formData, setFormData] = useState({
    email: '',
    fullname: '',
    date_of_birth: '',
    phone: '',
    license_number: '',
    departmentId: '',
    specialtyId: '',
    gender: '',
    documentNumber: ''
  });
  
  // Estados de control
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  // Estados para datos dinámicos de la API
  const [departments, setDepartments] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  // ============================================================================
  // EFFECTS
  // ============================================================================
  
  // Cargar datos del usuario cuando se abre el modal
  useEffect(() => {
    if (isOpen && user) {
      const birthDate = user.date_of_birth 
        ? new Date(user.date_of_birth).toISOString().split('T')[0] 
        : '';

      setFormData({
        email: user.email || '',
        fullname: user.fullname || '',
        date_of_birth: birthDate,
        phone: user.phone || '',
        license_number: user.license_number || '',
        departmentId: user.department?.id || '',
        specialtyId: user.specialty?.id || '',
        gender: user.gender || '',
        documentNumber: user.documentNumber || ''
      });
      
      loadDepartments();
    }
  }, [isOpen, user]);

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  // Función para cargar departamentos desde la API
  const loadDepartments = async () => {
    setIsLoadingDepartments(true);
    try {
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        console.error('No token found in localStorage');
        return;
      }

      const response = await fetch('http://localhost:3000/api/v1/users/departments?page=1&limit=20', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDepartments(data);
        
        // Extraer todas las especialidades de todos los departamentos
        const allSpecialties = data.reduce((acc, dept) => {
          if (dept.specialties && dept.specialties.length > 0) {
            acc.push(...dept.specialties);
          }
          return acc;
        }, []);
        setSpecialties(allSpecialties);
        
      } else {
        setDepartments([]);
        setSpecialties([]);
        
        if (response.status === 403) {
          console.warn('Sin permisos para acceder a departamentos');
        } else if (response.status === 401) {
          console.warn('Token de autenticación inválido');
        } else {
          console.error(`Error al cargar departamentos: ${response.status}`);
        }
      }
    } catch (error) {
      console.error('Error de conexión:', error);
      setDepartments([]);
      setSpecialties([]);
    } finally {
      setIsLoadingDepartments(false);
    }
  };

  // Función para obtener especialidades del departamento seleccionado
  const getSpecialtiesByDepartment = (departmentId) => {
    if (!departmentId) return [];
    
    const selectedDepartment = departments.find(dept => dept.id === departmentId);
    return selectedDepartment ? selectedDepartment.specialties || [] : [];
  };

  // ============================================================================
  // VALIDATION FUNCTIONS
  // ============================================================================

  // Función para validar campo individual en tiempo real
  const validateField = (name, value) => {
    let error = '';

    switch (name) {
      case 'fullname':
        const nameRegex = /^[a-zA-ZÀ-ÿñÑ\s'\-\.]+$/;
        if (value && !nameRegex.test(value)) {
          error = 'Solo se permiten letras, espacios, acentos y guiones';
        } else if (value && (value.trim().length < 2 || value.trim().length > 100)) {
          error = 'Debe tener entre 2 y 100 caracteres';
        } else if (value && value.trim().split(' ').filter(word => word.length > 0).length < 2) {
          error = 'Ingrese al menos nombre y apellido';
        }
        break;

      case 'email':
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (value && !emailRegex.test(value)) {
          error = 'Formato de email no válido';
        } else if (value && (value.length < 5 || value.length > 254)) {
          error = 'Debe tener entre 5 y 254 caracteres';
        }
        break;

      case 'phone':
        if (value && value.trim()) {
          const cleanPhone = value.replace(/[\s\-\(\)\.]/g, '');
          const phoneRegex = /^(\+?[1-9]\d{1,14})|([0-9]{7,15})$/;
          
          if (!phoneRegex.test(cleanPhone)) {
            error = 'Formato no válido. Ej: +1234567890';
          } else if (cleanPhone.length < 7 || cleanPhone.length > 15) {
            error = 'Debe tener entre 7 y 15 dígitos';
          }
        }
        break;

      case 'gender':
        if (!value || !value.trim()) {
          error = 'El género es obligatorio';
        }
        break;

      case 'documentNumber':
        if (!value || !value.trim()) {
          error = 'El número de documento es obligatorio';
        } else {
          const documentRegex = /^[0-9]+$/;
          if (!documentRegex.test(value.trim())) {
            error = 'Solo se permiten números';
          } else if (value.trim().length < 6 || value.trim().length > 12) {
            error = 'Debe tener entre 6 y 12 dígitos';
          }
        }
        break;

      case 'license_number':
        if (user?.role === 'MEDICO' && value) {
          const licenseRegex = /^[A-Za-z0-9\-]+$/;
          if (!licenseRegex.test(value.trim())) {
            error = 'Solo letras, números y guiones permitidos';
          } else if (value.trim().length < 3 || value.trim().length > 20) {
            error = 'Debe tener entre 3 y 20 caracteres';
          }
        }
        break;

      case 'date_of_birth':
        if (value) {
          const today = new Date();
          const birthDate = new Date(value);
          
          if (birthDate > today) {
            error = 'No puede ser una fecha futura';
          } else {
            const age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            const dayDiff = today.getDate() - birthDate.getDate();
            const actualAge = (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) ? age - 1 : age;
            
            if (user?.role !== 'PACIENTE' && actualAge < 18) {
              error = 'El personal debe ser mayor de 18 años';
            } else if (actualAge > 120) {
              error = 'Edad no puede ser mayor a 120 años';
            }
          }
        }
        break;
    }

    return error;
  };

  // ============================================================================
  // FORM HANDLERS
  // ============================================================================

  const handleInputChange = (e) => {
    let { name, value } = e.target;
    
    // Formateo automático para diferentes campos
    if (name === 'fullname') {
      // Capitalizar primera letra de cada palabra y remover espacios extra
      value = value.replace(/\s+/g, ' ').replace(/^\s/, '');
      value = value.replace(/\b\w/g, (char) => char.toUpperCase());
    }
    
    if (name === 'email') {
      // Convertir a minúsculas
      value = value.toLowerCase().trim();
    }
    
    if (name === 'license_number') {
      // Convertir a mayúsculas y remover espacios
      value = value.toUpperCase().replace(/\s+/g, '');
    }
    
    // Actualizar los datos del formulario
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Validación en tiempo real (solo después de que el usuario ha empezado a escribir)
    if (value.length > 0 || errors[name]) {
      const fieldError = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: fieldError
      }));
    }

    // Clear related validation errors when user provides data for selects
    if (name === 'departmentId' && value && errors.departmentId) {
      setErrors(prev => ({
        ...prev,
        departmentId: ''
      }));
      
      // Limpiar especialidad cuando cambie el departamento
      setFormData(prev => ({
        ...prev,
        specialtyId: ''
      }));
    }

    if (name === 'specialtyId' && value && errors.specialtyId) {
      setErrors(prev => ({
        ...prev,
        specialtyId: ''
      }));
    }
  };

  // Validación completa del formulario
  const validateForm = () => {
    const newErrors = {};

    // Validaciones obligatorias para todos los roles
    if (!formData.email) {
      newErrors.email = 'El email es obligatorio';
    }
    if (!formData.fullname) {
      newErrors.fullname = 'El nombre completo es obligatorio';
    }
    if (!formData.date_of_birth) {
      newErrors.date_of_birth = 'La fecha de nacimiento es obligatoria';
    }

    // Validación de nombre completo
    const nameRegex = /^[a-zA-ZÀ-ÿñÑ\s'\-\.]+$/;
    if (formData.fullname && !nameRegex.test(formData.fullname)) {
      newErrors.fullname = 'El nombre solo puede contener letras, espacios, acentos y guiones';
    }

    // Validación de longitud del nombre
    if (formData.fullname && (formData.fullname.trim().length < 2 || formData.fullname.trim().length > 100)) {
      newErrors.fullname = 'El nombre debe tener entre 2 y 100 caracteres';
    }

    // Validación de que el nombre tenga al menos dos palabras
    if (formData.fullname && formData.fullname.trim().split(' ').filter(word => word.length > 0).length < 2) {
      newErrors.fullname = 'Debe ingresar al menos nombre y apellido';
    }

    // Validación de email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'El formato del email no es válido';
    }

    // Validación de longitud del email
    if (formData.email && (formData.email.length < 5 || formData.email.length > 254)) {
      newErrors.email = 'El email debe tener entre 5 y 254 caracteres';
    }

    // Validación de edad
    if (formData.date_of_birth) {
      const today = new Date();
      const birthDate = new Date(formData.date_of_birth);
      const age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      const dayDiff = today.getDate() - birthDate.getDate();
      
      // Ajustar la edad si aún no ha cumplido años este año
      const actualAge = (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) ? age - 1 : age;
      
      // Validar fecha de nacimiento futura
      if (birthDate > today) {
        newErrors.date_of_birth = 'La fecha de nacimiento no puede ser futura';
      }
      // Validar edad mínima para personal
      else if (user?.role !== 'PACIENTE' && actualAge < 18) {
        newErrors.date_of_birth = 'El personal médico debe ser mayor de 18 años';
      }
      // Validar edad máxima razonable
      else if (actualAge > 120) {
        newErrors.date_of_birth = 'La edad no puede ser mayor a 120 años';
      }
      // Validar edad mínima para pacientes
      else if (user?.role === 'PACIENTE' && actualAge < 0) {
        newErrors.date_of_birth = 'Fecha de nacimiento no válida';
      }
    }

    // Validación de género (obligatorio)
    if (!formData.gender || !formData.gender.trim()) {
      newErrors.gender = 'El género es obligatorio';
    }

    // Validación de número de documento (obligatorio)
    if (!formData.documentNumber || !formData.documentNumber.trim()) {
      newErrors.documentNumber = 'El número de documento es obligatorio';
    } else {
      // Validar que solo contenga números
      const documentRegex = /^[0-9]+$/;
      if (!documentRegex.test(formData.documentNumber.trim())) {
        newErrors.documentNumber = 'El número de documento solo puede contener números';
      }
      
      // Validar longitud del documento
      if (formData.documentNumber.trim().length < 6 || formData.documentNumber.trim().length > 12) {
        newErrors.documentNumber = 'El número de documento debe tener entre 6 y 12 dígitos';
      }
    }

    // Validación de teléfono
    if (formData.phone && formData.phone.trim()) {
      const cleanPhone = formData.phone.replace(/[\s\-\(\)\.]/g, '');
      const phoneRegex = /^(\+?[1-9]\d{1,14})|([0-9]{7,15})$/;
      
      if (!phoneRegex.test(cleanPhone)) {
        newErrors.phone = 'Formato de teléfono no válido. Ej: +1234567890 o 1234567890';
      }
      
      // Validar longitud
      if (cleanPhone.length < 7 || cleanPhone.length > 15) {
        newErrors.phone = 'El teléfono debe tener entre 7 y 15 dígitos';
      }
    }

    // Validaciones específicas por rol
    if (user?.role === 'MEDICO') {
      if (formData.license_number && formData.license_number.trim()) {
        // Validar formato de licencia médica
        const licenseRegex = /^[A-Za-z0-9\-]+$/;
        if (!licenseRegex.test(formData.license_number.trim())) {
          newErrors.license_number = 'La licencia solo puede contener letras, números y guiones';
        }
        
        // Validar longitud de licencia
        if (formData.license_number.trim().length < 3 || formData.license_number.trim().length > 20) {
          newErrors.license_number = 'La licencia debe tener entre 3 y 20 caracteres';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  // Función para limpiar y formatear datos antes del envío
  const prepareDataForSubmit = (data) => {
    const cleanData = {
      email: data.email.toLowerCase().trim(),
      fullname: data.fullname.trim().replace(/\s+/g, ' '), // Remover espacios extra
      date_of_birth: data.date_of_birth
    };

    // Solo agregar campos opcionales si tienen valores válidos
    if (data.phone && data.phone.trim()) {
      cleanData.phone = data.phone.replace(/[\s\-\(\)\.]/g, ''); // Limpiar formato
    }

    if (data.gender && data.gender.trim()) {
      cleanData.gender = data.gender.trim();
    }

    if (data.documentNumber && data.documentNumber.trim()) {
      cleanData.documentNumber = data.documentNumber.trim();
    }

    // Solo para MEDICO: agregar license_number y specialtyId si están presentes
    if (user?.role === 'MEDICO') {
      if (data.license_number && data.license_number.trim()) {
        cleanData.license_number = data.license_number.toUpperCase().trim();
      }
      if (data.specialtyId && data.specialtyId.trim()) {
        cleanData.specialtyId = data.specialtyId.trim();
      }
    }

    // Para MEDICO y ENFERMERO: agregar departmentId si está presente
    if ((user?.role === 'MEDICO' || user?.role === 'ENFERMERO') && data.departmentId && data.departmentId.trim()) {
      cleanData.departmentId = data.departmentId.trim();
    }

    return cleanData;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const token = localStorage.getItem('userToken');

      if (!token) {
        alert('No se encontró el token de autenticación. Por favor, inicia sesión nuevamente.');
        return;
      }

      const requestData = prepareDataForSubmit(formData);

      console.log('Actualizando usuario:', user.id, requestData);

      const response = await fetch(`http://localhost:3000/api/v1/users/${user.role}/${user.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Error en respuesta del servidor:', data);
        alert(data.message || 'Error al actualizar el usuario');
        return;
      }

      alert('Usuario actualizado exitosamente');
      onSuccess(data); // Notifica al padre que se actualizó
      onClose(); // Cierra el modal
    } catch (error) {
      console.error('Error de conexión:', error);
      alert('Error de conexión al servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleDisplayName = (role) => {
    const roleNames = {
      'MEDICO': 'Médico',
      'ENFERMERO': 'Enfermero', 
      'PACIENTE': 'Paciente',
      'ADMIN': 'Administrador'
    };
    return roleNames[role] || role;
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  if (!isOpen || !user) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="user-edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Editar {getRoleDisplayName(user.role)}</h3>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            ✕
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="user-form">
          {/* Información Básica */}
          <div className="form-section">
            <h4>Información Básica</h4>
            
            <div className="form-row">
              <Input
                label="Nombre Completo *"
                name="fullname"
                value={formData.fullname}
                onChange={handleInputChange}
                error={errors.fullname}
                placeholder="Ej: Juan Carlos Pérez García"
                disabled={isLoading}
              />
              
              <Input
                label="Email *"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                error={errors.email}
                placeholder="usuario@ejemplo.com"
                disabled={isLoading}
              />
            </div>

            <div className="form-row">
              <Input
                label="Fecha de Nacimiento *"
                name="date_of_birth"
                type="date"
                value={formData.date_of_birth}
                onChange={handleInputChange}
                error={errors.date_of_birth}
                disabled={isLoading}
              />
              
              <Input
                label="Teléfono"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleInputChange}
                error={errors.phone}
                placeholder="Ej: +573001234567 o 3001234567"
                disabled={isLoading}
              />
            </div>

            <div className="form-row">
              <Input
                label="Número de Documento *"
                name="documentNumber"
                type="text"
                value={formData.documentNumber}
                onChange={handleInputChange}
                error={errors.documentNumber}
                placeholder="Ej: 1051721835"
                disabled={isLoading}
              />
              
              <div className="input-group">
                <label>Género *</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className={`form-select ${errors.gender ? 'error' : ''}`}
                  disabled={isLoading}
                >
                  <option value="">Seleccionar género</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Femenino">Femenino</option>
                  <option value="Otro">Otro</option>
                </select>
                {errors.gender && <span className="error-text">{errors.gender}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="input-group">
                <label>Rol</label>
                <Input
                  value={getRoleDisplayName(user.role)}
                  disabled={true}
                  className="readonly-input"
                />
              </div>
            </div>
          </div>

          {/* Información Profesional (solo para MEDICO y ENFERMERO) */}
          {(user.role === 'MEDICO' || user.role === 'ENFERMERO') && (
            <div className="form-section">
              <h4>Información Profesional</h4>
              
              {user.role === 'MEDICO' && (
                <div className="form-row">
                  <Input
                    label="Número de Licencia Médica"
                    name="license_number"
                    value={formData.license_number}
                    onChange={handleInputChange}
                    error={errors.license_number}
                    placeholder="Ej: RM12345, LM-67890, MD001122"
                    disabled={isLoading}
                  />
                  
                  <div className="select-group">
                    <label>Especialidad</label>
                    <select
                      name="specialtyId"
                      value={formData.specialtyId}
                      onChange={handleInputChange}
                      className={`form-select ${errors.specialtyId ? 'error' : ''}`}
                      disabled={isLoading || !formData.departmentId}
                    >
                      <option value="">
                        {!formData.departmentId 
                          ? 'Primero selecciona un departamento' 
                          : getSpecialtiesByDepartment(formData.departmentId).length === 0
                            ? 'No hay especialidades disponibles'
                            : 'Seleccionar especialidad...'}
                      </option>
                      {getSpecialtiesByDepartment(formData.departmentId).map(specialty => (
                        <option key={specialty.id} value={specialty.id}>
                          {specialty.name}
                        </option>
                      ))}
                    </select>
                    {errors.specialtyId && (
                      <span className="error-message">{errors.specialtyId}</span>
                    )}
                  </div>
                </div>
              )}
              
              <div className="form-row">
                <div className="select-group">
                  <label>Departamento</label>
                  <select
                    name="departmentId"
                    value={formData.departmentId}
                    onChange={handleInputChange}
                    className={`form-select ${errors.departmentId ? 'error' : ''}`}
                    disabled={isLoading || isLoadingDepartments}
                  >
                    <option value="">
                      {isLoadingDepartments 
                        ? 'Cargando departamentos...' 
                        : departments.length === 0 
                          ? 'No hay departamentos disponibles'
                          : 'Seleccionar departamento...'}
                    </option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  {errors.departmentId && (
                    <span className="error-message">{errors.departmentId}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="form-actions">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              variant="primary"
              disabled={isLoading}
            >
              {isLoading ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserEditModal;