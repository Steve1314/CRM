const express = require('express');
const { scheduleInstallation, updateInstallation, getInstallation } = require('../controllers/installationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const router = express.Router();

router.use(authMiddleware);

router.get('/get/:leadId', authMiddleware, getInstallation);
router.post('/schedule', roleMiddleware(['Admin', 'Processing', 'Support']), scheduleInstallation);
router.put('/update', roleMiddleware(['Admin', 'Installation', 'Support']), updateInstallation);

module.exports = router;
