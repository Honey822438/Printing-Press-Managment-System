const express = require('express');
const {
  getCashbook,
  createCashbookEntry,
  updateCashbookEntry,
  deleteCashbookEntry,
} = require('../controllers/cashbookController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/').get(protect, getCashbook).post(protect, createCashbookEntry);
router.route('/:id').put(protect, updateCashbookEntry).delete(protect, deleteCashbookEntry);

module.exports = router;
