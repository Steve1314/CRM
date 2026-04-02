const FollowUp = require('../models/FollowUp');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');

const createFollowUp = async (req, res) => {
  try {
    const { leadId, note, nextFollowUp } = req.body;
    
    const fu = new FollowUp({ leadId, note, nextFollowUp, createdBy: req.user.id });
    await fu.save();

    await Lead.findByIdAndUpdate(leadId, { status: 'Follow-up' });

    const log = new ActivityLog({ leadId, action: 'Follow-up Added', performedBy: req.user.id, details: { note, nextFollowUp } });
    await log.save();

    res.status(201).json(fu);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getFollowUps = async (req, res) => {
  try {
    const { leadId } = req.params;
    const followUps = await FollowUp.find({ leadId }).populate('createdBy', 'name role').sort({ createdAt: -1 });
    res.json(followUps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createFollowUp, getFollowUps };
