import React, { useState } from "react";
// 1. CORRECCIÓN DE RUTA: Asumo que FileUploader está en una carpeta superior
//    (basado en un archivo de prueba anterior que tenías).
import FileUploader from "../FileUploader/FileUploader"; 

// 2. CORRECCIÓN DE VITE: 'import.meta' no está disponible en este entorno.
//    Usamos directamente el fallback hardcodeado.
const API_URL = 'http://localhost:3000/api/v1'; 

const FileUploaderTest = () => {
  const [status, setStatus] = useState(null);
  const [serverResponse, setServerResponse] = useState(null);
  const [uploadedUrl, setUploadedUrl] = useState(null);
  const [lastRequestUrl, setLastRequestUrl] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [tokenInput, setTokenInput] = useState(localStorage.getItem('accessToken') || localStorage.getItem('token') || '');
  const [allFiles, setAllFiles] = useState([]); // Estado para *mostrar* todos los archivos

  /**
   * Esta función ahora recibe un ARRAY de archivos desde FileUploader.
   * Para este test, subiremos solo el ÚLTIMO archivo añadido.
   */
  const handleFileUpload = async (files) => {
    setAllFiles(files); // Actualiza la lista completa para onFileUpload

    if (!files || files.length === 0) {
      console.log("No files selected or list is empty");
      return;
    }

    // Para este test, solo subiremos el *último* archivo de la lista
    const fileToUpload = files[files.length - 1];

    if (!fileToUpload) {
      console.log("No file object found.");
      return;
    }

    const formData = new FormData();
    // Clave "documents" (plural) podría aceptar múltiples, pero
    // el resto de los datos (title, etc.) son singulares.
    // Enviamos solo uno.
    formData.append("documents", fileToUpload); 
    formData.append("title", "Dolor de cabeza persistente");
    formData.append("description", "Paciente reporta dolor de cabeza leve pero constante desde hace 3 días.");
    formData.append("symptoms", "Dolor de cabeza, fatiga, leve mareo");
    formData.append("diagnosis", "Cefalea tensional");
    formData.append("treatment", "Hidratación, descanso, y analgésico leve cada 8 horas.");


    try {
      const patientId = "68f129ede770c19b399c9b1e"; // ID de prueba
      const storedToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || null;
      const token = storedToken || tokenInput || null;

      const url = `${API_URL}/patients/${patientId}/diagnostics`;
      setLastRequestUrl(url);

      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch(url, {
        method: "POST",
        headers,
        body: formData,
      });

      setStatus(response.status);

      let responseBody;
      try {
        responseBody = await response.json();
      } catch (e) {
        responseBody = await response.text();
      }
      setServerResponse(responseBody);

      if (!response.ok) {
        const msg = typeof responseBody === 'string' ? responseBody : JSON.stringify(responseBody);
        setErrorMessage(`Server returned ${response.status}: ${msg}`);
        console.error("Upload failed:", response.status, responseBody);
        return;
      }

      console.log("File uploaded successfully:", responseBody);
      setErrorMessage(null);

      // Try to extract a returned file URL
      const fileUrl = responseBody?.fileUrl || responseBody?.url || responseBody?.data?.fileUrl || null;
      if (fileUrl) setUploadedUrl(fileUrl);
    } catch (error) {
      console.error("Error uploading file:", error);
      setErrorMessage(error.message || String(error));
    }
  };

  return (
    <div style={{ padding: "2rem", fontFamily: 'Arial, sans-serif' }}>
      <h2>📁 File Uploader Test</h2>
      <p>Sube un archivo JPG, PNG o PDF. Haz clic en él para previsualizar. Revisa la consola y el panel de debug para la respuesta de la subida.</p>

      <FileUploader
        onFileUpload={handleFileUpload}
        allowedTypes={["image/jpeg", "image/png", "application/pdf"]}
        maxSizeMB={10}
        files={allFiles} // Pasamos la lista de archivos de vuelta
      />

      <div style={{ marginTop: 12 }}>
        <label>
          <strong>Token (si tu API lo requiere):</strong>
          <br />
          <input
            type="text"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Pega aquí el token si no está en localStorage"
            style={{ width: '100%', padding: 8, marginTop: 6, boxSizing: 'border-box' }}
          />
        </label>
        <small>Se usará <code>accessToken</code> o <code>token</code> de localStorage si existe, sino el token ingresado.</small>
      </div>

      <div style={{ marginTop: 20, borderTop: '1px solid #ccc', paddingTop: 20 }}>
        <h3>Debug de subida</h3>
        <p>
          <strong>Última URL de petición:</strong> {lastRequestUrl || '—'}
        </p>
        <p>
          <strong>Token usado:</strong> { (localStorage.getItem('accessToken') || localStorage.getItem('token') || tokenInput) ? 'Presente (oculto)' : '—' }
        </p>
        <p>
          <strong>Estado HTTP:</strong> {status ?? '—'}
        </p>
        <p>
          <strong>Error (si hay):</strong> <span style={{color: 'red'}}>{errorMessage || '—'}</span>
        </p>
        <div>
          <strong>Respuesta del servidor:</strong>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#f5f5f5', padding: 8, borderRadius: 4, maxHeight: 200, overflowY: 'auto' }}>
            {serverResponse ? JSON.stringify(serverResponse, null, 2) : '—'}
          </pre>
        </div>
        {uploadedUrl && (
          <div style={{ marginTop: 10 }}>
            <strong>Preview desde servidor:</strong>
            <div>
              {uploadedUrl.startsWith('http') ? (
                <img src={uploadedUrl} alt="Uploaded" style={{ maxWidth: 300, marginTop: 8, border: '1px solid #ddd' }} />
              ) : (
                <a href={uploadedUrl} target="_blank" rel="noreferrer">Abrir archivo</a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploaderTest;