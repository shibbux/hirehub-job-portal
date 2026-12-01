const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { protect, employerOnly } = require('../middleware/auth');

const router = express.Router();

// Escape user input before building a RegExp — raw input like "[" or "("
// made `new RegExp()` throw a SyntaxError, which surfaced as a 500.
const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/jobs — public list with keyword search, location & type filters, pagination
router.get('/', async (req, res, next) => {
  try {
    const { keyword = '', location = '', type = '', page = 1, limit = 9 } = req.query;
    const query = {};
    if (keyword) {
      const rx = new RegExp(escapeRegExp(keyword), 'i');
      query.$or = [{ title: rx }, { company: rx }, { description: rx }, { skills: rx }];
    }
    if (location) query.location = new RegExp(escapeRegExp(location), 'i');
    if (type) query.type = type;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 50);
    const total = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('postedBy', 'name company');

    res.json({
      jobs,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      total,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/mine — employer's own postings with a live applicantsCount per job
// (must be before /:id)
router.get('/mine', protect, employerOnly, async (req, res, next) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 }).lean();
    if (jobs.length > 0) {
      const counts = await Application.aggregate([
        { $match: { job: { $in: jobs.map((j) => j._id) } } },
        { $group: { _id: '$job', count: { $sum: 1 } } },
      ]);
      const byJob = new Map(counts.map((c) => [c._id.toString(), c.count]));
      jobs.forEach((job) => {
        job.applicantsCount = byJob.get(job._id.toString()) || 0;
      });
    }
    res.json(jobs);
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/:id — public detail
router.get('/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }
    const job = await Job.findById(req.params.id).populate('postedBy', 'name company email');
    if (!job) return res.status(404).json({ message: 'Job not found' });
    res.json(job);
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs — employer creates a job
router.post('/', protect, employerOnly, async (req, res, next) => {
  try {
    const {
      title, company, companyAbout, companyWebsite, description,
      requirements, location, type, workMode, salary, skills,
    } = req.body;
    if (!title || !description || !location) {
      return res.status(400).json({ message: 'Title, description and location are required' });
    }
    const job = await Job.create({
      title,
      company: company || req.user.company || req.user.name,
      companyAbout: companyAbout || '',
      companyWebsite: companyWebsite || '',
      description,
      requirements: requirements || '',
      location,
      type: type || 'Full-time',
      workMode: workMode || 'On-site',
      salary: salary || '',
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === 'string'
          ? skills.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      postedBy: req.user._id,
    });
    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
});

// PUT /api/jobs/:id — employer edits own job
router.put('/:id', protect, employerOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own jobs' });
    }
    const fields = [
      'title', 'company', 'companyAbout', 'companyWebsite', 'description',
      'requirements', 'location', 'type', 'workMode', 'salary', 'skills',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) job[f] = req.body[f];
    });
    if (typeof job.skills === 'string') {
      job.skills = job.skills.split(',').map((s) => s.trim()).filter(Boolean);
    }
    const updated = await job.save();
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/jobs/:id — employer deletes own job
router.delete('/:id', protect, employerOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own jobs' });
    }
    await job.deleteOne();
    res.json({ message: 'Job removed' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
