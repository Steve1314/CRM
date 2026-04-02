const express = require('express');
const router = express.Router();
const Confirmation = require('../models/Confirmation');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { createNotification } = require('../services/notificationService');
const User = require('../models/User');

router.use(authMiddleware);

// Create a new confirmation
router.post('/', roleMiddleware(['Sales', 'Admin']), async (req, res) => {
  try {
    const confirmation = new Confirmation({
      ...req.body,
      salesPerson: req.user.id
    });
    await confirmation.save();
    res.status(201).json(confirmation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all confirmations (Sales sees their own, Support/Admin sees all)
router.get('/', async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Sales') {
      query.salesPerson = req.user.id;
    } else if (req.user.role === 'Support') {
      query.status = { $ne: 'Draft' };
    }
    const confirmations = await Confirmation.find(query)
      .populate('salesPerson', 'name email')
      .populate('supportPerson', 'name email')
      .sort({ updatedAt: -1 });
    res.json(confirmations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single confirmation
router.get('/:id', async (req, res) => {
  try {
    const confirmation = await Confirmation.findById(req.params.id)
      .populate('salesPerson', 'name email')
      .populate('supportPerson', 'name email');
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });
    res.json(confirmation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update confirmation (Sales can update Draft, Support can update Pending Review)
router.put('/:id', async (req, res) => {
  try {
    const confirmation = await Confirmation.findById(req.params.id);
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });

    // Permissions check
    if (req.user.role === 'Sales' && confirmation.status !== 'Draft' && confirmation.status !== 'Rejected') {
      return res.status(403).json({ message: 'Sales can only edit Draft or Rejected confirmations' });
    }

    Object.assign(confirmation, req.body);
    if (req.user.role === 'Support') {
      confirmation.supportPerson = req.user.id;
    }

    await confirmation.save();

    // Trigger Notification for Status Change
    if (req.body.status && req.body.status !== 'Draft') {
      const io = req.app.get('io');
      if (io) {
        await createNotification(io, {
          recipient: confirmation.salesPerson,
          sender: req.user.id,
          type: 'Proposal', // Reusing 'Proposal' type for notifications or we could add 'Confirmation'
          title: `Confirmation ${req.body.status}`,
          message: `Your confirmation for ${confirmation.clientName} has been ${req.body.status.toLowerCase()}.`,
          link: `/confirmations/${confirmation._id}`
        });
      }
    }
    
    res.json(confirmation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit for review
router.post('/:id/submit', roleMiddleware(['Sales']), async (req, res) => {
  try {
    const confirmation = await Confirmation.findById(req.params.id);
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });
    confirmation.status = 'Pending Review';
    await confirmation.save();

    // Notify Support/Admins about the new submission
    const io = req.app.get('io');
    if (io) {
      const admins = await User.find({ role: { $in: ['Admin', 'Support'] } });
      const notifications = admins.map(admin => createNotification(io, {
        recipient: admin._id,
        sender: req.user.id,
        type: 'Proposal',
        title: 'New Confirmation for Review',
        message: `${req.user.name} submitted a new confirmation for ${confirmation.clientName}.`,
        link: `/confirmations/${confirmation._id}`
      }));
      await Promise.all(notifications);
    }

    res.json(confirmation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete confirmation (Only Sales can delete their own Drafts, Admin can delete any)
router.delete('/:id', async (req, res) => {
  try {
    const confirmation = await Confirmation.findById(req.params.id);
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });

    if (req.user.role === 'Sales') {
      if (confirmation.salesPerson.toString() !== req.user.id) {
        return res.status(403).json({ message: 'You can only delete your own confirmations' });
      }
      if (confirmation.status !== 'Draft' && confirmation.status !== 'Rejected') {
        return res.status(403).json({ message: 'You can only delete Draft or Rejected confirmations' });
      }
    } else if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await Confirmation.findByIdAndDelete(req.params.id);
    res.json({ message: 'Confirmation deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
