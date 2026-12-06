const express = require('express');
const router = express.Router();
const {
  getProducts,
  getCategories,
  compareProducts,
  getEcoRubric,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Public routes (static paths must come before /:id)
router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/compare', compareProducts);
router.get('/eco-rubric', getEcoRubric);
router.get('/:id', getProductById);

// Admin-only product management routes
router.post('/', protect, adminOnly, createProduct);
router.put('/:id', protect, adminOnly, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

module.exports = router;
