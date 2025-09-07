import candidate from '../models/candidate.js';
import interview from '../models/interview.js';
import Transcript from '../models/transcript.js';
import moment from 'moment';
import axios from 'axios';
import FormData from 'form-data';
import { userModel } from '../models/user.js';
import transcript from '../models/transcript.js';
import mongoose from 'mongoose';

export const scheduleInterview = async (req, res) => {
  try {
    const { id } = req.user;
    const userData = await userModel.findById(id);
    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }

    const {
      candidateId,
      interviewDateTime,
      interviewDuration,
      interviewers,
      interviewDetails,
      calendarEventId,
      calendarEventLink,
    } = req.body;

    // Parse and format interviewDateTime with moment
    const interviewMoment = moment.utc(interviewDateTime); // treat input as UT

    const newInterview = await interview.create({
      candidateId,
      interviewDateTime: interviewMoment.toDate(), // store as Date
      interviewDuration,
      interviewers,
      interviewDetails,
      calendarEventId,
      calendarEventLink,
      status: 'Interview',
      createdBy: id,
    });

    res.status(201).json({
      status: 'success',
      interview: newInterview,
    });
  } catch (error) {
    console.error('Error scheduling interview:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Internal Server Error',
    });
  }
};

export const getAllInterviews = async (req, res) => {
  try {
    const { id } = req.user;
    const userData = await userModel.findById(id);
    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }

    const interviews = await interview.find({ createdBy: id });

    const candidateIds = [
      ...new Set(interviews.map((inter) => inter.candidateId)),
    ];

    const candidates = await candidate.find({
      _id: { $in: candidateIds },
    });

    const candidateMap = candidates.reduce((acc, candidate) => {
      acc[candidate._id] = candidate;
      return acc;
    }, {});

    const myIntervieData = interviews.map((inter) => ({
      interview: inter,
      candidate: candidateMap[inter.candidateId] || null,
    }));

    res.status(200).json({
      status: 'success',
      interviews: myIntervieData,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const resumeStatus = async (req, res) => {
  try {
    const { status, candidateId, notes } = req.body;

    if (!candidateId || !status) {
      return res.status(400).json({
        status: 'error',
        message: 'Candidate ID and status are required',
      });
    }

    const updatedCandidate = await candidate.findByIdAndUpdate(
      candidateId,
      {
        status: status,
        latestNotes: notes,
        $push: {
          statusHistory: {
            stage: status,
            notes: notes || '',
            updatedAt: new Date(),
          },
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCandidate) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found',
      });
    }

    res.status(200).json({
      status: 'success',
      candidate: updatedCandidate,
    });
  } catch (error) {
    console.error('Interview status update error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

// export const uploadInterviewTranscript = async (req, res) => {
//   try {
//     const { id } = req.user;

//     const { interviewId, transcript } = req.body;

//     const interviewData = await interview.findOne({ _id: interviewId });

//     const candidateData = await candidate.findOne({
//       _id: interviewData?.candidateId,
//     });

//     if (!interviewData) {
//       return res.status(404).json({
//         status: 'error',
//         message: 'Interview not found',
//       });
//     }

//     const transcriptRecord = await Transcript.findOneAndUpdate(
//       {
//         interviewId: interviewId,
//         candidateId: interviewData.candidateId,
//       },
//       {
//         transcriptUrl: transcript,
//         content: transcript,
//         evaluationData: null,
//         overallFitScore: null,
//       },
//       {
//         upsert: true,
//         new: true,
//       }
//     );

//     interviewData.transcriptUrl = transcript;
//     await interviewData.save();

//     const formData = new FormData();
//     formData.append('unique_ID', interviewId.toString());
//     formData.append('job_title', candidateData.jobTitle);
//     formData.append('job_description', candidateData.jobDescription);
//     formData.append('candidate_answers', transcript);

//     const aiApiResponse = await axios.post(
//       `${process.env.API_URL}/evaluate_candidate_responses/`,
//       formData,
//       {
//         headers: {
//           ...formData.getHeaders(),
//         },
//       }
//     );

//     transcriptRecord.evaluationData = aiApiResponse.data;
//     transcriptRecord.overallFitScore = aiApiResponse.data.overall_fit_score;
//     await transcriptRecord.save();

//     res.status(200).json({
//       status: 'success',
//       message: 'Transcript uploaded and evaluated',
//       transcriptRecord,
//       evaluation: aiApiResponse.data,
//       candidateData,
//     });
//   } catch (error) {
//     console.error('Transcript upload error:', error);
//     res.status(500).json({
//       status: 'error',
//       message: error.message,
//     });
//   }
// };

export const uploadInterviewTranscript = async (req, res) => {
  try {
    const { id } = req.user;
    const { interviewId, transcript } = req.body;

    const interviewData = await interview.findOne({ _id: interviewId });
    if (!interviewData) {
      return res.status(404).json({
        status: 'error',
        message: 'Interview not found',
      });
    }

    const candidateData = await candidate.findOne({
      _id: interviewData.candidateId,
    });
    if (!candidateData) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found',
      });
    }

    // Upsert transcript record
    const transcriptRecord = await Transcript.findOneAndUpdate(
      {
        interviewId: interviewId,
        candidateId: interviewData.candidateId,
      },
      {
        transcriptUrl: transcript,
        content: transcript,
        evaluationData: null,
        overallFitScore: null,
      },
      {
        upsert: true,
        new: true,
      }
    );

    // Update interview with transcript url
    interviewData.transcriptUrl = transcript;
    await interviewData.save();

    // Prepare form data for AI evaluation API
    const formData = new FormData();
    formData.append('unique_ID', interviewId.toString());
    formData.append('job_title', candidateData.jobTitle);
    formData.append('job_description', candidateData.jobDescription);
    formData.append('candidate_answers', transcript);

    // Call AI evaluation API
    const aiApiResponse = await axios.post(
      `${process.env.API_URL}/evaluate_candidate_responses/`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
        },
      }
    );

    // Update transcript with evaluation results
    transcriptRecord.evaluationData = aiApiResponse.data;
    transcriptRecord.overallFitScore = aiApiResponse.data.overall_fit_score;
    await transcriptRecord.save();

    // Update candidate evaluation status and status field
    candidateData.isEvaluated = true;
    candidateData.status = 'Interview'; // or your desired status
    await candidateData.save();

    return res.status(200).json({
      status: 'success',
      message: 'Transcript uploaded and evaluated successfully',
      transcriptRecord,
      evaluation: aiApiResponse.data,
      candidateData,
    });
  } catch (error) {
    console.error('Transcript upload error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const countlimitcount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await Transcript.countDocuments({
      createdBy: userId,
      isActive: true,
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project count' });
  }
};

export const transcriptDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'Project ID is required',
      });
    }
    const transcriptData = await interview.findById(id);

    const candidateData = await candidate.findOne({
      _id: transcriptData.candidateId,
    });

    const fullData = {
      ...transcriptData._doc,
      candidate: candidateData,
    };

    res.status(200).json({
      status: 'success',
      message: 'Transcript fetched successfully',
      data: fullData,
    });
  } catch (error) {
    console.error('Error in getProjectByIdApi', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const getProfileDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'Profile ID is required',
      });
    }
    const transcriptData = await transcript.findOne({ interviewId: id });

    if (!transcriptData) {
      return res.status(404).json({
        status: 'error',
        message: 'profile not found. Please upload transcript',
      });
    }

    const candidateData = await candidate.findOne({
      _id: transcriptData.candidateId,
    });

    const fullData = {
      ...transcriptData._doc,
      candidate: candidateData,
    };

    res.status(200).json({
      status: 'success',
      message: 'Profile Details fetched successfully',
      data: fullData,
    });
  } catch (error) {
    console.error('Error in getProfileByIdApi', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const deleteInterviewApi = async (req, res) => {
  try {
    const { interviewId } = req.body;

    const projectData = await interview.findById(interviewId);

    if (!projectData) {
      return res.status(404).json({
        status: 'error',
        message: 'interview not found',
      });
    }

    await interview.deleteOne({ _id: interviewId });

    res.status(200).json({
      status: 'success',
      message: 'Interview deleted successfully',
      deletedInterviewId: interviewId,
    });
  } catch (error) {
    console.error('Error deleting interview:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const DeclinedCandidate = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'User ID is required',
      });
    }

    const userData = await userModel.findOne({ _id: id });

    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'user not found',
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'createdAt';
    const sortDirection = req.query.sortDirection === 'asc' ? 1 : -1;

    const query = {
      status: 'Declined',
      createdBy: id,
    };

    if (search) {
      query['personalInfo.fullName'] = { $regex: search, $options: 'i' };
    }

    const skip = (page - 1) * limit;

    const sort = {};
    sort[sortBy] = sortDirection;

    const rejectedCandidates = await candidate
      .find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const totalCount = await candidate.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: {
        candidates: rejectedCandidates,
        pagination: {
          total: totalCount,
          pages: Math.ceil(totalCount / limit),
          page,
          limit,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching rejected candidates:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

export const updateInterviewQuestions = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { questions, evaluationData } = req.body;

    // Validate interviewId
    if (!mongoose.Types.ObjectId.isValid(interviewId)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid interview ID format',
      });
    }

    // Validate required fields
    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({
        status: 'error',
        message: 'Questions array is required',
      });
    }

    // Find the transcript by interviewId
    const transcript = await Transcript.findOne({ interviewId });

    if (!transcript) {
      return res.status(404).json({
        status: 'error',
        message: 'Interview transcript not found',
      });
    }

    // Update the evaluation data with new questions
    const updatedEvaluationData = {
      ...transcript.evaluationData,
      answers_analysis: questions.map((q, index) => ({
        question: q.question,
        answer:
          q.answer ||
          transcript.evaluationData?.answers_analysis?.[index]?.answer ||
          '',
        strengths:
          q.strengths ||
          transcript.evaluationData?.answers_analysis?.[index]?.strengths ||
          [],
        weaknesses:
          q.weaknesses ||
          transcript.evaluationData?.answers_analysis?.[index]?.weaknesses ||
          [],
        ai_suggested_follow_up:
          q.ai_suggested_follow_up ||
          transcript.evaluationData?.answers_analysis?.[index]
            ?.ai_suggested_follow_up ||
          '',
      })),
      // Preserve other evaluation data
      overall_fit_score:
        evaluationData?.overall_fit_score ||
        transcript.evaluationData?.overall_fit_score,
      evaluation_metrics:
        evaluationData?.evaluation_metrics ||
        transcript.evaluationData?.evaluation_metrics,
      strengths:
        evaluationData?.strengths || transcript.evaluationData?.strengths,
      weaknesses:
        evaluationData?.weaknesses || transcript.evaluationData?.weaknesses,
      final_recommendation:
        evaluationData?.final_recommendation ||
        transcript.evaluationData?.final_recommendation,
      key_areas_for_improvement:
        evaluationData?.key_areas_for_improvement ||
        transcript.evaluationData?.key_areas_for_improvement,
      summary: evaluationData?.summary || transcript.evaluationData?.summary,
    };

    // Update the transcript
    const updatedTranscript = await Transcript.findByIdAndUpdate(
      transcript._id,
      {
        evaluationData: updatedEvaluationData,
        overallFitScore:
          evaluationData?.overall_fit_score || transcript.overallFitScore,
        status: 'evaluated', // Update status to evaluated
        updatedAt: new Date(),
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate('candidateId', 'personalInfo jobTitle companyName');

    // Return success response
    res.status(200).json({
      status: 'success',
      message: 'Interview questions updated successfully',
      data: {
        _id: updatedTranscript._id,
        candidateId: updatedTranscript.candidateId,
        interviewId: updatedTranscript.interviewId,
        evaluationData: updatedTranscript.evaluationData,
        overallFitScore: updatedTranscript.overallFitScore,
        status: updatedTranscript.status,
        updatedAt: updatedTranscript.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error updating interview questions:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
