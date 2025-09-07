import mongoose from 'mongoose';

const ResumeSchema = new mongoose.Schema({
  //   projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project"},
  filename: { type: String },
  fileUrl: { type: String },
  aiAnalysis: { type: Object, default: null },
  uploadedAt: { type: Date, default: Date.now },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
});

export default mongoose.model('Resume', ResumeSchema);
  