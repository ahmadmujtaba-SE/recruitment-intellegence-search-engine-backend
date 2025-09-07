import Project from "../models/project.js";

export const createProject = async (projectData) => {
  try {
    const project = new Project(projectData);
    await project.save();
    return project;
  } catch (error) {
    throw new Error("Error creating project: " + error.message);
  }
};

export const getAllProjects = async (userId) => {
  try {
    const projects = await Project.find({ createdBy: userId }).sort({ createdAt: -1 });
    return projects;
  } catch (error) {
    throw new Error("Error fetching projects: " + error.message);
  }
};


  export const getProjectById = async (projectId) => {
    try {
      const project = await Project.findById(projectId);
      if (!project) {
        throw new Error("Project not found");
      }
      return project;
    } catch (error) {
      throw new Error("Error fetching project: " + error.message);
    }
  };

  export const updateProject = async (projectId, updateData) => {
    try {
      const updatedProject = await Project.findByIdAndUpdate(
        projectId,
        { $set: updateData },
        { new: true, runValidators: true }
      );
  
      if (!updatedProject) {
        throw new Error("Project not found");
      }
  
      return updatedProject;
    } catch (error) {
      throw new Error("Error updating project: " + error.message);
    }
  };
  