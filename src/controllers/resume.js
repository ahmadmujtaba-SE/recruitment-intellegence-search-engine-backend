import axios from 'axios';
import FormData from 'form-data';
import { saveResumeDetails } from '../services/resume.js';
import uploadToS3 from '../middleware/s3Upload.js';
import Resume from '../models/resume.js';
import { Readable } from 'stream';
import candidate from '../models/candidate.js';
import question from '../models/screeningQues.js';
import { userModel } from '../models/user.js';
import resume from '../models/resume.js';
import project from '../models/project.js';

export const resumelimitcount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await Resume.countDocuments({
      createdBy: userId,
      isActive: true,
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project count' });
  }
};

export const questionlimitcount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await question.countDocuments({
      createdBy: userId,
      isActive: true,
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching questions count' });
  }
};

export const uploadResumeApi = async (req, res) => {
  try {
    const { projectId } = req.body;
    const { job_title, job_description } = req.body;

    if (!job_title || !job_description) {
      console.error('Job title or description is missing');
      return res.status(400).json({ error: 'Job details are required' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No files uploaded',
      });
    }

    console.log('req files 55', req.files);

    const { id } = req.user;

    // Validate file types
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
      'application/msword', // DOC
    ];

    const invalidFiles = req.files.filter(
      (file) => !allowedMimeTypes.includes(file.mimetype)
    );
    if (invalidFiles.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: `Unsupported file format(s): ${invalidFiles.map((f) => f.originalname).join(', ')}. Only PDF, DOC, and DOCX files are allowed.`,
      });
    }

    const processedResumes = await Promise.all(
      req.files.map(async (file) => {
        try {
          const s3Url = await uploadToS3(file);

          if (!s3Url) {
            throw new Error(`Failed to upload file ${file.originalname} to S3`);
          }

          const resume = await saveResumeDetails(
            projectId,
            {
              filename: file.originalname,
              fileUrl: s3Url,
              size: file.size,
            },
            id
          );

          const projectData = await project.findById(projectId);

          // Create FormData with proper file handling for all formats including DOCX
          const formData = new FormData();
          formData.append('unique_ID', resume._id.toString());
          formData.append('job_title', job_title);
          formData.append('job_description', job_description);

          // Proper file stream creation for both PDF and DOCX
          const fileStream = new Readable();
          fileStream.push(file.buffer);
          fileStream.push(null);

          formData.append('file', fileStream, {
            filename: file.originalname,
            contentType: file.mimetype,
            knownLength: file.size,
          });

          // Add file type information to help the API process different formats
          formData.append('file_type', file.mimetype);
          formData.append('file_extension', file.originalname.split('.').pop());

          // Enhanced API call with better headers for DOCX support
          const aiApiResponse = await axios.post(
            `${process.env.API_URL}/analyze_resume/`,
            formData,
            {
              headers: {
                ...formData.getHeaders(),
                Accept: 'application/json',
                'Content-Type': `multipart/form-data; boundary=${formData._boundary}`,
              },
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
              // Add retry logic for failed requests
              validateStatus: function (status) {
                return status >= 200 && status < 300;
              },
            }
          );

          await Resume.findByIdAndUpdate(
            resume._id,
            { aiAnalysis: aiApiResponse.data },
            { new: true }
          );

          const newCandidate = new candidate({
            companyName: projectData?.companyName || '',
            jobTitle: job_title || '',
            typeOfEmployment: projectData?.typeOfEmployment || [],
            salaryRange: {
              min: projectData?.salaryRange?.min,
              max: projectData?.salaryRange?.max,
            },
            categories: aiApiResponse.data.categories || [],
            requiredSkills: aiApiResponse.data.requiredSkills || [],
            jobDescription: job_description || '',
            intakeNotes: aiApiResponse.data.intakeNotes || '',
            professionalExperience:
              aiApiResponse.data.professional_experience || [],
            education: aiApiResponse.data.education || [],
            pdfUrl: s3Url,
            resumeId: resume._id,

            aiFitScore: {
              score: aiApiResponse.data.aiFitScore?.score || 0,
              total: aiApiResponse.data.aiFitScore?.total || 100,
            },

            matchRate: {
              experience: aiApiResponse.data.matchRate?.experience || 'N/A',
              matchPercentage:
                aiApiResponse.data.matchRate?.matchPercentage || 0,
              recommendation:
                aiApiResponse.data.matchRate?.recommendation ||
                'Not Recommended',
            },

            performanceMetrics: {
              strengths: {
                value:
                  aiApiResponse.data.performanceMetrics?.strengths?.value || 0,
                max:
                  aiApiResponse.data.performanceMetrics?.strengths?.max || 100,
              },
              weakness: {
                value:
                  aiApiResponse.data.performanceMetrics?.weakness?.value || 0,
                max:
                  aiApiResponse.data.performanceMetrics?.weakness?.max || 100,
              },
              gap: {
                value: aiApiResponse.data.performanceMetrics?.gap?.value || 0,
                max: aiApiResponse.data.performanceMetrics?.gap?.max || 100,
              },
            },
            projectId: projectId,
            softSkills: aiApiResponse.data.softSkills || [],
            hardSkills: aiApiResponse.data.hardSkills || [],
            strengths: aiApiResponse.data.strengths || [],
            gaps: aiApiResponse.data.gaps || [],

            personalInfo: {
              fullName:
                aiApiResponse.data.personalInfo?.fullName || 'Not Provided',
              gender: aiApiResponse.data.personalInfo?.gender || 'Not Provided',
              dateOfBirth:
                aiApiResponse.data.personalInfo?.dateOfBirth || 'Not Provided',
              age: aiApiResponse.data.personalInfo?.age || 'Not Provided',
              language: aiApiResponse.data.personalInfo?.language || [],
              address:
                aiApiResponse.data.personalInfo?.address || 'Not Provided',
              email: aiApiResponse.data.personalInfo?.email || 'Not Provided',
              Phone_number:
                aiApiResponse.data.personalInfo?.Phone_number || 'Not Provided',
            },
            createdBy: id,
            recommendation:
              aiApiResponse.data.recommendation || 'Not Recommended',
          });

          await newCandidate.save();

          return {
            resume,
            aiAnalysis: aiApiResponse.data,
            candidateId: newCandidate._id,
          };
        } catch (fileError) {
          console.error(
            `Error processing file ${file.originalname}:`,
            fileError
          );

          // Enhanced error handling for different file types
          if (fileError.response?.status === 500) {
            if (
              file.mimetype ===
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ) {
              throw new Error(
                `DOCX processing failed for ${file.originalname}. The AI service may need to be updated to support DOCX files properly.`
              );
            } else {
              throw new Error(
                `AI service failed to process ${file.originalname}. Please check if the file format is supported.`
              );
            }
          } else if (fileError.response?.status === 413) {
            throw new Error(
              `File ${file.originalname} is too large. Please try with a smaller file.`
            );
          } else if (fileError.response?.status === 415) {
            throw new Error(
              `Unsupported media type for ${file.originalname}. Please check if DOCX files are enabled on the AI service.`
            );
          }

          throw fileError;
        }
      })
    );

    res.status(201).json({
      status: 'success',
      message: 'Resumes uploaded, analyzed, and candidates saved successfully',
      results: processedResumes,
    });
  } catch (error) {
    console.error('Error in uploadResumeApi', error);

    // Enhanced error handling with specific DOCX support messages
    let errorMessage =
      'The request is taking longer than expected. Please try again!';

    if (error.message.includes('DOCX processing failed')) {
      errorMessage =
        error.message +
        ' Please contact your AI service provider to enable DOCX support.';
    } else if (error.message.includes('AI service failed')) {
      errorMessage = error.message;
    } else if (error.code === 'ECONNABORTED') {
      errorMessage =
        'Request timeout. The AI service is taking too long to respond. DOCX files may take longer to process.';
    } else if (error.response?.status === 413) {
      errorMessage = 'File too large. Please try with a smaller file.';
    } else if (error.response?.status === 415) {
      errorMessage =
        'Unsupported media type. The AI service may not support DOCX files yet.';
    }

    res.status(500).json({
      status: 'error',
      message: errorMessage,
    });
  }
};

export const getAllCandidates = async (req, res) => {
  try {
    const { id } = req.user;
    const userData = await userModel.findById(id);
    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }
    const candidates = await candidate
      .find({ createdBy: id })
      .sort({ createdAt: -1 });
    res.status(200).json({
      status: 'success',
      data: candidates,
    });
  } catch (error) {
    console.error('Error fetching candidates:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const getCandidateById = async (req, res) => {
  try {
    const { id } = req.params;
    const candidateData = await candidate.findById(id);

    if (!candidate) {
      return res
        .status(404)
        .json({ status: 'error', message: 'Candidate not found' });
    }

    res.status(200).json({
      status: 'success',
      data: candidateData,
    });
  } catch (error) {
    console.error('Error fetching candidate by ID:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const deleteCandidateApi = async (req, res) => {
  try {
    const { candidateId } = req.body;

    const candidateData = await candidate.findById(candidateId);

    if (!candidateData) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found',
      });
    }

    await candidate.deleteOne({ _id: candidateId });

    res.status(200).json({
      status: 'success',
      message: 'Candidate deleted successfully',
      deletedCandidateId: candidateId,
    });
  } catch (error) {
    console.error('Error deleting candidate:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const getScreeningQuestionsApi = async (req, res) => {
  try {
    const { unique_ID, gap_analysis, job_description } = req.body;

    if (!unique_ID || !gap_analysis || !job_description) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields',
      });
    }

    const { id } = req.user;

    const formData = new FormData();
    formData.append('unique_ID', unique_ID);
    formData.append('gap_analysis', gap_analysis);
    formData.append('job_description', job_description);

    const response = await axios.post(
      `${process.env.API_URL}/generate_interview_questions/`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
        },
      }
    );

    const saved = await question.create({
      unique_ID,
      gap_analysis,
      job_description,
      questions: response.data,
      createdBy: id,
    });

    res.status(200).json({
      status: 'success',
      message: 'Screening questions generated and saved.',
      data: saved,
    });
  } catch (error) {
    console.error('Error in getScreeningQuestionsApi:', error);
    res.status(500).json({
      status: 'error',
      message: error.response?.data?.message || error.message,
    });
  }
};

export const updateQuestionsApi = async (req, res) => {
  try {
    const {
      unique_ID,
      gap_analysis,
      job_description,
      previous_questions,
      user_feedback,
    } = req.body;

    const { id } = req.user;

    if (!unique_ID || !gap_analysis || !job_description) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields',
      });
    }

    if (!previous_questions) {
      return res.status(400).json({
        status: 'error',
        message: 'Previous Question is required',
      });
    }

    if (!user_feedback) {
      return res.status(400).json({
        status: 'error',
        message: 'User Feedback is requires',
      });
    }

    // Prepare form-data
    const formData = new FormData();
    formData.append('unique_ID', unique_ID);
    formData.append('gap_analysis', gap_analysis);
    formData.append('job_description', job_description);
    formData.append('previous_questions', previous_questions);
    formData.append('user_feedback', user_feedback);

    const response = await axios.post(
      `${process.env.API_URL}/optimize_interview_questions/`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
        },
      }
    );

    const saved = await question.create({
      unique_ID,
      gap_analysis,
      job_description,
      questions: response.data,
      createdBy: id,
    });

    res.status(200).json({
      status: 'success',
      message: 'Screening questions generated and saved.',
      data: saved,
    });
  } catch (error) {
    console.error('Error in getScreeningQuestionsApi:', error);
    res.status(500).json({
      status: 'error',
      message: error.response?.data?.message || error.message,
    });
  }
};

export const deleteSingleQuestionApi = async (req, res) => {
  try {
    const { questionSetId, questionKey } = req.body;
    const questionDoc = await question.findById(questionSetId);
    if (!questionDoc) {
      return res
        .status(404)
        .json({ status: 'error', message: 'Question set not found' });
    }

    if (!questionDoc.questions.has(questionKey)) {
      return res.status(404).json({
        status: 'error',
        message: `Question not found`,
      });
    }

    questionDoc.questions.delete(questionKey);
    await questionDoc.save();

    res.status(200).json({
      status: 'success',
      message: `Question Deleted Successfully.`,
      updatedQuestions: questionDoc.questions,
    });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const getQuestionsbyIdApi = async (req, res) => {
  try {
    const { id } = req.params;
    const questionData = await question.findById(id);

    if (!questionData) {
      return res
        .status(404)
        .json({ status: 'error', message: 'Questions not found' });
    }

    res.status(200).json({
      status: 'success',
      data: questionData,
    });
  } catch (error) {
    console.error('Error fetching questions by ID:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};
