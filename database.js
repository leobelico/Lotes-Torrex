const Database = require('better-sqlite3');

// Conectar a la base de datos (se crea si no existe)
const db = new Database('lotes.db');

// Crear tablas si no existen
function inicializarDB() {
  db.prepare(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT NOT NULL,
      telefono TEXT NOT NULL,
      fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS cotizaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER,
      enganche INTEGER NOT NULL,
      plazo_enganche INTEGER NOT NULL,
      plazo_liquidacion INTEGER NOT NULL,
      combinacion_id INTEGER NOT NULL,
      fecha_cotizacion DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    )
  `).run();
}

module.exports = { db, inicializarDB };