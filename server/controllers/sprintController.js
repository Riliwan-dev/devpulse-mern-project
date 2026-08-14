const Sprint = require('../models/Sprint');
const Task = require('../models/Task');

// @desc    Get all sprints (optionally filtered by project)
// @route   GET /api/sprints
// @access  Private
const getSprints = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.project) filter.project = req.query.project;
    if (req.query.status) filter.status = req.query.status;

    const sprints = await Sprint.find(filter)
      .populate('project', 'name key color')
      .populate('createdBy', 'name email')
      .sort({ startDate: -1 });

    res.status(200).json({ success: true, count: sprints.length, data: sprints });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single sprint with task breakdown
// @route   GET /api/sprints/:id
// @access  Private
const getSprintById = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id)
      .populate('project', 'name key color')
      .populate('createdBy', 'name email');

    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    const tasks = await Task.find({ sprint: sprint._id })
      .populate('assignee', 'name avatarColor')
      .sort({ order: 1 });

    res.status(200).json({ success: true, data: { ...sprint.toObject(), tasks } });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new sprint
// @route   POST /api/sprints
// @access  Private/Admin
const createSprint = async (req, res, next) => {
  try {
    const { name, project, goal, startDate, endDate, status } = req.body;

    if (!name || !project || !startDate || !endDate) {
      return res
        .status(400)
        .json({ success: false, message: 'Name, project, startDate, and endDate are required' });
    }

    if (new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ success: false, message: 'End date must be after start date' });
    }

    const sprint = await Sprint.create({
      name,
      project,
      goal,
      startDate,
      endDate,
      status: status || 'planned',
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, message: 'Sprint created successfully', data: sprint });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a sprint (including retrospective notes)
// @route   PUT /api/sprints/:id
// @access  Private/Admin
const updateSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    const { name, goal, startDate, endDate, status, retrospective } = req.body;

    if (name) sprint.name = name;
    if (goal !== undefined) sprint.goal = goal;
    if (startDate) sprint.startDate = startDate;
    if (endDate) sprint.endDate = endDate;
    if (status) sprint.status = status;
    if (retrospective) sprint.retrospective = { ...sprint.retrospective.toObject(), ...retrospective };

    // Recompute committed/completed points from linked tasks
    const tasks = await Task.find({ sprint: sprint._id });
    sprint.committedPoints = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
    sprint.completedPoints = tasks
      .filter((t) => t.status === 'done')
      .reduce((sum, t) => sum + (t.storyPoints || 0), 0);

    await sprint.save();
    res.status(200).json({ success: true, message: 'Sprint updated successfully', data: sprint });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a sprint (unassigns tasks back to backlog)
// @route   DELETE /api/sprints/:id
// @access  Private/Admin
const deleteSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    await Task.updateMany({ sprint: sprint._id }, { $set: { sprint: null, status: 'backlog' } });
    await sprint.deleteOne();

    res.status(200).json({ success: true, message: 'Sprint deleted; tasks returned to backlog' });
  } catch (error) {
    next(error);
  }
};

// @desc    Velocity analytics across completed/active sprints for a project
// @route   GET /api/sprints/analytics/velocity?project=<id>
// @access  Private
const getVelocity = async (req, res, next) => {
  try {
    const filter = { status: { $in: ['completed', 'active'] } };
    if (req.query.project) filter.project = req.query.project;

    const sprints = await Sprint.find(filter).sort({ startDate: 1 });

    const velocity = sprints.map((s) => ({
      sprint: s.name,
      committed: s.committedPoints,
      completed: s.completedPoints
    }));

    res.status(200).json({ success: true, data: velocity });
  } catch (error) {
    next(error);
  }
};

// @desc    Burndown chart data for a specific sprint (ideal vs actual)
// @route   GET /api/sprints/:id/burndown
// @access  Private
const getBurndown = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    const tasks = await Task.find({ sprint: sprint._id });
    const totalPoints = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
    const durationDays = Math.max(
      1,
      Math.ceil((new Date(sprint.endDate) - new Date(sprint.startDate)) / (1000 * 60 * 60 * 24))
    );

    const idealBurnPerDay = totalPoints / durationDays;
    const today = new Date();

    const burndown = [];
    for (let day = 0; day <= durationDays; day++) {
      const currentDate = new Date(sprint.startDate);
      currentDate.setDate(currentDate.getDate() + day);

      const idealRemaining = Math.max(0, Math.round((totalPoints - idealBurnPerDay * day) * 10) / 10);

      let actualRemaining = null;
      if (currentDate <= today) {
        const pointsDoneByDate = tasks
          .filter((t) => t.status === 'done' && new Date(t.updatedAt) <= currentDate)
          .reduce((sum, t) => sum + (t.storyPoints || 0), 0);
        actualRemaining = totalPoints - pointsDoneByDate;
      }

      burndown.push({
        day: `Day ${day}`,
        date: currentDate.toISOString().split('T')[0],
        ideal: idealRemaining,
        actual: actualRemaining
      });
    }

    res.status(200).json({ success: true, data: { totalPoints, durationDays, burndown } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSprints,
  getSprintById,
  createSprint,
  updateSprint,
  deleteSprint,
  getVelocity,
  getBurndown
};
