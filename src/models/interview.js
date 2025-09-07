import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  interviewDateTime: { type: Date, required: true },
  interviewDuration: { type: Number, required: true }, 
  interviewers: [{ type: String }], 
  interviewDetails: { type: String },
  calendarEventId: { type: String },
  calendarEventLink: { type: String },
  status: { type: String, default: 'Scheduled' },
  createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
}, {
  timestamps: true,
});

export default mongoose.model('Interview', interviewSchema);
