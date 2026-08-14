const Project = require('../models/Project');
const Task = require('../models/Task');
const Sprint = require('../models/Sprint');

// @desc    Get all projects visible to the current user
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin' ? {} : { $or: [{ owner: req.user._id }, { members: req.user._id }] };

    const projects = await Project.find(filter)
      .populate('owner', 'name email avatarColor role')
      .populate('members', 'name email avatarColor role')
      .sort({ createdAt: -1 });

    // Attach lightweight task-count stats per project
    const projectsWithStats = await Promise.all(
      projects.map(async (project) => {
        const totalTasks = await Task.countDocuments({ project: project._id });
        const doneTasks = await Task.countDocuments({ project: project._id, status: 'done' });
        return {
          ...project.toObject(),
          stats: { totalTasks, doneTasks, progress: totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0 }
        };
      })
    );

    res.status(200).json({ success: true, count: projectsWithStats.length, data: projectsWithStats });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single project by ID
// @route   GET /api/projects/:id
// @access  Private
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatarColor role')
      .populate('members', 'name email avatarColor role');

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.status(200).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private/Admin
const createProject = async (req, res, next) => {
  try {
    const { name, key, description, repository, color, members, status } = req.body;

    if (!name || !key) {
      return res.status(400).json({ success: false, message: 'Project name and key are required' });
    }

    const existingKey = await Project.findOne({ key: key.toUpperCase() });
    if (existingKey) {
      return res.status(409).json({ success: false, message: `Project key "${key.toUpperCase()}" is already in use` });
    }

    const project = await Project.create({
      name,
      key: key.toUpperCase(),
      description,
      repository,
      color,
      status,
      owner: req.user._id,
      members: members && members.length ? members : [req.user._id]
    });

    const populated = await project.populate([
      { path: 'owner', select: 'name email avatarColor role' },
      { path: 'members', select: 'name email avatarColor role' }
    ]);

    res.status(201).json({ success: true, message: 'Project created successfully', data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private/Admin
const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { name, description, repository, color, status, members } = req.body;

    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (repository !== undefined) project.repository = repository;
    if (color) project.color = color;
    if (status) project.status = status;
    if (members) project.members = members;

    await project.save();
    const populated = await project.populate([
      { path: 'owner', select: 'name email avatarColor role' },
      { path: 'members', select: 'name email avatarColor role' }
    ]);

    res.status(200).json({ success: true, message: 'Project updated successfully', data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a project (cascades sprints + tasks)
// @route   DELETE /api/projects/:id
// @access  Private/Admin
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    await Task.deleteMany({ project: project._id });
    await Sprint.deleteMany({ project: project._id });
    await project.deleteOne();

    res.status(200).json({ success: true, message: 'Project and all associated data deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProjects, getProjectById, createProject, updateProject, deleteProject };
