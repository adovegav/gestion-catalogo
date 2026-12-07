const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { login, register, getProfile } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', asyncHandler(login));
router.post('/register', asyncHandler(register));
router.get('/me', authenticateToken, asyncHandler(getProfile));

module.exports = router;
