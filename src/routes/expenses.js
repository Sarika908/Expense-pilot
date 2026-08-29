const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const data = db.getUserData(req.userId);
  res.json(data.expenses);
});

router.post('/', (req, res) => {
  const { date, category, payee, amount, note } = req.body || {};
  if (!date || !category || !payee || amount === undefined) {
    return res.status(400).json({ error: 'Date, category, payee and amount are required.' });
  }
  const entry = {
    id: crypto.randomUUID(),
    date,
    category: String(category).trim(),
    payee: String(payee).trim(),
    amount: parseFloat(amount),
    note: note ? String(note).trim() : ''
  };
  const data = db.getUserData(req.userId);
  data.expenses.push(entry);
  db.saveUserData(req.userId, data);
  res.status(201).json(entry);
});

router.delete('/:id', (req, res) => {
  const data = db.getUserData(req.userId);
  const before = data.expenses.length;
  data.expenses = data.expenses.filter(r => r.id !== req.params.id);
  if (data.expenses.length === before) return res.status(404).json({ error: 'Entry not found.' });
  db.saveUserData(req.userId, data);
  res.status(204).end();
});

module.exports = router;
