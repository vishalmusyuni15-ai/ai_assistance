const express = require('express');
const router = express.Router();
const { saveDetection, getVisionHistory } = require('../controllers/visionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, saveDetection);
router.get('/history', protect, getVisionHistory);

module.exports = router;
