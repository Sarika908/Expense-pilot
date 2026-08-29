const express = require('express');
const db = require('../db');
const { dueReminders } = require('../reminders/logic');

const router = express.Router();

router.get('/', (req, res) => {
  const data = db.getUserData(req.userId);
  res.json(dueReminders(data.dues));
});

module.exports = router;
