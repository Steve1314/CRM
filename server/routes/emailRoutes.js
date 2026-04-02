const express = require('express');
const router = express.Router();
const EmailTemplate = require('../models/EmailTemplate');
const EmailConfig = require('../models/EmailConfig');
const Proposal = require('../models/Proposal');
const Confirmation = require('../models/Confirmation');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { createNotification } = require('../services/notificationService');
const nodemailer = require('nodemailer');

router.use(authMiddleware);

// --- Templates ---
router.get('/templates', async (req, res) => {
  try {
    const templates = await EmailTemplate.find();
    res.json(templates);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/templates', roleMiddleware(['Admin', 'Support']), async (req, res) => {
  try {
    const template = new EmailTemplate(req.body);
    await template.save();
    res.status(201).json(template);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/templates/:id', roleMiddleware(['Admin', 'Support']), async (req, res) => {
  try {
    const template = await EmailTemplate.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(template);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Config ---
router.get('/config', roleMiddleware(['Admin', 'Support']), async (req, res) => {
  try {
    const configs = await EmailConfig.find();
    // For Support, hide the full auth credentials to maintain security
    if (req.user.role === 'Support') {
      const sanitized = configs.map(c => ({
        _id: c._id,
        host: c.host,
        port: c.port,
        secure: c.secure,
        auth: { user: c.auth.user }, // Only send the user email
        isDefault: c.isDefault
      }));
      return res.json(sanitized);
    }
    res.json(configs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/config', roleMiddleware(['Admin']), async (req, res) => {
  try {
    // If setting as default, unset others
    if (req.body.isDefault) {
      await EmailConfig.updateMany({}, { isDefault: false });
    }
    
    // Remove _id from body if it's there to avoid duplicate key error if we want a fresh insert,
    // though usually we should use PUT for updates.
    const { _id, ...cleanData } = req.body;
    const config = new EmailConfig(cleanData);
    await config.save();
    res.status(201).json(config);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/config/:id', roleMiddleware(['Admin']), async (req, res) => {
  try {
    if (req.body.isDefault) {
      await EmailConfig.updateMany({}, { isDefault: false });
    }
    const config = await EmailConfig.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(config);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/config/:id', roleMiddleware(['Admin']), async (req, res) => {
  try {
    await EmailConfig.findByIdAndDelete(req.params.id);
    res.json({ message: 'Configuration deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Preview Proposal ---
router.post('/preview-proposal/:proposalId', roleMiddleware(['Support', 'Admin']), async (req, res) => {
  try {
    const { templateId, placeholderValues = {} } = req.body;
    
    const proposal = await Proposal.findById(req.params.proposalId).populate('salesPerson');
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    const template = await EmailTemplate.findById(templateId);
    if (!template) return res.status(404).json({ message: 'Template not found' });

    const autoFill = {
      clientName: proposal.clientName,
      amount: String(proposal.totalAmount || 0),
      currency: proposal.currency,
      salesPerson: proposal.salesPerson?.name || '',
      details: proposal.details,
      address: [proposal.address, proposal.city, proposal.state, proposal.zipCode].filter(Boolean).join(', '),
    };
    const merged = { ...autoFill, ...placeholderValues };

    let html = template.body;
    Object.entries(merged).forEach(([k, v]) => {
      html = html.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
    });
    
    let subject = template.subject;
    Object.entries(merged).forEach(([k, v]) => {
      subject = subject.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
    });

    res.json({ subject, html });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Send Proposal ---
router.post('/send-proposal/:proposalId', roleMiddleware(['Support', 'Admin']), async (req, res) => {
  try {
    const { templateId, fromEmail, placeholderValues = {}, customSubject, customHtml } = req.body;
    if (!fromEmail) return res.status(400).json({ message: 'From Email is required' });

    const proposal = await Proposal.findById(req.params.proposalId).populate('salesPerson');
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    // Find the specific configuration for the selected fromEmail, or fall back to default
    let config = await EmailConfig.findOne({ 'auth.user': fromEmail });
    if (!config) {
      config = await EmailConfig.findOne({ isDefault: true });
    }
    if (!config) return res.status(400).json({ message: 'Email configuration not found for ' + fromEmail });

    let subject = customSubject;
    let html = customHtml;

    // If custom content isn't passed, fall back to compiling the template here
    if (!subject || !html) {
      if (!templateId) return res.status(400).json({ message: 'Either a template or custom email content is required' });
      
      const template = await EmailTemplate.findById(templateId);
      if (!template) return res.status(404).json({ message: 'Template not found' });

      // Merge: user-supplied values take priority; fall back to proposal fields
      const autoFill = {
        clientName: proposal.clientName,
        amount: String(proposal.totalAmount || 0),
        currency: proposal.currency,
        salesPerson: proposal.salesPerson?.name || '',
        details: proposal.details,
        address: [proposal.address, proposal.city, proposal.state, proposal.zipCode].filter(Boolean).join(', '),
      };
      const merged = { ...autoFill, ...placeholderValues };

      html = template.body;
      Object.entries(merged).forEach(([k, v]) => {
        html = html.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
      });
      subject = template.subject;
      Object.entries(merged).forEach(([k, v]) => {
        subject = subject.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
      });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.auth.user,
        pass: config.auth.pass
      }
    });

    await transporter.sendMail({
      from: fromEmail,
      to: proposal.clientEmail,
      subject: subject,
      html: html
    });

    proposal.status = 'Sent';
    proposal.supportPerson = req.user.id;
    await proposal.save();

    // Notify Sales Person
    const io = req.app.get('io');
    if (io) {
      await createNotification(io, {
        recipient: proposal.salesPerson._id,
        sender: req.user.id,
        type: 'Proposal',
        title: 'Proposal Sent to Client',
        message: `The proposal for ${proposal.clientName} has been emailed successfully.`,
        link: `/proposals/${proposal._id}`
      });
    }

    res.json({ message: 'Proposal sent successfully' });
  } catch (err) {
    console.error('Email sending error:', err);
    res.status(500).json({ message: 'Failed to send email: ' + err.message });
  }
});

// --- Preview Confirmation ---
router.post('/preview-confirmation/:confirmationId', roleMiddleware(['Support', 'Admin']), async (req, res) => {
  try {
    const { templateId, placeholderValues = {} } = req.body;

    const confirmation = await Confirmation.findById(req.params.confirmationId).populate('salesPerson');
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });

    const template = await EmailTemplate.findById(templateId);
    if (!template) return res.status(404).json({ message: 'Template not found' });

    const autoFill = {
      clientName: confirmation.clientName,
      amount: String(confirmation.totalAmount || 0),
      currency: confirmation.currency,
      salesPerson: confirmation.salesPerson?.name || '',
      details: confirmation.details,
      address: [confirmation.address, confirmation.city, confirmation.state, confirmation.zipCode].filter(Boolean).join(', '),
    };
    const merged = { ...autoFill, ...placeholderValues };

    let html = template.body;
    Object.entries(merged).forEach(([k, v]) => {
      html = html.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
    });
    
    let subject = template.subject;
    Object.entries(merged).forEach(([k, v]) => {
      subject = subject.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
    });

    res.json({ subject, html });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Send Confirmation ---
router.post('/send-confirmation/:confirmationId', roleMiddleware(['Support', 'Admin']), async (req, res) => {
  try {
    const { templateId, fromEmail, placeholderValues = {}, customSubject, customHtml } = req.body;
    if (!fromEmail) return res.status(400).json({ message: 'From Email is required' });

    const confirmation = await Confirmation.findById(req.params.confirmationId).populate('salesPerson');
    if (!confirmation) return res.status(404).json({ message: 'Confirmation not found' });

    let config = await EmailConfig.findOne({ 'auth.user': fromEmail });
    if (!config) config = await EmailConfig.findOne({ isDefault: true });
    if (!config) return res.status(400).json({ message: 'Email configuration not found' });

    let subject = customSubject;
    let html = customHtml;

    // If custom content isn't passed, fall back to compiling the template here
    if (!subject || !html) {
      if (!templateId) return res.status(400).json({ message: 'Either a template or custom email content is required' });
      
      const template = await EmailTemplate.findById(templateId);
      if (!template) return res.status(404).json({ message: 'Template not found' });

      const autoFill = {
        clientName: confirmation.clientName,
        amount: String(confirmation.totalAmount || 0),
        currency: confirmation.currency,
        salesPerson: confirmation.salesPerson?.name || '',
        details: confirmation.details,
        address: [confirmation.address, confirmation.city, confirmation.state, confirmation.zipCode].filter(Boolean).join(', '),
      };
      const merged = { ...autoFill, ...placeholderValues };

      html = template.body;
      Object.entries(merged).forEach(([k, v]) => {
        html = html.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
      });
      subject = template.subject;
      Object.entries(merged).forEach(([k, v]) => {
        subject = subject.replace(new RegExp(`{{${k}}}`, 'gi'), v || '');
      });
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.auth.user, pass: config.auth.pass }
    });

    await transporter.sendMail({
      from: fromEmail,
      to: confirmation.clientEmail,
      subject: subject,
      html: html
    });

    confirmation.status = 'Sent';
    confirmation.supportPerson = req.user.id;
    await confirmation.save();

    const io = req.app.get('io');
    if (io) {
      await createNotification(io, {
        recipient: confirmation.salesPerson._id,
        sender: req.user.id,
        type: 'Proposal',
        title: 'Confirmation Sent to Client',
        message: `The confirmation for ${confirmation.clientName} has been emailed successfully.`,
        link: `/confirmations/${confirmation._id}`
      });
    }

    res.json({ message: 'Confirmation sent successfully' });
  } catch (err) {
    console.error('Email sending error:', err);
    res.status(500).json({ message: 'Failed to send email: ' + err.message });
  }
});

module.exports = router;
