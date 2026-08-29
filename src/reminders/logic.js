function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function daysUntil(dateStr) {
  const due = new Date(dateStr + 'T00:00:00');
  const today = new Date(todayISO() + 'T00:00:00');
  return Math.round((due - today) / 86400000);
}

/**
 * Returns the subset of a user's tracked dues that are currently inside
 * their reminder window (or overdue by up to 2 days, so nothing silently
 * disappears the moment it's missed).
 */
function dueReminders(dues) {
  return dues
    .map(d => ({ ...d, daysLeft: daysUntil(d.dueDate) }))
    .filter(d => d.daysLeft <= d.reminderDays && d.daysLeft >= -2)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

module.exports = { todayISO, daysUntil, dueReminders };
