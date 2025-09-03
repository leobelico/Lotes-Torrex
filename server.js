const express = require('express');
const Database = require('better-sqlite3');
const app = express();
const port = 3000;

// Configuración de CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  next();
});

// Middleware para parsear JSON
app.use(express.json());

// Conexión a la base de datos
const db = new Database('lotes2.db', { verbose: console.log });

// Creación de tablas
function inicializarDB() {
  // Tabla de clientes
  db.prepare(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT NOT NULL,
      telefono TEXT NOT NULL,
      fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // Tabla de cotizaciones (CORREGIDO)
  db.prepare(`
    CREATE TABLE IF NOT EXISTS cotizaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER,
      enganche INTEGER NOT NULL,
      plazo_enganche INTEGER NOT NULL,
      plazo_liquidacion INTEGER NOT NULL,
      combinacion_id INTEGER NOT NULL,
      lotes TEXT NOT NULL,
      creditos TEXT NOT NULL,
      fecha_cotizacion DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    )
  `).run();

  // Tabla de reservaciones (CORREGIDO)
  db.prepare(`
    CREATE TABLE IF NOT EXISTS reservaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL,
      lote_id TEXT NOT NULL,
      estado TEXT NOT NULL CHECK (estado IN ('apartado', 'vendido')),
      fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
      reservado BOOLEAN DEFAULT 0,
      reservado_hasta DATETIME DEFAULT (DATETIME('now', '+15 minutes')),
      FOREIGN KEY (cliente_id) REFERENCES clientes(id),
      UNIQUE (lote_id)
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS corridas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER,
      lote_id TEXT,
      tamano_lote FLOAT NOT NULL,
      inversionm2 FLOAT NOT NULL,
      enganche FLOAT NOT NULL,
      plazo INTEGER NOT NULL,
      tasa_anual FLOAT NOT NULL,
      monto_total FLOAT NOT NULL,
      pago_mensual FLOAT NOT NULL,
      fecha_corrida DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    )
  `).run();
}

inicializarDB();

// Endpoints

app.post('/api/clientes', (req, res) => {
  const { nombre, email, telefono } = req.body;
  
  // Validación básica de campos
  if (!nombre || !email || !telefono) {
    return res.status(400).json({ error: 'Todos los campos son requeridos' });
  }

  try {
    // Verificar si el cliente ya existe (versión mejorada)
    const stmtVerificar = db.prepare('SELECT id FROM clientes WHERE email = ? OR telefono = ?');
    const clienteExistente = stmtVerificar.get(email, telefono);
    
    if (clienteExistente) {
      console.log('Cliente ya registrado:', clienteExistente);
      return res.status(200).json({ 
        success: false, 
        message: 'El cliente ya está registrado',
        id: clienteExistente.id 
      });
    }
    
    // Insertar nuevo cliente
    const stmtInsertar = db.prepare('INSERT INTO clientes (nombre, email, telefono) VALUES (?, ?, ?)');
    const resultado = stmtInsertar.run(nombre, email, telefono);
    
    if (resultado.changes > 0) {
      console.log('Nuevo cliente registrado:', { id: resultado.lastInsertRowid, nombre, email });
      return res.json({ 
        success: true, 
        id: resultado.lastInsertRowid,
        message: 'Cliente registrado exitosamente'
      });
    } else {
      console.error('No se pudo insertar el cliente');
      return res.status(500).json({ error: 'No se pudo registrar el cliente' });
    }
  } catch (error) {
    console.error('Error en la base de datos:', error.message);
    return res.status(500).json({ 
      error: 'Error en el servidor',
      details: error.message 
    });
  }
});

// Guardar cotización
app.post('/api/cotizaciones', (req, res) => {
  const { cliente_id, enganche, plazo_enganche, plazo_liquidacion, combinacion_id, lotes, creditos } = req.body;
  
  try {
    const stmt = db.prepare(`
      INSERT INTO cotizaciones 
      (cliente_id, enganche, plazo_enganche, plazo_liquidacion, combinacion_id, lotes, creditos) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const resultado = stmt.run(
      cliente_id, 
      enganche, 
      plazo_enganche, 
      plazo_liquidacion, 
      combinacion_id, 
      JSON.stringify(lotes), 
      JSON.stringify(creditos)
    );
    
    res.json({ 
      success: true, 
      id: resultado.lastInsertRowid,
      message: 'Cotización guardada exitosamente'
    });
  } catch (error) {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error al guardar la cotización' });
  }
});

// Guardar reservación
app.post('/api/reservaciones', (req, res) => {
  const { cliente_id, lote_id, estado } = req.body;
  
  try {
    // Verificar disponibilidad del lote
    const loteReservado = db.prepare('SELECT id FROM reservaciones WHERE lote_id = ?').get(lote_id);
    if (loteReservado) {
      return res.status(400).json({ error: 'El lote ya está reservado' });
    }
    
    const stmt = db.prepare('INSERT INTO reservaciones (cliente_id, lote_id, estado) VALUES (?, ?, ?)');
    stmt.run(cliente_id, lote_id, estado);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error al guardar reservación:', error);
    res.status(500).json({ error: 'Error al guardar la reservación' });
  }
});

// Obtener reservaciones
app.get('/api/reservaciones', (req, res) => {
  try {
    const stmt = db.prepare(`
      SELECT r.*, c.nombre as cliente_nombre 
      FROM reservaciones r
      JOIN clientes c ON r.cliente_id = c.id
    `);
    const reservaciones = stmt.all();
    res.json(reservaciones);
  } catch (error) {
    console.error('Error al obtener reservaciones:', error);
    res.status(500).json({ error: 'Error al obtener reservaciones' });
  }
});

// Verificar disponibilidad de lote
app.get('/api/lotes/:id/disponibilidad', (req, res) => {
  const loteId = req.params.id;
  
  try {
    const stmt = db.prepare('SELECT estado FROM reservaciones WHERE lote_id = ?');
    const resultado = stmt.get(loteId);
    
    if (resultado) {
      res.json({ disponible: false, estado: resultado.estado });
    } else {
      res.json({ disponible: true });
    }
  } catch (error) {
    console.error('Error al verificar disponibilidad:', error);
    res.status(500).json({ error: 'Error al verificar disponibilidad' });
  }
});

// Obtener información de cliente
app.get('/api/clientes/:id', (req, res) => {
  const clienteId = req.params.id;
  
  try {
    const stmt = db.prepare('SELECT * FROM clientes WHERE id = ?');
    const cliente = stmt.get(clienteId);
    
    if (cliente) {
      res.json(cliente);
    } else {
      res.status(404).json({ error: 'Cliente no encontrado' });
    }
  } catch (error) {
    console.error('Error al obtener cliente:', error);
    res.status(500).json({ error: 'Error al obtener cliente' });
  }
});

// Obtener cotización por ID
app.get('/api/cotizaciones/:id', (req, res) => {
    const cotizacionId = req.params.id;
    
    try {
        const stmt = db.prepare('SELECT * FROM cotizaciones WHERE id = ?');
        const cotizacion = stmt.get(cotizacionId);
        
        if (cotizacion) {
            // Parsear los campos JSON
            cotizacion.lotes = JSON.parse(cotizacion.lotes);
            cotizacion.creditos = JSON.parse(cotizacion.creditos);
            res.json(cotizacion);
        } else {
            res.status(404).json({ error: 'Cotización no encontrada' });
        }
    } catch (error) {
        console.error('Error al obtener cotización:', error);
        res.status(500).json({ error: 'Error al obtener cotización' });
    }
});

// Obtener cotización por cliente ID (NUEVO ENDPOINT)
app.get('/api/cotizaciones/cliente/:clienteId', (req, res) => {
    const clienteId = req.params.clienteId;
    
    try {
        const stmt = db.prepare('SELECT * FROM cotizaciones WHERE cliente_id = ? ORDER BY id DESC LIMIT 1');
        const cotizacion = stmt.get(clienteId);
        
        if (cotizacion) {
            // Parsear los campos JSON
            cotizacion.lotes = JSON.parse(cotizacion.lotes);
            cotizacion.creditos = JSON.parse(cotizacion.creditos);
            res.json(cotizacion);
        } else {
            res.status(404).json({ error: 'Cotización no encontrada para este cliente' });
        }
    } catch (error) {
        console.error('Error al obtener cotización por cliente:', error);
        res.status(500).json({ error: 'Error al obtener cotización' });
    }
});

// Guardar corrida
app.post('/api/corridas', (req, res) => {
    const { cliente_id, lote_id, tamanoLote, inversionM2, enganchePorcentaje, plazoMeses, tasaAnual, montoTotal, pagoMensual } = req.body;
    
    try {
        const stmt = db.prepare(`
            INSERT INTO corridas 
            (cliente_id, lote_id, tamano_lote, inversionm2, enganche, plazo, tasa_anual, monto_total, pago_mensual) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        stmt.run(
            cliente_id, 
            lote_id,
            tamanoLote,
            inversionM2,
            enganchePorcentaje,
            plazoMeses,
            tasaAnual,
            montoTotal,
            pagoMensual
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Error al guardar corrida:', error);
        res.status(500).json({ error: 'Error al guardar la corrida' });
    }
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});