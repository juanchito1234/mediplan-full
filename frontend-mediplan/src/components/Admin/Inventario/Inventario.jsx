import React, { useState } from 'react';
import './Inventario.css';

const Inventario = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('todos');
  const [filterStock, setFilterStock] = useState('todos');
  const [showAddModal, setShowAddModal] = useState(false);

  // Datos de ejemplo para inventario
  const [inventario] = useState([
    {
      id: 1,
      nombre: "Paracetamol 500mg",
      categoria: "medicamentos",
      stock: 150,
      stockMinimo: 50,
      precio: 25.00,
      proveedor: "FarmaMed S.A.",
      fechaVencimiento: "2024-12-15",
      ubicacion: "Sector A-1",
      lote: "PM2024001"
    },
    {
      id: 2,
      nombre: "Jeringa 5ml",
      categoria: "material",
      stock: 25,
      stockMinimo: 100,
      precio: 5.50,
      proveedor: "MedSupply",
      fechaVencimiento: "2026-06-20",
      ubicacion: "Sector B-3",
      lote: "JS2024002"
    },
    {
      id: 3,
      nombre: "Estetoscopio Digital",
      categoria: "equipo",
      stock: 8,
      stockMinimo: 5,
      precio: 1250.00,
      proveedor: "TechMed Pro",
      fechaVencimiento: null,
      ubicacion: "Almacén Principal",
      lote: "ED2024003"
    },
    {
      id: 4,
      nombre: "Guantes de Látex (caja 100 unid)",
      categoria: "material",
      stock: 5,
      stockMinimo: 20,
      precio: 45.00,
      proveedor: "ProtectMed",
      fechaVencimiento: "2025-08-30",
      ubicacion: "Sector C-2",
      lote: "GL2024004"
    },
    {
      id: 5,
      nombre: "Amoxicilina 250mg",
      categoria: "medicamentos",
      stock: 80,
      stockMinimo: 40,
      precio: 35.00,
      proveedor: "FarmaMed S.A.",
      fechaVencimiento: "2024-10-12",
      ubicacion: "Sector A-2",
      lote: "AM2024005"
    }
  ]);

  const [estadisticas] = useState({
    totalItems: 1247,
    valorTotal: 125890.50,
    stockBajo: 23,
    proximosVencer: 8,
    valorStockBajo: 5420.30
  });

  const [categorias] = useState({
    medicamentos: "Medicamentos",
    material: "Material Médico",
    equipo: "Equipos",
    suministros: "Suministros"
  });

  const filteredInventario = inventario.filter(item => {
    const matchSearch = item.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       item.lote.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = filterCategory === 'todos' || item.categoria === filterCategory;
    const matchStock = filterStock === 'todos' || 
                      (filterStock === 'bajo' && item.stock <= item.stockMinimo) ||
                      (filterStock === 'normal' && item.stock > item.stockMinimo);
    return matchSearch && matchCategory && matchStock;
  });

  const getStockStatus = (stock, stockMinimo) => {
    if (stock <= stockMinimo * 0.5) return { status: 'critico', color: '#dc3545' };
    if (stock <= stockMinimo) return { status: 'bajo', color: '#ffc107' };
    return { status: 'normal', color: '#28a745' };
  };

  const isNearExpiry = (fechaVencimiento) => {
    if (!fechaVencimiento) return false;
    const today = new Date();
    const expiry = new Date(fechaVencimiento);
    const daysDiff = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return daysDiff <= 90 && daysDiff > 0;
  };

  const isExpired = (fechaVencimiento) => {
    if (!fechaVencimiento) return false;
    const today = new Date();
    const expiry = new Date(fechaVencimiento);
    return expiry < today;
  };

  const handleAddItem = () => {
    setShowAddModal(true);
  };

  const handleExportInventory = () => {
    console.log('Exportar inventario');
    // Aquí implementarías la lógica para exportar
  };

  const handleGenerateReport = () => {
    console.log('Generar reporte');
    // Aquí implementarías la lógica para generar reporte
  };

  return (
    <div className="inventario">
      <div className="admin-header">
        <div className="header-content">
          <h1>Gestión de Inventario</h1>
          <p>Control y seguimiento de stock médico</p>
        </div>
        <div className="header-actions">
          <button className="btn-secondary" onClick={handleExportInventory}>
            Exportar
          </button>
          <button className="btn-secondary" onClick={handleGenerateReport}>
            Reportes
          </button>
          <button className="btn-primary" onClick={handleAddItem}>
            ➕ Añadir Item
          </button>
        </div>
      </div>

      {/* Estadísticas del inventario */}
      <div className="inventory-overview">
        <div className="inventory-card total">
          <div className="card-header">
            <span className="card-icon">📦</span>
            <h3>Total Items</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.totalItems.toLocaleString()}</div>
            <div className="value">Valor: ${estadisticas.valorTotal.toLocaleString()}</div>
          </div>
        </div>

        <div className="inventory-card low-stock">
          <div className="card-header">
            <span className="card-icon">⚠️</span>
            <h3>Stock Bajo</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.stockBajo}</div>
            <div className="value">Valor: ${estadisticas.valorStockBajo.toLocaleString()}</div>
          </div>
        </div>

        <div className="inventory-card expiry">
          <div className="card-header">
            <span className="card-icon">⏰</span>
            <h3>Próximos a Vencer</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.proximosVencer}</div>
            <div className="value">Próximos 90 días</div>
          </div>
        </div>

        <div className="inventory-card categories">
          <div className="card-header">
            <span className="card-icon">🏷️</span>
            <h3>Categorías</h3>
          </div>
          <div className="card-content">
            <div className="count">{Object.keys(categorias).length}</div>
            <div className="value">Tipos de productos</div>
          </div>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="filters-section">
        <div className="search-container">
          <input
            type="text"
            placeholder="Buscar por nombre, lote o código..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filters-container">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
          >
            <option value="todos">Todas las categorías</option>
            {Object.entries(categorias).map(([key, value]) => (
              <option key={key} value={key}>{value}</option>
            ))}
          </select>
          <select
            value={filterStock}
            onChange={(e) => setFilterStock(e.target.value)}
            className="filter-select"
          >
            <option value="todos">Todo el stock</option>
            <option value="bajo">Stock bajo</option>
            <option value="normal">Stock normal</option>
          </select>
        </div>
      </div>

      {/* Tabla de inventario */}
      <div className="inventory-table-section">
        <div className="section-header">
          <h3>Inventario Actual</h3>
          <span className="results-count">
            {filteredInventario.length} item(s) encontrado(s)
          </span>
        </div>

        <div className="table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Precio Unit.</th>
                <th>Vencimiento</th>
                <th>Ubicación</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventario.map(item => {
                const stockStatus = getStockStatus(item.stock, item.stockMinimo);
                const nearExpiry = isNearExpiry(item.fechaVencimiento);
                const expired = isExpired(item.fechaVencimiento);
                
                return (
                  <tr key={item.id} className={expired ? 'expired' : nearExpiry ? 'near-expiry' : ''}>
                    <td>
                      <div className="product-info">
                        <div className="product-name">{item.nombre}</div>
                        <div className="product-details">
                          <span className="lote">Lote: {item.lote}</span>
                          <span className="supplier">• {item.proveedor}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`category-badge ${item.categoria}`}>
                        {categorias[item.categoria]}
                      </span>
                    </td>
                    <td>
                      <div className="stock-info">
                        <span className="current-stock">{item.stock}</span>
                        <span className="min-stock">Min: {item.stockMinimo}</span>
                      </div>
                    </td>
                    <td>
                      <span 
                        className={`status-badge ${stockStatus.status}`}
                        style={{ backgroundColor: stockStatus.color }}
                      >
                        {stockStatus.status === 'critico' ? 'Crítico' : 
                         stockStatus.status === 'bajo' ? 'Bajo' : 'Normal'}
                      </span>
                    </td>
                    <td className="price">${item.precio.toFixed(2)}</td>
                    <td className="expiry-date">
                      {item.fechaVencimiento ? (
                        <div className={`expiry-info ${expired ? 'expired' : nearExpiry ? 'warning' : ''}`}>
                          {new Date(item.fechaVencimiento).toLocaleDateString('es-ES')}
                          {expired && <span className="expired-label">Vencido</span>}
                          {nearExpiry && !expired && <span className="warning-label">Próximo</span>}
                        </div>
                      ) : (
                        <span className="no-expiry">No aplica</span>
                      )}
                    </td>
                    <td className="location">{item.ubicacion}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-action edit" title="Editar item">
                          ✏️
                        </button>
                        <button className="btn-action move" title="Mover stock">
                          📦
                        </button>
                        <button className="btn-action history" title="Ver historial">
                          📋
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Acciones rápidas */}
      <div className="quick-actions">
        <h3>Acciones Rápidas</h3>
        <div className="actions-grid">
          <div className="action-card">
            <div className="action-icon">🔄</div>
            <h4>Reposición Automática</h4>
            <p>Generar órdenes para items con stock bajo</p>
            <button className="btn-action-card">Ejecutar</button>
          </div>
          <div className="action-card">
            <div className="action-icon">⏰</div>
            <h4>Alertas de Vencimiento</h4>
            <p>Revisar productos próximos a vencer</p>
            <button className="btn-action-card">Ver Alertas</button>
          </div>
          <div className="action-card">
            <div className="action-icon">📊</div>
            <h4>Análisis de Rotación</h4>
            <p>Productos con mayor y menor movimiento</p>
            <button className="btn-action-card">Analizar</button>
          </div>
          <div className="action-card">
            <div className="action-icon">🏷️</div>
            <h4>Etiquetas de Ubicación</h4>
            <p>Generar códigos QR para organización</p>
            <button className="btn-action-card">Generar</button>
          </div>
        </div>
      </div>

      {/* Movimientos recientes */}
      <div className="recent-movements">
        <h3>Movimientos Recientes</h3>
        <div className="movements-list">
          <div className="movement-item entrada">
            <div className="movement-type">Entrada</div>
            <div className="movement-details">
              <div className="movement-product">Paracetamol 500mg</div>
              <div className="movement-info">+50 unidades • 15/01/2024 14:30</div>
            </div>
            <div className="movement-user">Dr. García</div>
          </div>
          <div className="movement-item salida">
            <div className="movement-type">Salida</div>
            <div className="movement-details">
              <div className="movement-product">Jeringa 5ml</div>
              <div className="movement-info">-25 unidades • 15/01/2024 11:15</div>
            </div>
            <div className="movement-user">Enf. López</div>
          </div>
          <div className="movement-item ajuste">
            <div className="movement-type">Ajuste</div>
            <div className="movement-details">
              <div className="movement-product">Guantes de Látex</div>
              <div className="movement-info">Corrección de inventario • 14/01/2024 16:45</div>
            </div>
            <div className="movement-user">Admin Sistema</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Inventario;