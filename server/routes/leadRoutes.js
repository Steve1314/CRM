const express = require('express');
const { createLead, getLeads, getLead, updateLead, assignLead, transferLead, transferToTeammate, lockLead, unlockLead, bulkTransferLeads, autoAssignLeads } = require('../controllers/leadController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const router = express.Router();

router.use(authMiddleware);

router.post('/create', roleMiddleware(['Admin', 'Sales']), createLead);
router.get('/', getLeads);
router.get('/:id', getLead);
router.put('/:id', updateLead);
router.post('/assign', roleMiddleware(['Admin']), assignLead);
router.post('/transfer', transferLead);
router.post('/transfer-teammate', roleMiddleware(['Admin', 'Sales']), transferToTeammate);
router.post('/bulk-transfer', bulkTransferLeads);
router.post('/auto-assign', roleMiddleware(['Admin']), autoAssignLeads);
router.post('/:id/lock', lockLead);
router.post('/:id/unlock', unlockLead);

module.exports = router;
