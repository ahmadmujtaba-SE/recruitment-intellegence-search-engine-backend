import Resume from '../models/resume.js';

export const saveResumeDetails = async (projectId, fileData, id) => {
  try {
    const newResume = new Resume({
      projectId,
      filename: fileData.filename,
      fileUrl: fileData.fileUrl,
      size: fileData.size,
      createdBy: id,
    });
    const savedResume = await newResume.save();
    return savedResume;
  } catch (error) {
    throw new Error('Error saving resume: ' + error.message);
  }
};
