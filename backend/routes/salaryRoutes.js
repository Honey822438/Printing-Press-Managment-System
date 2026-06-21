const express = require('express');
const {
  calculateSalary,
  calculateAndSaveSalaries,
  getSalaries,
  getSalaryById,
} = require('../controllers/salaryController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/').get(protect, getSalaries).post(protect, calculateSalary);
router.route('/calculate-all').post(protect, calculateAndSaveSalaries);
router.route('/:id').get(protect, getSalaryById);

module.exports = router;
