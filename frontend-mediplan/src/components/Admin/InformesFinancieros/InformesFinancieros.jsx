import React, { useState } from 'react';
import './InformesFinancieros.css';

const InformesFinancieros = () => {
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState('mes-actual');
  const [tipoInforme, setTipoInforme] = useState('general');

  const datosFinancieros = {
    ingresosMes: 285000,
    gastosOperativos: 165000,
    utilidadNeta: 120000,
    crecimientoMensual: 12.5,
    pacientesAtendidos: 450,
    serviciosFacturados: 1250
  };

  const transaccionesRecientes = [
    { id: 1, fecha: '2025-10-04', tipo: 'Ingreso', concepto: 'Consulta Cardiología', monto: 80000, paciente: 'Juan Pérez' },
    { id: 2, fecha: '2025-10-04', tipo: 'Ingreso', concepto: 'Examen Laboratorio', monto: 45000, paciente: 'María García' },
    { id: 3, fecha: '2025-10-03', tipo: 'Gasto', concepto: 'Material Médico', monto: -25000, proveedor: 'MedSupply' },
    { id: 4, fecha: '2025-10-03', tipo: 'Ingreso', concepto: 'Cirugía Menor', monto: 150000, paciente: 'Carlos López' },
    { id: 5, fecha: '2025-10-02', tipo: 'Gasto', concepto: 'Servicios Públicos', monto: -35000, proveedor: 'EPM' }
  ];

  return (
    <div className="informes-financieros">
      <div className="admin-header">
        <div className="header-content">
          <h1>Informes Financieros</h1>
          <p>Análisis detallado de ingresos, gastos y rentabilidad del centro médico</p>
        </div>
        <div className="header-actions">
          <select 
            value={periodoSeleccionado}
            onChange={(e) => setPeriodoSeleccionado(e.target.value)}
            className="period-select"
          >
            <option value="mes-actual">Mes Actual</option>
            <option value="trimestre">Último Trimestre</option>
            <option value="semestre">Último Semestre</option>
            <option value="anio">Último Año</option>
          </select>
          <button className="btn-primary">
            Generar Reporte
          </button>
        </div>
      </div>

      <div className="content-container">
        {/* Resumen Financiero */}
        <div className="financial-overview">
          <div className="financial-card ingresos">
            <div className="card-header">
              <span className="card-icon">📈</span>
              <h3>Ingresos del Mes</h3>
            </div>
            <div className="card-content">
              <span className="amount">${datosFinancieros.ingresosMes.toLocaleString()}</span>
              <span className="change positive">+{datosFinancieros.crecimientoMensual}% vs mes anterior</span>
            </div>
          </div>

          <div className="financial-card gastos">
            <div className="card-header">
              <span className="card-icon">📉</span>
              <h3>Gastos Operativos</h3>
            </div>
            <div className="card-content">
              <span className="amount">${datosFinancieros.gastosOperativos.toLocaleString()}</span>
              <span className="change neutral">Sin cambios</span>
            </div>
          </div>

          <div className="financial-card utilidad">
            <div className="card-header">
              <span className="card-icon">💎</span>
              <h3>Utilidad Neta</h3>
            </div>
            <div className="card-content">
              <span className="amount">${datosFinancieros.utilidadNeta.toLocaleString()}</span>
              <span className="change positive">+8.5% vs mes anterior</span>
            </div>
          </div>

          <div className="financial-card servicios">
            <div className="card-header">
              <span className="card-icon">🏥</span>
              <h3>Servicios Facturados</h3>
            </div>
            <div className="card-content">
              <span className="amount">{datosFinancieros.serviciosFacturados}</span>
              <span className="change positive">+{datosFinancieros.pacientesAtendidos} pacientes</span>
            </div>
          </div>
        </div>

        {/* Gráficos y análisis */}
        <div className="charts-section">
          <div className="chart-container">
            <h3>Tendencia de Ingresos (Últimos 6 meses)</h3>
            <div className="chart-placeholder">
              <div className="chart-bars">
                <div className="bar" style={{height: '60%'}} data-label="Mayo"></div>
                <div className="bar" style={{height: '75%'}} data-label="Junio"></div>
                <div className="bar" style={{height: '65%'}} data-label="Julio"></div>
                <div className="bar" style={{height: '85%'}} data-label="Agosto"></div>
                <div className="bar" style={{height: '90%'}} data-label="Sep"></div>
                <div className="bar active" style={{height: '100%'}} data-label="Oct"></div>
              </div>
            </div>
          </div>

          <div className="analysis-cards">
            <div className="analysis-card">
              <h4>Análisis de Rentabilidad</h4>
              <div className="metric">
                <span className="metric-label">Margen de Ganancia:</span>
                <span className="metric-value">42.1%</span>
              </div>
              <div className="metric">
                <span className="metric-label">ROI Mensual:</span>
                <span className="metric-value">18.5%</span>
              </div>
              <div className="metric">
                <span className="metric-label">Costo por Paciente:</span>
                <span className="metric-value">$367</span>
              </div>
            </div>

            <div className="analysis-card">
              <h4>Top Servicios</h4>
              <div className="service-ranking">
                <div className="service-item">
                  <span className="rank">1.</span>
                  <span className="service">Consulta General</span>
                  <span className="revenue">$85k</span>
                </div>
                <div className="service-item">
                  <span className="rank">2.</span>
                  <span className="service">Laboratorio</span>
                  <span className="revenue">$62k</span>
                </div>
                <div className="service-item">
                  <span className="rank">3.</span>
                  <span className="service">Cardiología</span>
                  <span className="revenue">$48k</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Transacciones recientes */}
        <div className="transactions-section">
          <div className="section-header">
            <h3>💳 Transacciones Recientes</h3>
            <div className="filter-tabs">
              <button 
                className={`tab ${tipoInforme === 'general' ? 'active' : ''}`}
                onClick={() => setTipoInforme('general')}
              >
                Todas
              </button>
              <button 
                className={`tab ${tipoInforme === 'ingresos' ? 'active' : ''}`}
                onClick={() => setTipoInforme('ingresos')}
              >
                Ingresos
              </button>
              <button 
                className={`tab ${tipoInforme === 'gastos' ? 'active' : ''}`}
                onClick={() => setTipoInforme('gastos')}
              >
                Gastos
              </button>
            </div>
          </div>

          <div className="transactions-table">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Concepto</th>
                  <th>Cliente/Proveedor</th>
                  <th>Monto</th>
                </tr>
              </thead>
              <tbody>
                {transaccionesRecientes.map(transaccion => (
                  <tr key={transaccion.id}>
                    <td>{transaccion.fecha}</td>
                    <td>
                      <span className={`tipo-badge ${transaccion.tipo.toLowerCase()}`}>
                        {transaccion.tipo}
                      </span>
                    </td>
                    <td>{transaccion.concepto}</td>
                    <td>{transaccion.paciente || transaccion.proveedor}</td>
                    <td>
                      <span className={`monto ${transaccion.monto > 0 ? 'positive' : 'negative'}`}>
                        ${Math.abs(transaccion.monto).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="quick-actions">
          <h3>⚡ Acciones Rápidas</h3>
          <div className="actions-grid">
            <button className="action-card">
              <span className="action-icon">📄</span>
              <span>Generar Factura</span>
            </button>
            <button className="action-card">
              <span className="action-icon">📊</span>
              <span>Reporte Mensual</span>
            </button>
            <button className="action-card">
              <span className="action-icon">💾</span>
              <span>Exportar Datos</span>
            </button>
            <button className="action-card">
              <span className="action-icon">🔍</span>
              <span>Auditoría</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InformesFinancieros;