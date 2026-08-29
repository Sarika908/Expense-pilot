const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../db');
const { dueReminders, todayISO } = require('./logic');

function buildTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null; // email not configured — cron still runs, just skips sending
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

function renderEmail(user, reminders) {
  const rows = reminders.map(r => {
    const label = r.daysLeft < 0
      ? `${Math.abs(r.daysLeft)} day(s) overdue`
      : r.daysLeft === 0
        ? 'due today'
        : `due in ${r.daysLeft} day(s)`;
    return `- ${r.name} (${r.type}): ₹${r.amount.toLocaleString('en-IN')} — ${label} [${r.dueDate}]`;
  }).join('\n');

  return {
    subject: `Expense Pilot: ${reminders.length} payment${reminders.length > 1 ? 's' : ''} coming up`,
    text: `Hi ${user.name},\n\nHere's what's coming up on your Expense Pilot passbook:\n\n${rows}\n\n— Expense Pilot`
  };
}

async function runReminderCheck() {
  const transport = buildTransport();
  const allUsers = db.getAllUsersData();
  const today = todayISO();

  for (const { user, data } of allUsers) {
    const reminders = dueReminders(data.dues).filter(r => r.lastReminded !== today);
    if (reminders.length === 0) continue;

    console.log(`[reminders] ${reminders.length} due item(s) for ${user.email}`);

    if (transport) {
      try {
        const { subject, text } = renderEmail(user, reminders);
        await transport.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: user.email,
          subject,
          text
        });
        console.log(`[reminders] emailed ${user.email}`);
      } catch (err) {
        console.error(`[reminders] failed to email ${user.email}:`, err.message);
      }
    }

    // Mark reminded (whether or not email is configured) so the in-app
    // banner logic and this cron stay in sync on "already told them today".
    reminders.forEach(r => {
      const due = data.dues.find(d => d.id === r.id);
      if (due) due.lastReminded = today;
    });
    db.saveUserData(user.id, data);
  }
}

function startReminderCron() {
  const schedule = process.env.REMINDER_CRON || '0 8 * * *';
  cron.schedule(schedule, () => {
    runReminderCheck().catch(err => console.error('[reminders] check failed:', err));
  });
  console.log(`[reminders] cron scheduled: "${schedule}"`);
}

module.exports = { startReminderCron, runReminderCheck };
