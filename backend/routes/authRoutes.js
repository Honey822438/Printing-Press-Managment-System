const express = require('express');
const { signupAdmin, loginAdmin, getProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.post('/signup', signupAdmin);
router.post('/login', loginAdmin);
router.get('/profile', protect, getProfile);

module.exports = router;
