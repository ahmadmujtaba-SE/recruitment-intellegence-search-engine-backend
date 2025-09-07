import candidate from '../models/candidate.js';
import interview from '../models/interview.js';
import project from '../models/project.js';
import transcript from '../models/transcript.js';
import { userModel } from '../models/user.js';
import { updateProject } from '../services/project.js';
import {
  createProject,
  getProjectById,
  getAllProjects,
} from '../services/project.js';

export const createProjectApi = async (req, res) => {
  try {
    const {
      companyName,
      jobTitle,
      typeOfEmployment,
      salaryRange,
      categories,
      requiredSkills,
      jobDescription,
      intakeNotes,
    } = req.body;

    const { id } = req.user;

    console.log('id', id);

    // const user = await userModel.findById(id).populate('planId');
    // console.log("user", user)
    // const plan = user?.planId;

    // // Check project limits
    // const projectFeature = plan?.features?.find(
    //   (f) => f.featureKey === 'create_project'
    // );
    // if (projectFeature && projectFeature.limit > 0) {
    //   const currentCount = await project?.countDocuments({
    //     createdBy: id,
    //     isActive: true,
    //   });

    //   if (currentCount >= projectFeature.limit) {
    //     return res.status(403).json({
    //       status: 'error',
    //       message:
    //         'You have reached your project limit. Please upgrade your plan.',
    //     });
    //   }
    // }

    if (!companyName || !jobTitle) {
      return res.status(400).json({
        status: 'error',
        message:
          'Company name, job title, and type of employment are required.',
      });
    }

    const projectData = {
      companyName,
      jobTitle,
      typeOfEmployment,
      salaryRange,
      categories,
      requiredSkills,
      jobDescription,
      intakeNotes,
      id,
      createdAt: new Date(),
      createdBy: id,
    };

    const newProject = await createProject(projectData);

    res.status(201).json({
      status: 'success',
      message: 'Project created successfully',
      data: newProject,
    });
  } catch (error) {
    console.error('Error in createProjectApi', error);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
};

export const getAllProjectsApi = async (req, res) => {
  try {
    const { id } = req.user;
    const userData = await userModel.findById(id);

    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }

    const projects = await getAllProjects(id);

    // Return an empty array instead of 404 if no projects
    res.status(200).json({
      status: 'success',
      message:
        projects.length > 0
          ? 'Projects fetched successfully'
          : 'No projects found',
      data: projects || [], // Ensure we always return an array
    });
  } catch (error) {
    console.error('Error in getAllProjectsApi', error);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
};

export const projectlimitcount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await project.countDocuments({
      createdBy: userId,
      isActive: true,
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error || 'Error fetching project count' });
  }
};

export const getProjectByIdApi = async (req, res) => {
  try {
    const { projectId } = req.body;

    if (!projectId) {
      return res.status(400).json({
        status: 'error',
        message: 'Project ID is required',
      });
    }

    const project = await getProjectById(projectId);

    res.status(200).json({
      status: 'success',
      message: 'Project fetched successfully',
      data: project,
    });
  } catch (error) {
    console.error('Error in getProjectByIdApi', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const updateProjectApi = async (req, res) => {
  try {
    const { projectId } = req.body;
    const updateData = req.body;

    if (!projectId) {
      return res.status(400).json({
        status: 'error',
        message: 'Project ID is required',
      });
    }

    const updatedProject = await updateProject(projectId, updateData);

    res.status(200).json({
      status: 'success',
      message: 'Project updated successfully',
      data: updatedProject,
    });
  } catch (error) {
    console.error('Error in updateProjectApi', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const deleteProjectApi = async (req, res) => {
  try {
    const { projectId } = req.body;

    const projectData = await project.findById(projectId);

    if (!projectData) {
      return res.status(404).json({
        status: 'error',
        message: 'project not found',
      });
    }

    // This is the fixed line - you need to use the instance to call deleteOne()
    await projectData.deleteOne();
    // Alternative approach: await project.findByIdAndDelete(projectId);

    res.status(200).json({
      status: 'success',
      message: 'Project deleted successfully',
      deletedProjectId: projectId,
    });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const evaluatedCandidate = async (req, res) => {
  try {
    const { projectId } = req.body;

    if (!projectId) {
      return res.status(400).json({ message: 'projectId is required' });
    }

    // Fetch all candidates for the project
    const candidates = await candidate.find({ projectId }).lean();

    const candidatesWithData = await Promise.all(
      candidates.map(async (cand) => {
        // Fetch transcripts for candidate
        const transcripts = await transcript
          .find({ candidateId: cand._id })
          .lean();

        // Fetch interview for candidate
        const interviewData = await interview
          .findOne({ candidateId: cand._id })
          .lean();

        return {
          ...cand,
          transcripts,
          interview: interviewData || null, // Add interview (or null if not found)
        };
      })
    );
    res.status(200).json({ candidates: candidatesWithData });
  } catch (error) {
    console.error('Error fetching candidates:', error);
    res.status(500).json({ message: 'Server Error', error });
  }
};
