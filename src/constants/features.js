export const PREDEFINED_FEATURES = [
  {
    key: 'create_project',
    label: 'Project Creation',
    description: 'Number of projects a user can create',
    hasLimit: true,
  },
  {
    key: 'resume_evaluation',
    label: 'Resume Evaluation',
    description: 'Number of resumes that can be evaluated',
    hasLimit: true,
  },
  {
    key: 'screening_question',
    label: 'Screening Questions',
    description: 'Access to screening questions feature',
    hasLimit: true,
  },
  // {
  //   key: 'edit_question',
  //   label: 'Editing Questions',
  //   description: 'Ability to edit predefined or custom questions',
  //   hasLimit: false,
  // },
  {
    key: 'transcript_analysis',
    label: 'Transcript Analysis',
    description: 'Number of transcripts that can be analyzed',
    hasLimit: true,
  },
  {
    key: 'download_profile',
    label: 'Download Profile',
    description: 'Ability to download candidate profiles',
    hasLimit: false,
  },
  {
    key: 'interview_scheduling',
    label: 'Interview Scheduling',
    description: 'Schedule interviews with candidates',
    hasLimit: true,
  },
];
