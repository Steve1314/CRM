const Reminder = require('../models/Reminder');
const Lead = require('../models/Lead');
const EmailTemplate = require('../models/EmailTemplate');
const EmailConfig = require('../models/EmailConfig');
const nodemailer = require('nodemailer');
const { createNotification } = require('./notificationService');
const ActivityLog = require('../models/ActivityLog');

const pollReminders = async (io) => {
  try {
    const now = new Date();
    // Find reminders that are Pending and scheduled for now or earlier
    const dueReminders = await Reminder.find({
      status: 'Pending',
      scheduledTime: { $lte: now }
    }).populate('leadId').populate('templateId');

    for (const reminder of dueReminders) {
      await sendReminder(io, reminder);
    }
  } catch (error) {
    console.error('Reminder Poll Error:', error);
  }
};

const sendReminder = async (io, reminder) => {
  try {
    const lead = reminder.leadId;
    const template = reminder.templateId;
    const fromEmail = reminder.fromEmail;

    // 1. Get Email Config
    let config = await EmailConfig.findOne({ 'auth.user': fromEmail });
    if (!config) config = await EmailConfig.findOne({ isDefault: true });
    
    if (!config) {
      throw new Error('Email configuration not found');
    }

    // 2. Compile Template
    const placeholders = {
      clientName: lead.name,
      phone: lead.phone,
      email: lead.email,
      address: lead.address,
      // Add other common placeholders here or from lead data
      accountNumber: lead.accountNumber || '',
      orderNumber: lead.orderNumber || '',
      salesPerson: lead.assignedTo?.name || 'Spectrum Representative'
    };

    let html = template.body;
    let subject = template.subject;

    Object.entries(placeholders).forEach(([k, v]) => {
      const regex = new RegExp(`{{${k}}}`, 'gi');
      html = html.replace(regex, v || '');
      subject = subject.replace(regex, v || '');
    });

    // 3. Send Email
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.auth.user, pass: config.auth.pass }
    });

    await transporter.sendMail({
      from: fromEmail,
      to: lead.email,
      subject: subject,
      html: html
    });

    // 4. Update Status
    reminder.status = 'Sent';
    await reminder.save();

    // 5. Notify Support Person
    if (io) {
      await createNotification(io, {
        recipient: reminder.supportId,
        sender: null, // System notification
        type: 'Reminder',
        title: 'Reminder Sent Successfully',
        message: `Your scheduled reminder for ${lead.name} has been sent.`,
        link: `/leads/${lead._id}`
      });
    }

    // 6. Log Activity
    const log = new ActivityLog({
      leadId: lead._id,
      action: 'Automated Reminder Sent',
      performedBy: reminder.supportId,
      details: { templateName: template.name, scheduledTime: reminder.scheduledTime }
    });
    await log.save();

  } catch (error) {
    console.error(`Failed to send reminder ${reminder._id}:`, error);
    reminder.status = 'Failed';
    reminder.errorMessage = error.message;
    await reminder.save();

    // Notify of failure
    if (io) {
      await createNotification(io, {
        recipient: reminder.supportId,
        sender: null,
        type: 'Reminder',
        title: 'Reminder Failed',
        message: `Failed to send scheduled reminder for ${reminder.leadId?.name}: ${error.message}`,
        link: `/leads/${reminder.leadId?._id}`
      });
    }
  }
};

const startReminderScheduler = (io) => {
  console.log('Reminder Scheduler started (1 minute interval)');
  setInterval(() => pollReminders(io), 60000);
};

module.exports = { startReminderScheduler };
