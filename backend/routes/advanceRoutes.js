const express = require('express');
const {
  getAdvances,
  createAdvance,
  updateAdvance,
  deleteAdvance,
} = require('../controllers/advanceController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/').get(protect, getAdvances).post(protect, createAdvance);
router.route('/:id').put(protect, updateAdvance).delete(protect, deleteAdvance);

module.exports = router;
