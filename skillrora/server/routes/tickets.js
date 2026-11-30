// server/routes/tickets.js
import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// Create a support ticket (buyer or freelancer)
router.post('/', (req, res) => {
  const { subject, description } = req.body;
  const user_id = req.user?.id;
  if (!user_id) return res.status(401).json({ error: 'Authentication required' });
  if (!subject || !description) return res.status(400).json({ error: 'subject and description required' });
  const stmt = db.prepare('INSERT INTO tickets (user_id, subject, description) VALUES (?,?,?)');
  const info = stmt.run(user_id, subject, description);
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ ticket });
});

// List tickets for the authenticated user
router.get('/', (req, res) => {
  const user_id = req.user?.id;
  if (!user_id) return res.status(401).json({ error: 'Authentication required' });
  const tickets = db.prepare('SELECT * FROM tickets WHERE user_id = ?').all(user_id);
  res.json({ tickets });
});

// Admin can update status / reply
router.patch('/:id', (req, res) => {
  const { id } = req.params;
  const { status, admin_reply } = req.body;
  // Simple auth check – in real code verify admin role
  if (!req.user?.role === 'admin') return res.status(403).json({ error: 'Admin only' });
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const stmt = db.prepare('UPDATE tickets SET status = ?, admin_reply = ?, updated_at = datetime("now") WHERE id = ?');
  stmt.run(status || ticket.status, admin_reply || ticket.admin_reply, id);
  res.json({ ticket: db.prepare('SELECT * FROM tickets WHERE id = ?').get(id) });
});

export default router;
