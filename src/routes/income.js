const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const data = db.getUserData(req.userId);
  res.json(data.income);
});

router.post('/', (req, res) => {
  const { date, source, amount, note } = req.body || {};
  if (!date || !source || amount === undefined) {
    return res.status(400).json({ error: 'Date, source and amount are required.' });
  }
  const entry = {
    id: crypto.randomUUID(),
    date,
    source: String(source).trim(),
    amount: parseFloat(amount),
    note: note ? String(note).trim() : ''
  };
  const data = db.getUserData(req.userId);
  data.income.push(entry);
  db.saveUserData(req.userId, data);
  res.status(201).json(entry);
});

router.delete('/:id', (req, res) => {
  const data = db.getUserData(req.userId);
  const before = data.income.length;
  data.income = data.income.filter(r => r.id !== req.params.id);
  if (data.income.length === before) return res.status(404).json({ error: 'Entry not found.' });
  db.saveUserData(req.userId, data);
  res.status(204).end();
});

module.exports = router;
