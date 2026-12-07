const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', asyncHandler(listCategories));
router.get('/:id', asyncHandler(getCategoryById));
router.post('/', authorizeRoles('admin'), asyncHandler(createCategory));
router.put('/:id', authorizeRoles('admin'), asyncHandler(updateCategory));
router.delete('/:id', authorizeRoles('admin'), asyncHandler(deleteCategory));

module.exports = router;
