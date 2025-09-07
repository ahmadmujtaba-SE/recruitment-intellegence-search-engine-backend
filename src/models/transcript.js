import mongoose from "mongoose";

const TranscriptSchema = new mongoose.Schema({
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview', 
    required: true
  },
  transcriptUrl: {
    type: String,
    required: true
  },
  content: {
    type: String,
    default: ''
  },
  evaluationData: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  overallFitScore: {
    type: Number,
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'evaluated', 'archived'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

export default mongoose.model("Transcript", TranscriptSchema);