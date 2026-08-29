/*
 * Expense Pilot storage layer.
 *
 * Data lives as JSON files on disk under /backend/data — one users.json
 * (accounts) plus one file per user (their income/expenses/dues). This
 * keeps the backend dependency-free (no native database driver to compile),
 * which matters because this project is meant to run on a small personal
 * server or even someone's own PC. If you outgrow this, swap the functions
 * below for real database calls (Postgres, MongoDB, etc.) — every route
 * file only talks to this module, never to the filesystem directly.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(filePath, fallback) {
  ensureDataDir();
  if (!fs.existsSync(filePath)) return fallback;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return raw.trim() ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error(`Could not read ${filePath}:`, err.message);
    return fallback;
  }
}

function writeJSON(filePath, data) {
  ensureDataDir();
  // Write to a temp file then rename, so a crash mid-write can't corrupt the file.
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function userDataFile(userId) {
  return path.join(DATA_DIR, `user-${userId}.json`);
}

/* ---------------- Users ---------------- */
function getUsers() {
  return readJSON(USERS_FILE, []);
}
function saveUsers(users) {
  writeJSON(USERS_FILE, users);
}
function findUserByEmail(email) {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}
function findUserById(id) {
  return getUsers().find(u => u.id === id);
}
function createUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  writeJSON(userDataFile(user.id), { income: [], expenses: [], dues: [] });
  return user;
}

/* ---------------- Per-user app data ---------------- */
function getUserData(userId) {
  return readJSON(userDataFile(userId), { income: [], expenses: [], dues: [] });
}
function saveUserData(userId, data) {
  writeJSON(userDataFile(userId), data);
}

/* ---------------- All users' data (used by the reminder cron job) ---------------- */
function getAllUsersData() {
  return getUsers().map(u => ({ user: u, data: getUserData(u.id) }));
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  getUserData,
  saveUserData,
  getAllUsersData
};
