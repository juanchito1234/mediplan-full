import React, { useState } from 'react';
import { Card, CardHeader, CardBody, Button } from '../../ui';
import * as Icons from '../../ui/Icons';
import './CargaMasiva.css';

const CargaMasiva = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  // Función para manejar la selección de archivos
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    validateAndSetFile(file);
  };

  // Función para validar y establecer el archivo
  const validateAndSetFile = (file) => {
    if (!file) return;

    // Validar que sea un archivo CSV
    if (file.type !== 'text/csv' && !file.name.toLowerCase().endsWith('.csv')) {
      setError('Por favor, selecciona un archivo CSV válido.');
      setSelectedFile(null);
      return;
    }

    // Validar tamaño del archivo (máximo 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setError('El archivo es demasiado grande. Tamaño máximo: 5MB.');
      setSelectedFile(null);
      return;
    }

    setError(null);
    setSelectedFile(file);
    setUploadResult(null);
  };

  // Funciones para drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const file = e.dataTransfer.files[0];
    validateAndSetFile(file);
  };

  // Función para subir el archivo
  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Por favor, selecciona un archivo CSV primero.');
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadResult(null);

    try {
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        throw new Error('Token de autenticación no encontrado. Por favor, inicia sesión nuevamente.');
      }

      // Crear FormData para enviar el archivo
      const formData = new FormData();
      formData.append('file', selectedFile);

      console.log('Subiendo archivo:', selectedFile.name, 'con usuarios de múltiples roles');

      const response = await fetch('http://localhost:3000/api/v1/users/bulk/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // No agregamos Content-Type para FormData, el navegador lo hace automáticamente
        },
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setUploadResult({
          success: true,
          message: data.message || 'Carga masiva completada exitosamente',
          successCount: data.success || 0,
          failedCount: data.failed || 0,
          errors: data.errors || [],
          data: data
        });
        
        // Limpiar el archivo después de subida exitosa
        setSelectedFile(null);
        
        // Resetear el input file
        const fileInput = document.getElementById('csv-file-input');
        if (fileInput) fileInput.value = '';
        
      } else {
        throw new Error(data.message || `Error ${response.status}: ${response.statusText}`);
      }

    } catch (error) {
      console.error('Error en carga masiva:', error);
      setError(error.message || 'Error de conexión al servidor.');
      setUploadResult({
        success: false,
        message: error.message || 'Error en la carga masiva'
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Función para limpiar la selección
  const clearFile = () => {
    setSelectedFile(null);
    setError(null);
    setUploadResult(null);
    
    const fileInput = document.getElementById('csv-file-input');
    if (fileInput) fileInput.value = '';
  };

  // Función para formatear el tamaño del archivo
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="carga-masiva">
      <Card className="carga-masiva__card">
        <CardHeader className="carga-masiva__header">
          <h2 className="carga-masiva__title">
            Carga Masiva de Usuarios
          </h2>
          <p className="carga-masiva__description">
            Sube un archivo CSV para registrar múltiples usuarios de forma masiva
          </p>
        </CardHeader>

        <CardBody className="carga-masiva__body">
          {/* Zona de Drop */}
          <div
            className={`upload-zone ${dragOver ? 'upload-zone--drag-over' : ''} ${selectedFile ? 'upload-zone--has-file' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('csv-file-input').click()}
          >
            {!selectedFile ? (
              <div className="upload-zone__content">
                <div className="upload-zone__icon"><Icons.DocumentIcon size={36} /></div>
                <h3 className="upload-zone__title">
                  Arrastra tu archivo CSV aquí
                </h3>
                <p className="upload-zone__subtitle">
                  o haz clic para seleccionar un archivo
                </p>
                <p className="upload-zone__info">
                  Formatos soportados: .csv • Tamaño máximo: 5MB
                </p>
              </div>
            ) : (
              <div className="file-preview">
                <div className="file-preview__icon"><Icons.CheckIcon size={28} /></div>
                <div className="file-preview__info">
                  <h4 className="file-preview__name">{selectedFile.name}</h4>
                  <p className="file-preview__size">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFile();
                  }}
                  disabled={isUploading}
                >
                  Quitar
                </Button>
              </div>
            )}
          </div>

          {/* Input file oculto */}
          <input
            id="csv-file-input"
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            disabled={isUploading}
          />

          {/* Mensajes de error */}
          {error && (
            <div className="upload-message upload-message--error">
              <div className="upload-message__icon"><Icons.AlertIcon size={20} /></div>
              <div className="upload-message__text">{error}</div>
            </div>
          )}

          {/* Resultados de la carga */}
          {uploadResult && (
            <div className="upload-result">
              <div className={`upload-message upload-message--${uploadResult.success ? 'success' : 'error'}`}>
                <div className="upload-message__icon">
                  {uploadResult.success ? <Icons.CheckIcon size={20} /> : <Icons.AlertIcon size={20} />}
                </div>
                <div className="upload-message__text">
                  <h4>{uploadResult.message}</h4>
                </div>
              </div>

              {/* Log de resultados detallado */}
              <div className="upload-log">
                <h4 className="upload-log__title">Resumen de la carga:</h4>
                
                <div className="upload-stats">
                    <div className="stat-item stat-item--success">
                    <span className="stat-icon"><Icons.CheckIcon size={16} /></span>
                    <span className="stat-label">Usuarios procesados correctamente:</span>
                    <span className="stat-value">{uploadResult.successCount || 0}</span>
                  </div>
                  
                  <div className="stat-item stat-item--error">
                    <span className="stat-icon"><Icons.AlertIcon size={16} /></span>
                    <span className="stat-label">Usuarios con errores:</span>
                    <span className="stat-value">{uploadResult.failedCount || 0}</span>
                  </div>
                </div>

                {/* Lista de errores detallada */}
                {uploadResult.errors && uploadResult.errors.length > 0 && (
                  <div className="error-details">
                    <h5 className="error-details__title">Detalles de errores:</h5>
                    <div className="error-list">
                      {uploadResult.errors.map((error, index) => (
                        <div key={index} className="error-item">
                          <div className="error-item__header">
                            <span className="error-row">Fila {error.row}</span>
                            <span className="error-email">{error.email}</span>
                          </div>
                          <div className="error-item__details">
                            {error.field && (
                              <span className="error-field">Campo: <strong>{error.field}</strong></span>
                            )}
                            <span className="error-message">{error.error}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mensaje de éxito si no hay errores */}
                {uploadResult.success && uploadResult.failedCount === 0 && (
                  <div className="success-message">
                    <span className="success-icon"><Icons.CheckIcon size={18} /></span>
                    <span>Todos los usuarios fueron procesados exitosamente</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Información del formato CSV */}
          <div className="csv-format-info">
            <h4 className="csv-format-info__title">Formato del archivo CSV:</h4>
            <div className="csv-format-info__content">
              <p>El archivo CSV debe contener las siguientes columnas (en este orden exacto):</p>
              <div className="csv-columns">
                <span className="csv-column">email</span>
                <span className="csv-column">fullname</span>
                <span className="csv-column">role</span>
                <span className="csv-column">current_password</span>
                <span className="csv-column">status</span>
                <span className="csv-column">specialization</span>
                <span className="csv-column">department</span>
                <span className="csv-column">license_number</span>
                <span className="csv-column">phone</span>
                <span className="csv-column">date_of_birth</span>
              </div>
              
              <div className="csv-example">
                <h5>Ejemplo de formato:</h5>
                <pre className="csv-sample">
{`email,fullname,role,current_password,status,specialization,department,license_number,phone,date_of_birth
doctor@medcore.com,Ana María González,MEDICO,TempPass123!,PENDING,CARDIOLOGIA,MEDICINA_INTERNA,12345-MD,+57-300-1234567,1985-03-15
nurse@medcore.com,María Elena Rodríguez,ENFERMERO,TempPass123!,PENDING,,URGENCIAS,,+57-300-2345678,1990-07-22
admin@medcore.com,Carlos Alberto Méndez,ADMIN,TempPass123!,ACTIVE,,ADMINISTRACION,,+57-300-3456789,1980-11-08
patient@medcore.com,Luis Fernando Castro,PACIENTE,TempPass123!,PENDING,,,,,1995-09-12`}
                </pre>
              </div>

              <div className="csv-notes">
                <h5>Notas importantes:</h5>
                <ul>
                  <li><strong>Roles válidos:</strong> MEDICO, ENFERMERO, PACIENTE, ADMIN</li>
                  <li><strong>Status válidos:</strong> ACTIVE, PENDING, INACTIVE</li>
                  <li><strong>Campos opcionales:</strong> Dejar vacío si no aplica (ej: license_number para pacientes)</li>
                  <li><strong>Fechas:</strong> Formato YYYY-MM-DD (ej: 1985-03-15)</li>
                  <li><strong>Teléfonos:</strong> Formato +57-300-1234567 o 3001234567</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="upload-actions">
            <Button
              variant="primary"
              size="large"
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className="upload-button"
            >
              {isUploading ? (
                <>
                  <div className="loading-spinner"></div>
                  Cargando usuarios...
                </>
              ) : (
                  <>
                  <Icons.DocumentIcon size={16} style={{ marginRight: 8 }} />
                  Subir y procesar archivo
                </>
              )}
            </Button>

            {selectedFile && !isUploading && (
              <Button
                variant="outline"
                size="large"
                onClick={clearFile}
              >
                Cancelar
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default CargaMasiva;