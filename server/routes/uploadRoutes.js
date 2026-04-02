const express = require('express');
const multer = require('multer');
const path = require('path');
const Lead = require('../models/Lead');
const authMiddleware = require('../middleware/authMiddleware');
const fs = require('fs');

const router = express.Router();

// Ensure uploads/recordings directory exists
const uploadDir = 'uploads/recordings';
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Determine target directory based on route
    const targetDir = req.originalUrl.includes('/document/') ? 'uploads/documents' : 'uploads/recordings';
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const prefix = req.originalUrl.includes('/document/') ? 'doc-' : 'recording-';
    cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (req.originalUrl.includes('/document/')) {
      const allowedExts = /pdf|jpg|jpeg|png|doc|docx|xls|xlsx|txt/;
      const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
      const mimetype = file.mimetype.startsWith('image/') || 
                       file.mimetype === 'application/pdf' || 
                       file.mimetype.includes('msword') || 
                       file.mimetype.includes('officedocument') ||
                       file.mimetype === 'text/plain';
      
      if (extname || mimetype) return cb(null, true);
      return cb(new Error('File type not allowed!'));
    } else {
      const allowedExts = /mp3|wav|m4a|ogg|aac|webm/;
      const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
      const mimetype = file.mimetype.startsWith('audio/') || file.mimetype === 'application/ogg';
      
      if (extname || mimetype) return cb(null, true);
      return cb(new Error('Only audio files are allowed!'));
    }
  }
});

router.post('/recording/:leadId', authMiddleware, upload.single('recording'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { leadId } = req.params;
    const recordingPath = `/uploads/recordings/${req.file.filename}`;

    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const newRecordingObj = {
      url: recordingPath,
      filename: req.file.originalname,
      uploadedAt: new Date(),
      uploadedBy: req.user.id
    };

    // Keep legacy single string updated for analytics compatibility, but primarily use 'recordings'
    lead.recording = recordingPath;
    
    if (!lead.recordings) lead.recordings = [];
    lead.recordings.push(newRecordingObj);

    // If the lead was previously marked as "Missing Info" or "QC Rejected", 
    // a new recording implies corrections have been made.
    if (lead.status === 'Missing Info' || lead.status === 'QC Rejected') {
      lead.status = 'QC Pending';
      lead.stage = 'Support'; // Ensure it's back in the QC queue
    }

    await lead.save();

    res.json({ message: 'Recording uploaded successfully', recording: recordingPath, lead });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/recording/:leadId/:recordingId', authMiddleware, async (req, res) => {
  try {
    const { leadId, recordingId } = req.params;
    
    const lead = await Lead.findById(leadId);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const recordingIndex = lead.recordings.findIndex(r => r._id.toString() === recordingId);
    if (recordingIndex === -1) {
      return res.status(404).json({ message: 'Recording not found' });
    }

    const recording = lead.recordings[recordingIndex];

    // Only allow deletion if user is the uploader, an Admin, or Support staff
    if (recording.uploadedBy?.toString() !== req.user.id && !['Admin', 'Support'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized to delete this recording' });
    }

    // Try deleting the physical file
    const fsPath = path.join(process.cwd(), recording.url);
    if (fs.existsSync(fsPath)) {
      fs.unlinkSync(fsPath);
    }

    // Remove from array
    lead.recordings.splice(recordingIndex, 1);
    
    // Update the legacy string if it was the one deleted
    if (lead.recording === recording.url) {
      lead.recording = lead.recordings.length > 0 ? lead.recordings[lead.recordings.length - 1].url : null;
    }

    await lead.save();

    res.json({ message: 'Recording deleted successfully', lead });
  } catch (error) {
    console.error('Delete recording error:', error);
    res.status(500).json({ message: error.message });
  }
});

router.post('/document/:leadId', authMiddleware, upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { leadId } = req.params;
    const documentPath = `/uploads/documents/${req.file.filename}`;

    const lead = await Lead.findById(leadId);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const newDocObj = {
      url: documentPath,
      filename: req.file.originalname,
      uploadedAt: new Date(),
      uploadedBy: req.user.id
    };

    if (!lead.documents) lead.documents = [];
    lead.documents.push(newDocObj);

    await lead.save();

    res.json({ message: 'Document uploaded successfully', document: documentPath, lead });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/document/:leadId/:documentId', authMiddleware, async (req, res) => {
  try {
    const { leadId, documentId } = req.params;
    
    const lead = await Lead.findById(leadId);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const docIndex = lead.documents.findIndex(d => d._id.toString() === documentId);
    if (docIndex === -1) return res.status(404).json({ message: 'Document not found' });

    const document = lead.documents[docIndex];

    // Check permissions
    if (document.uploadedBy?.toString() !== req.user.id && !['Admin', 'Support'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized to delete this document' });
    }

    // Try deleting physical file
    const fsPath = path.join(process.cwd(), document.url);
    if (fs.existsSync(fsPath)) fs.unlinkSync(fsPath);

    lead.documents.splice(docIndex, 1);
    await lead.save();

    res.json({ message: 'Document deleted successfully', lead });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
