const express = require('express');
const router = express.Router();
const Proposal = require('../models/Proposal');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { createNotification } = require('../services/notificationService');
const User = require('../models/User');

router.use(authMiddleware);

// Create a new proposal
router.post('/', roleMiddleware(['Sales', 'Admin']), async (req, res) => {
  try {
    const proposal = new Proposal({
      ...req.body,
      salesPerson: req.user.id
    });
    await proposal.save();
    res.status(201).json(proposal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all proposals (Sales sees their own, Support/Admin sees all)
router.get('/', async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Sales') {
      query.salesPerson = req.user.id;
    } else if (req.user.role === 'Support') {
      query.status = { $ne: 'Draft' };
    }
    const proposals = await Proposal.find(query)
      .populate('salesPerson', 'name email')
      .populate('supportPerson', 'name email')
      .sort({ updatedAt: -1 });
    res.json(proposals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single proposal
router.get('/:id', async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id)
      .populate('salesPerson', 'name email')
      .populate('supportPerson', 'name email');
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });
    res.json(proposal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update proposal (Sales can update Draft, Support can update Pending Review)
router.put('/:id', async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    // Permissions check
    if (req.user.role === 'Sales' && proposal.status !== 'Draft' && proposal.status !== 'Rejected') {
      return res.status(403).json({ message: 'Sales can only edit Draft or Rejected proposals' });
    }

    Object.assign(proposal, req.body);
    if (req.user.role === 'Support') {
      proposal.supportPerson = req.user.id;
    }

    await proposal.save();

    // Trigger Notification for Status Change
    if (req.body.status && req.body.status !== 'Draft') {
      const io = req.app.get('io');
      if (io) {
        await createNotification(io, {
          recipient: proposal.salesPerson,
          sender: req.user.id,
          type: 'Proposal',
          title: `Proposal ${req.body.status}`,
          message: `Your proposal for ${proposal.clientName} has been ${req.body.status.toLowerCase()}.`,
          link: `/proposals/${proposal._id}`
        });
      }
    }
    
    res.json(proposal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit for review
router.post('/:id/submit', roleMiddleware(['Sales']), async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });
    proposal.status = 'Pending Review';
    await proposal.save();

    // Notify Support/Admins about the new submission
    const io = req.app.get('io');
    if (io) {
      const admins = await User.find({ role: { $in: ['Admin', 'Support'] } });
      const notifications = admins.map(admin => createNotification(io, {
        recipient: admin._id,
        sender: req.user.id,
        type: 'Proposal',
        title: 'New Proposal for Review',
        message: `${req.user.name} submitted a new proposal for ${proposal.clientName}.`,
        link: `/proposals/${proposal._id}`
      }));
      await Promise.all(notifications);
    }

    res.json(proposal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete proposal (Only Sales can delete their own Drafts, Admin can delete any)
router.delete('/:id', async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    if (req.user.role === 'Sales') {
      if (proposal.salesPerson.toString() !== req.user.id) {
        return res.status(403).json({ message: 'You can only delete your own proposals' });
      }
      if (proposal.status !== 'Draft' && proposal.status !== 'Rejected') {
        return res.status(403).json({ message: 'You can only delete Draft or Rejected proposals' });
      }
    } else if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await Proposal.findByIdAndDelete(req.params.id);
    res.json({ message: 'Proposal deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
