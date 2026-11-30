// server/routes/favorites.js
import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// Toggle favorite (add if not exists, remove if exists)
router.post('/', (req, res) => {
  const { target_type, target_id } = req.body; // target_type: 'gig' or 'freelancer'
  const user_id = req.user?.id;
  if (!user_id) return res.status(401).json({ error: 'Authentication required' });
  if (!target_type || !target_id) return res.status(400).json({ error: 'target_type and target_id required' });

  const exists = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND target_type = ? AND target_id = ?')
    .get(user_id, target_type, target_id);
  if (exists) {
    db.prepare('DELETE FROM favorites WHERE id = ?').run(exists.id);
    return res.json({ favorited: false });
  }
  const info = db.prepare('INSERT INTO favorites (user_id, target_type, target_id) VALUES (?,?,?)')
    .run(user_id, target_type, target_id);
  res.json({ favorited: true, id: info.lastInsertRowid });
});

// List user's favorites
router.get('/', (req, res) => {
  const user_id = req.user?.id;
  if (!user_id) return res.status(401).json({ error: 'Authentication required' });
  const rows = db.prepare('SELECT * FROM favorites WHERE user_id = ?').all(user_id);
  res.json({ favorites: rows });
});

export default router;
