const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const { createNotification, createNotificationForRole } = require('../services/notificationService');
const User = require('../models/User');

const createLead = async (req, res) => {
  try {
    const leadData = {
      ...req.body,
      createdBy: req.user.id,
      stage: 'Sales',
      status: 'New'
    };
    if (req.user.role === 'Sales') {
      leadData.assignedTo = req.user.id;
    }
    const lead = new Lead(leadData);
    await lead.save();

    const io = req.app.get('io');
    if (io) io.emit('lead_created', lead);

    const log = new ActivityLog({
      leadId: lead._id,
      action: 'Lead Created',
      performedBy: req.user.id,
      details: { name: lead.name }
    });
    await log.save();

    res.status(201).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLeads = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Sales') {
      // Sales: see leads assigned to them OR created by them
      query = {
        $or: [
          { assignedTo: req.user.id },
          { createdBy: req.user.id }
        ]
      };
    } else if (req.user.role === 'Support') {
      query = { stage: { $in: ['Support', 'Processing', 'Installation', 'Retention'] } };
    } else if (req.user.role === 'Processing') {
      query = { stage: 'Processing' };
    } else if (req.user.role === 'Installation') {
      query = { stage: 'Installation' };
    }
    // Admin sees all

    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .populate('lockedBy', 'name');
    res.status(200).json(leads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findById(id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .populate('lockedBy', 'name')
      .populate('recordings.uploadedBy', 'name');
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    res.status(200).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findByIdAndUpdate(id, req.body, { new: true });

    const log = new ActivityLog({
      leadId: id,
      action: 'Lead Updated',
      performedBy: req.user.id,
      details: req.body
    });
    await log.save();

    // Notify assigned user if status/stage changed by someone else
    if (req.body.status || req.body.stage) {
      if (lead.assignedTo && lead.assignedTo.toString() !== req.user.id) {
        const io = req.app.get('io');
        if (io) {
          await createNotification(io, {
            recipient: lead.assignedTo,
            sender: req.user.id,
            type: 'Lead',
            title: 'Lead Progress Update',
            message: `Lead "${lead.name}" has been updated to "${lead.status}" / "${lead.stage}".`,
            link: `/leads/${lead._id}`
          });
        }
      }
    }

    const io = req.app.get('io');
    if (io) io.emit('lead_updated', lead);
    res.status(200).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const assignLead = async (req, res) => {
  try {
    const { leadId, userId } = req.body;
    const lead = await Lead.findByIdAndUpdate(leadId, { assignedTo: userId }, { new: true });

    const log = new ActivityLog({
      leadId,
      action: 'Lead Assigned',
      performedBy: req.user.id,
      details: { assignedTo: userId }
    });
    await log.save();

    // Trigger Notification
    const io = req.app.get('io');
    if (io) {
      await createNotification(io, {
        recipient: userId,
        sender: req.user.id,
        type: 'Lead',
        title: 'New Lead Assigned',
        message: `You have been assigned a new lead: ${lead.name}`,
        link: `/leads/${lead._id}`
      });
      io.emit('lead_updated', lead);
    }
    res.status(200).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const transferLead = async (req, res) => {
  try {
    const { leadId, stage, status } = req.body;
    const lead = await Lead.findByIdAndUpdate(leadId, { stage, status }, { new: true });

    const log = new ActivityLog({
      leadId,
      action: `Lead Transferred to ${stage}`,
      performedBy: req.user.id,
      details: { stage, status }
    });
    await log.save();
    const io = req.app.get('io');
    if (io) {
      if (stage === 'Support') {
        await createNotificationForRole(io, ['Support', 'Admin'], {
          sender: req.user.id,
          type: 'Lead',
          title: 'New Sale for QC',
          message: `New sale "${lead.name}" is pending Quality Control review.`,
          link: `/leads/${lead._id}`
        });
      }
      io.emit('lead_updated', lead);

      // Notify assigned user if stage/status changed by someone else
      if (lead.assignedTo && lead.assignedTo.toString() !== req.user.id) {
        await createNotification(io, {
          recipient: lead.assignedTo,
          sender: req.user.id,
          type: 'Lead',
          title: 'Lead Stage Transition',
          message: `Lead "${lead.name}" moved to "${stage}" with status "${status}".`,
          link: `/leads/${lead._id}`
        });
      }
    }
    res.status(200).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const transferToTeammate = async (req, res) => {
  try {
    const { leadId, targetUserId } = req.body;

    // Validate target user is a Sales role
    const User = require('../models/User');
    const targetUser = await User.findById(targetUserId);
    if (!targetUser || targetUser.role !== 'Sales') {
      return res.status(400).json({ message: 'Target user must have a Sales role' });
    }

    const lead = await Lead.findByIdAndUpdate(
      leadId,
      { assignedTo: targetUserId },
      { new: true }
    ).populate('assignedTo', 'name email');

    const log = new ActivityLog({
      leadId,
      action: `Lead Transferred to teammate: ${targetUser.name}`,
      performedBy: req.user.id,
      details: { assignedTo: targetUserId, teammateName: targetUser.name }
    });
    await log.save();

    // Trigger Notification
    const io = req.app.get('io');
    if (io) {
      await createNotification(io, {
        recipient: targetUserId,
        sender: req.user.id,
        type: 'Lead',
        title: 'Lead Transferred to You',
        message: `${req.user.name} transferred a lead to you: ${lead.name}`,
        link: `/leads/${lead._id}`
      });
      io.emit('lead_updated', lead);
    }
    res.status(200).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const lockLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lockUntil = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    const lead = await Lead.findByIdAndUpdate(id, {
      isLocked: true,
      lockedBy: req.user.id,
      lockUntil
    }, { new: true }).populate('lockedBy', 'name');
    const io = req.app.get('io');
    if (io) io.emit('lead_locked', lead);
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const unlockLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findByIdAndUpdate(id, {
      isLocked: false,
      lockedBy: null,
      lockUntil: null
    }, { new: true });
    const io = req.app.get('io');
    if (io) io.emit('lead_unlocked', lead);
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const bulkTransferLeads = async (req, res) => {
  try {
    const { leadIds, stage, status, assignedTo } = req.body;

    const updateData = {};
    if (stage) updateData.stage = stage;
    if (status) updateData.status = status;
    if (assignedTo) updateData.assignedTo = assignedTo;

    await Lead.updateMany(
      { _id: { $in: leadIds } },
      { $set: updateData }
    );

    // Log for each lead
    const logs = leadIds.map(id => ({
      leadId: id,
      action: assignedTo ? 'Bulk Reassigned' : `Bulk Transferred to ${stage}`,
      performedBy: req.user.id,
      details: { stage, status, assignedTo }
    }));
    await ActivityLog.insertMany(logs);

    const io = req.app.get('io');
    if (io) io.emit('bulk_lead_updated', { leadIds, stage, status, assignedTo });

    res.status(200).json({ message: `${leadIds.length} leads updated` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const autoAssignLeads = async (req, res) => {
  try {
    const unassignedLeads = await Lead.find({ assignedTo: null });
    const salesTeam = await User.find({ role: 'Sales' });

    if (!salesTeam.length) {
      return res.status(400).json({ message: 'No Sales employees found to assign leads to' });
    }

    if (!unassignedLeads.length) {
      return res.status(200).json({ message: 'No unassigned leads found' });
    }

    let assignedCount = 0;
    const updatePromises = unassignedLeads.map((lead, index) => {
      const assignedUser = salesTeam[index % salesTeam.length];
      assignedCount++;
      return Lead.findByIdAndUpdate(lead._id, { assignedTo: assignedUser._id });
    });

    await Promise.all(updatePromises);

    const io = req.app.get('io');
    if (io) io.emit('bulk_lead_updated', { type: 'auto-assign' });

    res.status(200).json({ message: `Successfully auto-assigned ${assignedCount} leads` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createLead, getLeads, getLead, updateLead, assignLead, transferLead, transferToTeammate, lockLead, unlockLead, bulkTransferLeads, autoAssignLeads };



