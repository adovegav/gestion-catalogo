const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', asyncHandler(listProducts));
router.get('/:id', asyncHandler(getProductById));
router.post('/', authorizeRoles('admin'), asyncHandler(createProduct));
router.put('/:id', authorizeRoles('admin'), asyncHandler(updateProduct));
router.delete('/:id', authorizeRoles('admin'), asyncHandler(deleteProduct));

module.exports = router;
