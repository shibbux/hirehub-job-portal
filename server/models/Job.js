const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Job title is required'], trim: true },
    company: { type: String, required: [true, 'Company name is required'], trim: true },
    companyAbout: { type: String, trim: true, default: '' },
    companyWebsite: { type: String, trim: true, default: '' },
    description: { type: String, required: [true, 'Job description is required'] },
    requirements: { type: String, trim: true, default: '' },
    location: { type: String, required: [true, 'Location is required'], trim: true },
    type: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Internship'],
      default: 'Full-time',
    },
    workMode: {
      type: String,
      enum: ['On-site', 'Remote', 'Hybrid'],
      default: 'On-site',
    },
    salary: { type: String, trim: true, default: '' }, // e.g. "₹12–18 LPA"
    skills: [{ type: String, trim: true }],
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', company: 'text', description: 'text' });

module.exports = mongoose.model('Job', jobSchema);
