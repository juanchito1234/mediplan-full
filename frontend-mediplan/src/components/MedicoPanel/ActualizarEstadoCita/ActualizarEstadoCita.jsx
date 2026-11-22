import React from 'react';
import { Button } from '../../ui'; 
import Icons, { AlertIcon, CheckIcon, ClipboardIcon, PatientsIcon } from '../../ui/Icons'; 

const UpdateStatusModal = ({ 
  isOpen, 
  onClose, 
  appointment, 
  onMarkCompleted, 
  onMarkNoShow, 
  isLoading 
}) => {
  
  if (!isOpen || !appointment) return null;

  return (
    <div className="reschedule-modal-overlay" onClick={onClose}> 
      <div 
        className="reschedule-modal-content" 
        style={{ maxWidth: '500px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Encabezado */}
        <div className="reschedule-modal-header">
          <h3>Actualizar Estado de la Cita</h3>
          <button onClick={onClose} className="modal-close-btn" disabled={isLoading}>&times;</button>
        </div>

        {/* Cuerpo del Modal */}
        <div className="reschedule-modal-body">
          <div className="update-status-content">
            <div className="appointment-summary-light">
              <div className="summary-item-light">
                <PatientsIcon size={18} />
                <strong>Paciente:</strong>
                <span>{appointment.patientName || 'Nombre no disponible'}</span> 
              </div>
              <div className="summary-item-light">
                <ClipboardIcon size={18} />
                <strong>Motivo:</strong>
                <span>{appointment.reason || 'Consulta general'}</span>
              </div>
            </div>
            
            <p className="modal-prompt-text">
              Selecciona el estado final para esta consulta:
            </p>
            
            {/* Botones de Acción del Modal */}
            <div className="status-button-group">
              <Button 
                variant="solid"
                className="btn-success" 
                onClick={() => {
                  onMarkCompleted(appointment);
                  onClose(); 
                }}
                disabled={isLoading}
              >
                <CheckIcon size={20} />
                Marcar como Completada
              </Button>
              
              <Button 
                variant="solid"
                className="btn-danger" 
                onClick={() => {
                  onMarkNoShow(appointment);
                  onClose();
                }}
                disabled={isLoading}
              >
                <AlertIcon size={20} />
                Marcar como No Asistió
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateStatusModal;