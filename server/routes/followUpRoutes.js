const express = require('express');
const { createFollowUp, getFollowUps } = require('../controllers/followUpController');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();

router.use(authMiddleware);
router.post('/', createFollowUp);
router.get('/:leadId', getFollowUps);

module.exports = router;
