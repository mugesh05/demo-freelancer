// server/routes/gig_extras.js
import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// Create a gig extra (admin or gig owner)
router.post('/', (req, res) => {
  const { gig_id, title, description = '', price, currency = 'USDT', crypto_network = 'Polygon' } = req.body;
  if (!gig_id || !title || !price) {
    return res.status(400).json({ error: 'gig_id, title, and price are required' });
  }
  const stmt = db.prepare(`INSERT INTO gig_extras (gig_id, title, description, price, currency, crypto_network)
    VALUES (?, ?, ?, ?, ?, ?)`);
  const info = stmt.run(gig_id, title, description, price, currency, crypto_network);
  const extra = db.prepare('SELECT * FROM gig_extras WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ extra });
});

// List extras for a gig
router.get('/gig/:gigId', (req, res) => {
  const { gigId } = req.params;
  const extras = db.prepare('SELECT * FROM gig_extras WHERE gig_id = ?').all(gigId);
  res.json({ extras });
});

export default router;
