const express = require('express');
const {
  getAttendance,
  createAttendance,
  updateAttendance,
  deleteAttendance,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/').get(protect, getAttendance).post(protect, createAttendance);
router.route('/:id').put(protect, updateAttendance).delete(protect, deleteAttendance);

module.exports = router;
