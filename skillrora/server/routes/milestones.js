// server/routes/milestones.js
import express from 'express';
import { db } from '../db.js';
import { verifyEscrowTransaction } from '../services/blockchainVerifier.js';

const router = express.Router();

// Create a milestone for an order
router.post('/', (req, res) => {
  const { order_id, title, description = '', amount, currency = 'USDT', crypto_network = 'Polygon' } = req.body;
  if (!order_id || !title || !amount) {
    return res.status(400).json({ error: 'order_id, title, and amount are required' });
  }
  const stmt = db.prepare(`INSERT INTO milestones (order_id, title, description, amount, currency, crypto_network, status)
    VALUES (?,?,?,?,?,?,'pending')`);
  const info = stmt.run(order_id, title, description, amount, currency, crypto_network);
  const milestone = db.prepare('SELECT * FROM milestones WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ milestone });
});

// Deposit escrow for a milestone (client provides txHash)
router.post('/:id/deposit', async (req, res) => {
  const { id } = req.params;
  const { txHash } = req.body;
  if (!txHash) return res.status(400).json({ error: 'txHash required' });
  const milestone = db.prepare('SELECT * FROM milestones WHERE id = ?').get(id);
  if (!milestone) return res.status(404).json({ error: 'Milestone not found' });
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(milestone.order_id);
  // Expected values derived from trusted server data (order, milestone)
  const expected = {
    network: milestone.crypto_network,
    token: milestone.currency,
    amount: milestone.amount,
    recipient: order.client_id, // placeholder for buyer wallet address
    contractAddress: null,
  };
  try {
    const verification = await verifyEscrowTransaction(txHash, expected);
    if (!verification.success) throw new Error('Verification failed');
    db.prepare('UPDATE milestones SET escrow_tx_hash = ?, escrow_confirmations = ?, status = ?, escrow_verified_at = datetime("now") WHERE id = ?')
      .run(txHash, verification.confirmations, 'deposited', id);
    res.json({ success: true, milestone: db.prepare('SELECT * FROM milestones WHERE id = ?').get(id) });
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: e.message });
  }
});

// Release milestone escrow to freelancer (calls MilestoneEscrow contract)
router.post('/:id/release', async (req, res) => {
  const { id } = req.params;
  const milestone = db.prepare('SELECT * FROM milestones WHERE id = ?').get(id);
  if (!milestone) return res.status(404).json({ error: 'Milestone not found' });
  if (milestone.status !== 'deposited') return res.status(400).json({ error: 'Milestone not deposited' });
  // TODO: integrate contract call – placeholder success
  db.prepare('UPDATE milestones SET status = ?, escrow_verified_at = datetime("now") WHERE id = ?')
    .run('released', id);
  res.json({ success: true, milestone: db.prepare('SELECT * FROM milestones WHERE id = ?').get(id) });
});

export default router;
