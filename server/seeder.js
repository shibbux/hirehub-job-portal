require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Job = require('./models/Job');
const Application = require('./models/Application');
const seedJobs = require('./data/jobs');

const seed = async () => {
  try {
    await connectDB();
    await Application.deleteMany();
    await Job.deleteMany();
    await User.deleteMany();

    const employer = await User.create({
      name: 'Aarav Mehta',
      email: 'employer@hirehub.dev',
      password: 'password123',
      role: 'employer',
      company: 'HireHub Demo Co',
    });

    const candidate = await User.create({
      name: 'Demo Candidate',
      email: 'candidate@hirehub.dev',
      password: 'password123',
      role: 'candidate',
    });

    const jobsWithPoster = seedJobs.map((job) => ({ ...job, postedBy: employer._id }));
    const created = await Job.insertMany(jobsWithPoster);

    console.log(`Seeded ${created.length} jobs`);
    console.log('Demo employer:  employer@hirehub.dev / password123');
    console.log('Demo candidate: candidate@hirehub.dev / password123');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeder failed:', err);
    process.exit(1);
  }
};

seed();
