const express = require('express');
const router = express.Router();
const { createReminder, getLeadReminders, cancelReminder } = require('../controllers/reminderController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.post('/', roleMiddleware(['Support', 'Admin']), createReminder);
router.get('/lead/:leadId', getLeadReminders);
router.delete('/:id', roleMiddleware(['Support', 'Admin']), cancelReminder);

module.exports = router;
