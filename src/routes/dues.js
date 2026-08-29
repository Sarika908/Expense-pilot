const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { todayISO } = require('../reminders/logic');

const router = express.Router();

router.get('/', (req, res) => {
  const data = db.getUserData(req.userId);
  res.json(data.dues);
});

router.post('/', (req, res) => {
  const { name, type, amount, dueDate, reminderDays, recurring } = req.body || {};
  if (!name || !type || amount === undefined || !dueDate) {
    return res.status(400).json({ error: 'Name, type, amount and due date are required.' });
  }
  const entry = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    type: type === 'Fee' ? 'Fee' : 'Loan',
    amount: parseFloat(amount),
    dueDate,
    reminderDays: Number.isFinite(parseInt(reminderDays, 10)) ? parseInt(reminderDays, 10) : 3,
    recurring: !!recurring,
    lastReminded: null
  };
  const data = db.getUserData(req.userId);
  data.dues.push(entry);
  db.saveUserData(req.userId, data);
  res.status(201).json(entry);
});

router.delete('/:id', (req, res) => {
  const data = db.getUserData(req.userId);
  const before = data.dues.length;
  data.dues = data.dues.filter(r => r.id !== req.params.id);
  if (data.dues.length === before) return res.status(404).json({ error: 'Entry not found.' });
  db.saveUserData(req.userId, data);
  res.status(204).end();
});

// Mark a due as paid: logs it as an expense, and rolls the date forward a month if recurring.
router.post('/:id/pay', (req, res) => {
  const data = db.getUserData(req.userId);
  const due = data.dues.find(r => r.id === req.params.id);
  if (!due) return res.status(404).json({ error: 'Entry not found.' });

  const expenseEntry = {
    id: crypto.randomUUID(),
    date: todayISO(),
    category: due.type === 'Loan' ? 'Loan EMI' : 'Fees',
    payee: due.name,
    amount: due.amount,
    note: 'Marked paid from Loans & Fees'
  };
  data.expenses.push(expenseEntry);

  if (due.recurring) {
    const next = new Date(due.dueDate + 'T00:00:00');
    next.setMonth(next.getMonth() + 1);
    due.dueDate = next.toISOString().slice(0, 10);
    due.lastReminded = null;
  } else {
    data.dues = data.dues.filter(r => r.id !== due.id);
  }

  db.saveUserData(req.userId, data);
  res.json({ due, expense: expenseEntry });
});

module.exports = router;
