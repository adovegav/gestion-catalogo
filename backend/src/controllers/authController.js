const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { queryOne, execute } = require('../database/db');

/**
 * Authenticates a user and returns a signed JWT token.
 */
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      message: 'Debes ingresar correo electrónico y contraseña.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await queryOne(
    'SELECT id, name, email, password_hash, role FROM users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({
      message: 'Credenciales incorrectas. Verifica tu correo y contraseña.',
    });
  }

  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return res.json({
    message: 'Inicio de sesión exitoso.',
    token,
    user: payload,
  });
}

/**
 * Registers a new user account with default admin role for catalog management.
 */
async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({
      message: 'Nombre, correo electrónico y contraseña son obligatorios.',
    });
  }

  if (String(password).length < 6) {
    return res.status(400).json({
      message: 'La contraseña debe tener al menos 6 caracteres.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await queryOne(
    'SELECT id FROM users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );
  if (existing) {
    return res.status(409).json({
      message: 'Ya existe una cuenta registrada con ese correo electrónico.',
    });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);
  const result = await execute(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [String(name).trim(), normalizedEmail, passwordHash, 'admin']
  );

  const user = result.rows[0];
  const token = jwt.sign(user, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return res.status(201).json({
    message: 'Usuario registrado correctamente.',
    token,
    user,
  });
}

/**
 * Returns the currently authenticated user's profile.
 */
async function getProfile(req, res) {
  const user = await queryOne(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [req.user.id]
  );

  if (!user) {
    return res.status(404).json({ message: 'Usuario no encontrado.' });
  }

  return res.json({ user });
}

module.exports = {
  login,
  register,
  getProfile,
};
