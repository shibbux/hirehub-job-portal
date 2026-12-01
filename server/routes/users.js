const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const { protect, candidateOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/saved — candidate's saved jobs
router.get('/saved', protect, candidateOnly, async (req, res, next) => {
  try {
    await req.user.populate('savedJobs');
    res.json(req.user.savedJobs);
  } catch (err) {
    next(err);
  }
});

// POST /api/users/saved/:jobId — save a job
router.post('/saved/:jobId', protect, candidateOnly, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (!req.user.savedJobs.some((id) => id.toString() === job._id.toString())) {
      req.user.savedJobs.push(job._id);
      await req.user.save();
    }
    res.json({ savedJobs: req.user.savedJobs });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/saved/:jobId — unsave a job
router.delete('/saved/:jobId', protect, candidateOnly, async (req, res, next) => {
  try {
    req.user.savedJobs = req.user.savedJobs.filter(
      (id) => id.toString() !== req.params.jobId
    );
    await req.user.save();
    res.json({ savedJobs: req.user.savedJobs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
