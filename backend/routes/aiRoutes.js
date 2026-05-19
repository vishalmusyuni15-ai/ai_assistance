const express = require('express');
const router = express.Router();
const { processChat, getHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.post('/chat', protect, processChat);
router.get('/history', protect, getHistory);

module.exports = router;
