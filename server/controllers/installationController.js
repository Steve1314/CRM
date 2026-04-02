const Installation = require('../models/Installation');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');

const getInstallation = async (req, res) => {
  try {
    const { leadId } = req.params;
    const installation = await Installation.findOne({ leadId });
    res.status(200).json(installation || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const scheduleInstallation = async (req, res) => {
  try {
    const { leadId, scheduleDate, technician } = req.body;
    
    let installation = await Installation.findOne({ leadId });
    if (!installation) {
      installation = new Installation({ leadId });
    }

    installation.scheduleDate = scheduleDate;
    installation.technician = technician;
    installation.status = 'Scheduled';
    
    await installation.save();

    await Lead.findByIdAndUpdate(leadId, { stage: 'Installation', status: 'Installation Scheduled' });

    const log = new ActivityLog({
      leadId,
      action: 'Installation Scheduled',
      performedBy: req.user.id,
      details: { scheduleDate, technician }
    });
    await log.save();

    res.status(200).json(installation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateInstallation = async (req, res) => {
  try {
    const { leadId, status, cancelReason, rescheduleReason } = req.body;
    
    const installation = await Installation.findOneAndUpdate(
      { leadId },
      { status, cancelReason, rescheduleReason },
      { new: true }
    );

    if (status === 'Installed') {
      await Lead.findByIdAndUpdate(leadId, { status: 'Installed', stage: 'Retention' });
    } else if (status === 'Cancelled') {
      await Lead.findByIdAndUpdate(leadId, { status: 'Cancelled' });
    }

    const log = new ActivityLog({
      leadId,
      action: `Installation Status: ${status}`,
      performedBy: req.user.id,
      details: { status, cancelReason, rescheduleReason }
    });
    await log.save();

    res.status(200).json(installation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { scheduleInstallation, updateInstallation, getInstallation };
