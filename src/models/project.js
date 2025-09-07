import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema({
  companyName: { type: String, required: true, minlength: 3 },
  jobTitle: { type: String, required: true, minlength: 3 },
  typeOfEmployment: { 
    type: [String], 
    enum: ["Full-Time", "Part-Time", "Remote", "Internship", "Contract","OnSite"], 
    required: true 
  },
  salaryRange: { 
    min: { type: Number, default: 0 },
    max: { type: Number, default: 0 }
  },
  categories: { type: [String ], default: [] },
  requiredSkills: { type: [String], default: [] },
  jobDescription: { type: String },
  intakeNotes: { type: String},
  createdAt: { type: Date, default: Date.now },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  }
});

export default mongoose.model("Project", ProjectSchema);
