// server/routes/offers.js
import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// Middleware placeholder: assume req.user contains authenticated user { id, role }
// In real code, auth middleware would set this.

/**
 * Create a custom offer for a gig.
 * Body: { gig_id, price, currency?, crypto_network?, message? }
 */
router.post('/', async (req, res) => {
  try {
    const { gig_id, price, currency = 'USDT', crypto_network = 'Polygon', message = '' } = req.body;
    const buyer_id = req.user?.id;
    if (!buyer_id) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    // Verify gig exists and fetch seller_id
    const gig = db.prepare('SELECT seller_id FROM gigs WHERE id = ?').get(gig_id);
    if (!gig) {
      return res.status(404).json({ error: 'Gig not found' });
    }
    const seller_id = gig.seller_id;
    // Insert offer
    const insert = db.prepare(`INSERT INTO offers (gig_id, buyer_id, seller_id, message, price, currency, crypto_network, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`);
    const info = insert.run(gig_id, buyer_id, seller_id, message, price, currency, crypto_network);
    const offerId = info.lastInsertRowid;
    const newOffer = db.prepare('SELECT * FROM offers WHERE id = ?').get(offerId);
    res.status(201).json({ offer: newOffer });
  } catch (e) {
    console.error('Offer creation error:', e);
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

export default router;
