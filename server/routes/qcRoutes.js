const express = require('express');
const { updateQC, getQCByLeadId } = require('../controllers/qcController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const router = express.Router();

router.use(authMiddleware);

router.post('/update', roleMiddleware(['Admin', 'Support']), updateQC);
router.get('/:leadId', getQCByLeadId);

module.exports = router;
