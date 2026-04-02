const Reminder = require('../models/Reminder');

const createReminder = async (req, res) => {
  try {
    const { leadId, scheduledTime, templateId, fromEmail } = req.body;
    
    // Check if a pending reminder for the same lead and template already exists
    const existing = await Reminder.findOne({ 
      leadId, 
      templateId, 
      status: 'Pending' 
    });

    if (existing) {
      return res.status(400).json({ message: 'A pending reminder for this template already exists for this lead.' });
    }

    const reminder = new Reminder({
      leadId,
      supportId: req.user.id,
      scheduledTime,
      templateId,
      fromEmail,
      status: 'Pending'
    });

    await reminder.save();
    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLeadReminders = async (req, res) => {
  try {
    const { leadId } = req.params;
    const reminders = await Reminder.find({ leadId })
      .populate('templateId', 'name')
      .populate('supportId', 'name')
      .sort({ scheduledTime: -1 });
    res.json(reminders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const cancelReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const reminder = await Reminder.findById(id);
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    
    if (reminder.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending reminders can be cancelled' });
    }

    await Reminder.findByIdAndDelete(id);
    res.json({ message: 'Reminder cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createReminder, getLeadReminders, cancelReminder };
