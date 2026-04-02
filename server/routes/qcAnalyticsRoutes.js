const express = require('express');
const router = express.Router();
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const Lead = require('../models/Lead');
const QC = require('../models/QC');
const authMiddleware = require('../middleware/authMiddleware');

const CALLIQ_API_BASE = 'https://audio-analyzer-suite--vivu6164.replit.app/api/calliq';

router.use(authMiddleware);

// ─────────────────────────────────────────────────────────────────────────────
// 1. Transcribe & Analyze a Recording → Save full report to MongoDB
//    POST /api/qc-analytics/analyze-recording/:leadId
// ─────────────────────────────────────────────────────────────────────────────
router.post('/analyze-recording/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;
    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Pick the most recently uploaded recording
    const recordings = lead.recordings || [];
    const latestRec = recordings.length > 0
      ? recordings[recordings.length - 1]
      : lead.recording
        ? { url: lead.recording }
        : null;

    if (!latestRec) {
      return res.status(404).json({ message: 'No recording found for this lead' });
    }

    const filePath = path.join(process.cwd(), latestRec.url);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Recording file missing on disk' });
    }

    // ── Step 1: Transcribe ───────────────────────────────────────────────────
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(filePath));

    console.log('[CallIQ] Sending audio to /transcribe …');
    const transcribeRes = await axios.post(
      `${CALLIQ_API_BASE}/transcribe`,
      formData,
      {
        headers: { ...formData.getHeaders() },
        timeout: 600000, // 10 min – large files can be slow
      }
    );

    const transcript = transcribeRes.data?.transcript;
    if (!transcript) {
      throw new Error('Transcription returned empty result');
    }
    console.log('[CallIQ] Transcription done, length =', transcript.length);

    // ── Step 2: Analyze the transcript ──────────────────────────────────────
    console.log('[CallIQ] Sending transcript to /analyze …');
    const analyzeRes = await axios.post(
      `${CALLIQ_API_BASE}/analyze`,
      { transcript },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 120000, // 2 min
      }
    );

    const analysis = analyzeRes.data;
    if (!analysis) {
      throw new Error('Analysis returned empty result');
    }
    console.log('[CallIQ] Analysis done. QCScore =', analysis.QCScore);

    // ── Step 3: Persist to MongoDB ───────────────────────────────────────────
    let qc = await QC.findOne({ leadId });
    if (!qc) {
      qc = new QC({ leadId, status: 'Pending' });
    }

    qc.aiAnalysis = {
      ...analysis,              // full structured report from CallIQ
      transcript,               // raw transcript text
      analyzedAt: new Date(),
    };

    await qc.save();
    console.log('[CallIQ] Analysis saved to DB for leadId =', leadId);

    res.json(qc);
  } catch (error) {
    console.error('[CallIQ] analyze-recording error:', error.response?.data || error.message);
    res.status(500).json({
      message: error.response?.data?.message || error.message,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Analyze Combined Transcripts for Multiple Recordings
//    POST /api/qc-analytics/analyze-combined/:leadId
//    Body: { labels?: string[] }  – optional custom labels per recording
// ─────────────────────────────────────────────────────────────────────────────
router.post('/analyze-combined/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;
    const { labels = [], recordingIds = [] } = req.body;

    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    let recordings = lead.recordings || [];
    
    // Filter recordings if specific IDs were provided
    if (recordingIds.length > 0) {
      recordings = recordings.filter(rec => recordingIds.includes(rec._id.toString()));
    }

    if (recordings.length === 0) {
      return res.status(400).json({ message: 'No recordings found for this lead matching the criteria' });
    }

    // ── Step 1: Transcribe every recording ──────────────────────────────────
    const transcripts = [];
    for (let i = 0; i < recordings.length; i++) {
      const rec = recordings[i];
      const filePath = path.join(process.cwd(), rec.url);

      if (!fs.existsSync(filePath)) {
        console.warn(`[CallIQ] Skipping missing file: ${filePath}`);
        continue;
      }

      const formData = new FormData();
      formData.append('audio', fs.createReadStream(filePath));

      console.log(`[CallIQ] Transcribing recording ${i + 1}/${recordings.length} …`);
      const tRes = await axios.post(`${CALLIQ_API_BASE}/transcribe`, formData, {
        headers: { ...formData.getHeaders() },
        timeout: 600000,
      });

      const text = tRes.data?.transcript;
      if (text) {
        transcripts.push({
          label: labels[i] || (i === 0 && recordingIds.length === 0 ? 'Sale Recording' : `Recording #${i + 1}`),
          text,
        });
      }
    }

    if (transcripts.length === 0) {
      return res.status(400).json({ message: 'All recording files missing from disk' });
    }

    // ── Step 2: Combined analysis ────────────────────────────────────────────
    console.log(`[CallIQ] Sending ${transcripts.length} transcripts to /analyze-combined …`);
    const combinedRes = await axios.post(
      `${CALLIQ_API_BASE}/analyze-combined`,
      { transcripts },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 180000,
      }
    );

    const combinedAnalysis = combinedRes.data;

    // ── Step 3: Persist to MongoDB ───────────────────────────────────────────
    let qc = await QC.findOne({ leadId });
    if (!qc) {
      qc = new QC({ leadId, status: 'Pending' });
    }

    qc.aiAnalysis = {
      ...qc.aiAnalysis,          // keep any previous single-call analysis fields
      combinedAnalysis,          // nested combined report
      transcripts,               // all transcripts with labels
      analyzedAt: new Date(),
    };

    await qc.save();
    console.log('[CallIQ] Combined analysis saved to DB for leadId =', leadId);

    res.json(qc);
  } catch (error) {
    console.error('[CallIQ] analyze-combined error:', error.response?.data || error.message);
    res.status(500).json({
      message: error.response?.data?.message || error.message,
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. GET stored analysis from MongoDB (no re-analysis)
//    GET /api/qc-analytics/report/:leadId
// ─────────────────────────────────────────────────────────────────────────────
router.get('/report/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;
    const qc = await QC.findOne({ leadId });

    if (!qc || !qc.aiAnalysis) {
      return res.status(404).json({ message: 'No AI analysis found for this lead' });
    }

    res.json(qc);
  } catch (error) {
    console.error('[CallIQ] report fetch error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Transcribe only (no analysis) — utility endpoint
//    POST /api/qc-analytics/transcribe/:leadId
// ─────────────────────────────────────────────────────────────────────────────
router.post('/transcribe/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;
    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const recordings = lead.recordings || [];
    const latestRec = recordings.length > 0
      ? recordings[recordings.length - 1]
      : lead.recording
        ? { url: lead.recording }
        : null;

    if (!latestRec) {
      return res.status(404).json({ message: 'No recording found for this lead' });
    }

    const filePath = path.join(process.cwd(), latestRec.url);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Recording file missing on disk' });
    }

    const formData = new FormData();
    formData.append('audio', fs.createReadStream(filePath));

    const tRes = await axios.post(`${CALLIQ_API_BASE}/transcribe`, formData, {
      headers: { ...formData.getHeaders() },
      timeout: 600000,
    });

    const transcript = tRes.data?.transcript;
    if (!transcript) {
      throw new Error('Transcription returned empty result');
    }

    // Optionally persist just the transcript to QC
    let qc = await QC.findOne({ leadId });
    if (!qc) {
      qc = new QC({ leadId, status: 'Pending' });
    }
    qc.aiAnalysis = {
      ...qc.aiAnalysis,
      transcript,
      analyzedAt: new Date(),
    };
    await qc.save();

    res.json({ transcript, qc });
  } catch (error) {
    console.error('[CallIQ] transcribe error:', error.response?.data || error.message);
    res.status(500).json({ message: error.response?.data?.message || error.message });
  }
});

module.exports = router;
