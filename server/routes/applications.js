const express = require('express');
const Application = require('../models/Application');
const Job = require('../models/Job');
const { protect, employerOnly, candidateOnly } = require('../middleware/auth');

const router = express.Router();
const STATUSES = ['Applied', 'Shortlisted', 'Rejected', 'Interview'];

// POST /api/applications — candidate applies to a job
router.post('/', protect, candidateOnly, async (req, res, next) => {
  try {
    const { jobId, coverNote } = req.body;
    if (!jobId) return res.status(400).json({ message: 'jobId is required' });

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const existing = await Application.findOne({ job: jobId, candidate: req.user._id });
    if (existing) {
      return res.status(400).json({ message: 'You have already applied to this job' });
    }

    try {
      const application = await Application.create({
        job: jobId,
        candidate: req.user._id,
        employer: job.postedBy,
        coverNote: coverNote || '',
      });
      const populated = await application.populate('job', 'title company location type');
      return res.status(201).json(populated);
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'You have already applied to this job' });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/applications/my — candidate's own applications with live status
router.get('/my', protect, candidateOnly, async (req, res, next) => {
  try {
    const applications = await Application.find({ candidate: req.user._id })
      .sort({ createdAt: -1 })
      .populate('job', 'title company location type workMode');
    res.json(applications);
  } catch (err) {
    next(err);
  }
});

// GET /api/applications/job/:jobId — employer views applicants for own job
router.get('/job/:jobId', protect, employerOnly, async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only view applicants for your own jobs' });
    }
    const applications = await Application.find({ job: job._id })
      .sort({ createdAt: -1 })
      .populate('candidate', 'name email');
    res.json(applications);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/applications/:id — candidate withdraws their own application
router.delete('/:id', protect, candidateOnly, async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.candidate.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only withdraw your own applications' });
    }
    await application.deleteOne();
    res.json({ message: 'Application withdrawn', _id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// PUT /api/applications/:id/status — employer updates an application's status
router.put('/:id/status', protect, employerOnly, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${STATUSES.join(', ')}` });
    }
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.employer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update applications for your own jobs' });
    }
    application.status = status;
    await application.save();
    const populated = await application.populate('candidate', 'name email');
    res.json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
