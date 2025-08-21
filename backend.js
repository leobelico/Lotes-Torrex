// En tu backend.js
app.post('/api/clientes', (req, res) => {
  const { nombre, email, telefono } = req.body;
  
  const stmt = db.prepare(`
    INSERT INTO clientes (nombre, email, telefono) 
    VALUES (?, ?, ?)
  `);
  
  const info = stmt.run(nombre, email, telefono);
  res.json({ success: true, id: info.lastInsertRowid });
});

app.post('/api/cotizaciones', (req, res) => {
  const { cliente_id, enganche, plazo_enganche, plazo_liquidacion, combinacion_id, lotes, creditos } = req.body;
  
  const stmt = db.prepare(`
    INSERT INTO cotizaciones 
    (cliente_id, enganche, plazo_enganche, plazo_liquidacion, combinacion_id, lotes, creditos) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    cliente_id, 
    enganche, 
    plazo_enganche, 
    plazo_liquidacion, 
    combinacion_id,
    JSON.stringify(lotes),
    JSON.stringify(creditos)
  );
  res.json({ success: true });
});