import mongoose from 'mongoose';

const PerformanceMetricsSchema = new mongoose.Schema(
  {
    strengths: {
      value: { type: Number, default: 0 },
      max: { type: Number, default: 100 },
    },
    weakness: {
      value: { type: Number, default: 0 },
      max: { type: Number, default: 100 },
    },
    gap: {
      value: { type: Number, default: 0 },
      max: { type: Number, default: 100 },
    },
  },
  { _id: false }
);

const AiFitScoreSchema = new mongoose.Schema(
  {
    score: { type: Number, default: 0 },
    total: { type: Number, default: 100 },
  },
  { _id: false }
);

const MatchRateSchema = new mongoose.Schema(
  {
    experience: { type: String, default: 'N/A' },
    matchPercentage: { type: Number, default: 0 },
    recommendation: { type: String, default: 'Not Recommended' },
  },
  { _id: false }
);

const PersonalInfoSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: 'Not Provided' },
    gender: { type: String, default: 'Not Provided' },
    dateOfBirth: { type: String, default: 'Not Provided' },
    age: { type: String, default: 'Not Provided' },
    language: { type: [String], default: [] },
    address: { type: String, default: 'Not Provided' },
    email: { type: String, default: 'Not Provided' },
    Phone_number:{type: String, default: 'Not Provided'},
  },
  { _id: false }
);

const ExperienceSchema = new mongoose.Schema(
  {
    company: { type: String,  },
    title: { type: String, },
    start_date: { type: String, },
    end_date: { type: String, },
    responsibilities: { type: [String], default: [] },
  },
  { _id: false }
);

const EducationSchema = new mongoose.Schema(
  {
    institution: { type: String, },
    degree: { type: String, },
    major: { type: String, },
    start_year: { type: Number, },
    end_year: { type: Number, },
  },
  { _id: false }
);

const CandidateSchema = new mongoose.Schema({
  companyName: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  typeOfEmployment: {
    type: [String],
    enum: ['Full-Time', 'Part-Time', 'Remote', 'Internship', 'Contract' , 'OnSite'],
    default: [],
  },
  salaryRange: {
    min: { type: Number, default: 0 },
    max: { type: Number, default: 0 },
  },
  categories: { type: [String], default: [] },
  requiredSkills: { type: [String], default: [] },
  jobDescription: { type: String, default: '' },
  latestNotes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },

  // New detailed fields
  aiFitScore: {
    type: AiFitScoreSchema,
    default: () => ({ score: 0, total: 100 }),
  },
  matchRate: {
    type: MatchRateSchema,
    default: () => ({
      experience: 'N/A',
      matchPercentage: 0,
      recommendation: 'Not Recommended',
    }),
  },
  performanceMetrics: {
    type: PerformanceMetricsSchema,
    default: () => ({
      strengths: { value: 0, max: 100 },
      weakness: { value: 0, max: 100 },
      gap: { value: 0, max: 100 },
    }),
  },
  statusHistory: [
    {
      stage: {
        type: String,
        required: true,
      },
      notes: {
        type: String,
        default: '',
      },
      updatedAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  softSkills: { type: [String], default: [] },
  hardSkills: { type: [String], default: [] },
  strengths: { type: [String], default: [] },
  gaps: { type: [String], default: [] },
  personalInfo: {
    type: PersonalInfoSchema,
    default: () => ({
      fullName: 'Not Provided',
      gender: 'Not Provided',
      dateOfBirth: 'Not Provided',
      age: 'Not Provided',
      language: [],
      address: 'Not Provided',
    }),
  },

  isEvaluated: {
    type: Boolean,
    default: false, 
  },

  recommendation: { type: String, default: 'Not Recommended' },
  pdfUrl: {
    type: String,
    default: '',
    trim: true,
  },
  status: {
    type: String,
    enum: ['In-Review', 'Shortlisted', 'Interview', 'Hired', 'Declined', 'OnSite' ],
    default: 'In-Review',
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    default: null,
  },
  projectId: { type: String },
  professionalExperience: {
    type: [ExperienceSchema],
    default: [],
  },
  education: {
    type: [EducationSchema],
    default: [],
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
});

export default mongoose.model('Candidate', CandidateSchema);
