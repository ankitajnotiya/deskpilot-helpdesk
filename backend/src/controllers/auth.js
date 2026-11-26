const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await query('SELECT 1 FROM users WHERE email=$1', [email]);
  if (exists.rowCount) throw new ApiError(409, 'Email is already registered');
  // Role is always "user" here — admins are created via seed/DB only (prevents privilege escalation).
  const { rows } = await query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,'user') RETURNING id,name,email,role`,
    [name, email, await bcrypt.hash(password, 10)]
  );
  res.status(201).json({ user: rows[0], token: sign(rows[0]) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await query('SELECT * FROM users WHERE email=$1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new ApiError(401, 'Invalid email or password');
  res.json({ user: publicUser(user), token: sign(user) });
});

exports.me = (req, res) => res.json({ user: req.user });
