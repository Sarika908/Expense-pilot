require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { requireAuth } = require('./src/auth');
const { startReminderCron, runReminderCheck } = require('./src/reminders/cron');

const authRoutes = require('./src/routes/auth');
const incomeRoutes = require('./src/routes/income');
const expenseRoutes = require('./src/routes/expenses');
const dueRoutes = require('./src/routes/dues');
const reminderRoutes = require('./src/routes/reminders');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/income', requireAuth, incomeRoutes);
app.use('/api/expenses', requireAuth, expenseRoutes);
app.use('/api/dues', requireAuth, dueRoutes);
app.use('/api/reminders', requireAuth, reminderRoutes);

// Manual trigger to test the email reminder job without waiting for the cron schedule.
app.post('/api/reminders/run-now', requireAuth, async (req, res) => {
  await runReminderCheck();
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Expense Pilot API running on http://localhost:${PORT}`);
  startReminderCron();
});
