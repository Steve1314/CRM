const QC = require('../models/QC');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const { createNotification } = require('../services/notificationService');

const updateQC = async (req, res) => {
  try {
    const { leadId, recording, missingFields, note, status } = req.body;
    
    let qc = await QC.findOne({ leadId });
    if (!qc) {
      qc = new QC({ leadId });
    }

    qc.recording = recording || qc.recording;
    qc.missingFields = missingFields || qc.missingFields;
    qc.note = note || qc.note;
    qc.status = status || qc.status;
    qc.verifiedBy = req.user.id;
    
    await qc.save();

    // Update lead status/stage based on QC status
    if (status === 'Approved') {
      await Lead.findByIdAndUpdate(leadId, { stage: 'Processing', status: 'QC Approved' });
    } else if (status === 'Rejected') {
      await Lead.findByIdAndUpdate(leadId, { status: 'QC Rejected' });
    } else if (status === 'Missing Info') {
      await Lead.findByIdAndUpdate(leadId, { status: 'Missing Info' });
    }

    // Trigger Notification for the assigned Sales Agent
    const updatedLead = await Lead.findById(leadId).populate('assignedTo', 'name');
    if (updatedLead && updatedLead.assignedTo && updatedLead.assignedTo._id.toString() !== req.user.id) {
      const io = req.app.get('io');
      if (io) {
        await createNotification(io, {
          recipient: updatedLead.assignedTo._id,
          sender: req.user.id,
          type: 'Lead',
          title: 'Lead Status Updated by QC',
          message: `Your lead "${updatedLead.name}" has been updated to "${status}" by the QC team.`,
          link: `/leads/${updatedLead._id}`
        });
      }
    }

    const log = new ActivityLog({
      leadId,
      action: `QC Updated: ${status}`,
      performedBy: req.user.id,
      details: { status, note }
    });
    await log.save();

    res.status(200).json(qc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getQCByLeadId = async (req, res) => {
  try {
    const { leadId } = req.params;
    const qc = await QC.findOne({ leadId }).populate('verifiedBy', 'name');
    res.status(200).json(qc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { updateQC, getQCByLeadId };
