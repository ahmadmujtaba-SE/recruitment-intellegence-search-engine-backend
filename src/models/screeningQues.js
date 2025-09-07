// models/Questions.js
import mongoose from "mongoose";

const QuestionsSchema = new mongoose.Schema({
  unique_ID: { type: String, required: true },
  gap_analysis: { type: String },
  job_description: { type: String },
  questions: {
    type: Map,
    of: String, 
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
   createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
});

export default mongoose.model("Questions", QuestionsSchema);
