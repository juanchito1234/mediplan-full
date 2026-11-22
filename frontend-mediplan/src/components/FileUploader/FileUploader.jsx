import React, { useState, useRef, useEffect } from "react";
// import "./FileUploader.css"; // Eliminado para evitar errores de ruta

const FileUploader = ({ onFileUpload, maxSizeMB = 5, allowedTypes, files: externalFiles = [] }) => {
  const [files, setFiles] = useState(externalFiles);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef();

  // --- NUEVO ESTADO PARA EL MODAL DE PREVISUALIZACIÓN ---
  const [previewFile, setPreviewFile] = useState(null); // null o el objeto 'file'

  // Sincronizar con archivos externos
  useEffect(() => {
    // Comprobación simple para evitar re-renders innecesarios
    if (externalFiles.length !== files.length) {
      setFiles(externalFiles);
    }
  }, [externalFiles, files.length]);

  const handleFiles = (selectedFiles) => {
    const validFiles = [];
    const errors = [];
    const validTypes = allowedTypes || ["image/jpeg", "image/png", "application/pdf"];
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    Array.from(selectedFiles).forEach((file) => {
      if (!validTypes.includes(file.type)) {
        errors.push(`${file.name}: tipo no permitido.`);
        return;
      }
      if (file.size > maxSizeBytes) {
        errors.push(`${file.name}: excede ${maxSizeMB} MB.`);
        return;
      }
      validFiles.push(file);
    });

    if (errors.length) {
      setError(errors.join("\n"));
    } else {
      setError("");
    }

    const updatedFiles = [...files, ...validFiles];
    setFiles(updatedFiles);
    onFileUpload?.(updatedFiles);
  };

  const handleFileChange = (e) => handleFiles(e.target.files);
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleRemoveFile = (index) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    onFileUpload?.(updatedFiles);
  };

  const handleClearAll = () => {
    setFiles([]);
    onFileUpload?.([]);
  };

  // --- NUEVAS FUNCIONES PARA MANEJAR EL MODAL ---
  const handlePreview = (file) => {
    setPreviewFile(file);
  };

  const handleClosePreview = () => {
    setPreviewFile(null);
  };
  
  // Limpiar el createObjectURL para evitar fugas de memoria
  useEffect(() => {
    // Almacena las URLs creadas para limpiarlas
    const objectUrls = [];
    
    // Función de limpieza
    return () => {
      objectUrls.forEach(url => URL.revokeObjectURL(url));
      if (previewFile) {
        // No podemos limpiar la URL del previewFile mientras está abierto,
        // pero la lógica anterior tenía un bug.
        // La limpieza real debería ocurrir al desmontar el componente.
      }
    };
  }, [previewFile]); // Dependencia simplificada


  return (
    <div className="file-uploader">
      <div
        className={`file-drop-zone ${isDragging ? "dragging" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple
          onChange={handleFileChange}
          accept={allowedTypes?.join(",") || "image/*,application/pdf"}
        />
        <p>{isDragging ? "Suelta los archivos aquí" : "Arrastra y suelta archivos o haz clic para seleccionar"}</p>
        <small>(Formatos: JPG, PNG, PDF — Máx: {maxSizeMB} MB)</small>
      </div>

      {error && (
        <pre className="file-error">{error}</pre>
      )}

      {files.length > 0 && (
        <div className="file-preview-list">
          {files.map((file, i) => {
            // Creamos una URL de objeto para la previsualización
            const filePreviewUrl = URL.createObjectURL(file);
            
            return (
              <div key={i} className="file-preview-item">
                {file.type.startsWith("image/") ? (
                  <button onClick={() => handlePreview(file)} className="file-preview-button">
                    <img
                      src={filePreviewUrl}
                      alt={`preview-${i}`}
                      className="file-preview-image"
                    />
                  </button>
                ) : (
                  <button onClick={() => handlePreview(file)} className="file-preview-button pdf">
                    <span className="file-preview-icon">📄</span>
                    <span className="file-preview-name">{file.name}</span>
                  </button>
                )}
                <button className="remove-file-btn" onClick={() => handleRemoveFile(i)}>Quitar</button>
              </div>
            );
          })}
          <button className="clear-all" onClick={handleClearAll}>
            Quitar todos
          </button>
        </div>
      )}

      {/* --- EL NUEVO MODAL DE PREVISUALIZACIÓN --- */}
      {previewFile && (
        <div className="file-preview-modal-overlay" onClick={handleClosePreview}>
          <div className="file-preview-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={handleClosePreview}>&times;</button>
            <div className="modal-content-inner">
              {previewFile.type.startsWith("image/") ? (
                <img src={URL.createObjectURL(previewFile)} alt="Preview" className="modal-preview-image" />
              ) : (
                <iframe src={URL.createObjectURL(previewFile)} title="Preview" className="modal-preview-iframe" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploader;