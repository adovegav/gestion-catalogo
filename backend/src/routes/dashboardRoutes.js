const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { getDashboardStats } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateToken, asyncHandler(getDashboardStats));

module.exports = router;
