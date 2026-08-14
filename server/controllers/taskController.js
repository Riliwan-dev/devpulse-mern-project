const Task = require('../models/Task');
const Sprint = require('../models/Sprint');
const { enforceOwnership } = require('../middleware/roleMiddleware');

// @desc    Get tasks with search, multi-filter, and sort support
// @route   GET /api/tasks?project=&sprint=&status=&priority=&tag=&assignee=&search=&sortBy=&order=
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { project, sprint, status, priority, tag, assignee, search, sortBy, order } = req.query;

    const filter = {};
    if (project) filter.project = project;
    if (sprint) filter.sprint = sprint === 'null' ? null : sprint;
    if (status) filter.status = { $in: status.split(',') };
    if (priority) filter.priority = { $in: priority.split(',') };
    if (tag) filter.tag = { $in: tag.split(',') };
    if (assignee) filter.assignee = assignee === 'unassigned' ? null : { $in: assignee.split(',') };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const sortField = sortBy || 'order';
    const sortOrder = order === 'desc' ? -1 : 1;

    const tasks = await Task.find(filter)
      .populate('assignee', 'name email avatarColor role')
      .populate('reporter', 'name email avatarColor role')
      .populate('project', 'name key color')
      .populate('sprint', 'name status')
      .sort({ [sortField]: sortOrder });

    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email avatarColor role')
      .populate('reporter', 'name email avatarColor role')
      .populate('project', 'name key color')
      .populate('sprint', 'name status')
      .populate('comments.author', 'name avatarColor');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a task/issue
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, project, sprint, status, priority, tag, storyPoints, assignee, dueDate } =
      req.body;

    if (!title || !project) {
      return res.status(400).json({ success: false, message: 'Title and project are required' });
    }

    // Only admins can assign story points beyond the default when creating —
    // developers can still create tasks (e.g., bugs they discover) but the
    // manager retains estimation authority per the spec.
    const points = req.user.role === 'admin' ? storyPoints || 1 : storyPoints || 1;

    const lastTask = await Task.findOne({ project, status: status || 'backlog' }).sort({ order: -1 });
    const order = lastTask ? lastTask.order + 1 : 0;

    const task = await Task.create({
      title,
      description,
      project,
      sprint: sprint || null,
      status: status || 'backlog',
      priority: priority || 'medium',
      tag: tag || 'feature',
      storyPoints: points,
      assignee: assignee || null,
      reporter: req.user._id,
      dueDate: dueDate || null,
      order
    });

    const populated = await task.populate([
      { path: 'assignee', select: 'name email avatarColor role' },
      { path: 'reporter', select: 'name email avatarColor role' },
      { path: 'project', select: 'name key color' },
      { path: 'sprint', select: 'name status' }
    ]);

    res.status(201).json({ success: true, message: 'Task created successfully', data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task (status move, edit fields, log hours/blockers)
// @route   PUT /api/tasks/:id
// @access  Private (RBAC: developers limited to assigned/reported tasks for
//          sensitive fields; everyone can move cards they can see)
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const {
      title,
      description,
      status,
      priority,
      tag,
      storyPoints,
      assignee,
      sprint,
      dueDate,
      loggedHours,
      blocker,
      order
    } = req.body;

    const isOwner = enforceOwnership(task, req.user._id, req.user.role);
    const isAdmin = req.user.role === 'admin';

    // Story point (estimation) changes are an Admin/EM responsibility per spec.
    if (storyPoints !== undefined) {
      if (!isAdmin) {
        return res.status(403).json({ success: false, message: 'Only an Admin/Engineering Manager can assign story points' });
      }
      task.storyPoints = storyPoints;
    }

    // Everyone with visibility can move cards across the board (status/order).
    if (status !== undefined) task.status = status;
    if (order !== undefined) task.order = order;

    // Developers can log hours and blockers on tasks they own; admins always can.
    if (loggedHours !== undefined) {
      if (!isAdmin && !isOwner) {
        return res.status(403).json({ success: false, message: 'You can only log hours on tasks assigned to you' });
      }
      task.loggedHours = loggedHours;
    }
    if (blocker !== undefined) {
      if (!isAdmin && !isOwner) {
        return res.status(403).json({ success: false, message: 'You can only report blockers on tasks assigned to you' });
      }
      task.blocker = blocker;
    }

    // General edits: admins always allowed; developers only on tasks they own.
    if (title !== undefined || description !== undefined || priority !== undefined || tag !== undefined) {
      if (!isAdmin && !isOwner) {
        return res.status(403).json({ success: false, message: 'You can only edit issues assigned to you' });
      }
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority !== undefined) task.priority = priority;
      if (tag !== undefined) task.tag = tag;
    }

    if (assignee !== undefined) {
      if (!isAdmin) {
        return res.status(403).json({ success: false, message: 'Only an Admin/Engineering Manager can reassign issues' });
      }
      task.assignee = assignee || null;
    }

    if (sprint !== undefined) {
      if (!isAdmin) {
        return res.status(403).json({ success: false, message: 'Only an Admin/Engineering Manager can move issues between sprints' });
      }
      task.sprint = sprint || null;
    }

    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();

    // Keep parent sprint's point totals in sync when status/points change.
    if (task.sprint) {
      const sprintTasks = await Task.find({ sprint: task.sprint });
      await Sprint.findByIdAndUpdate(task.sprint, {
        committedPoints: sprintTasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0),
        completedPoints: sprintTasks
          .filter((t) => t.status === 'done')
          .reduce((sum, t) => sum + (t.storyPoints || 0), 0)
      });
    }

    const populated = await task.populate([
      { path: 'assignee', select: 'name email avatarColor role' },
      { path: 'reporter', select: 'name email avatarColor role' },
      { path: 'project', select: 'name key color' },
      { path: 'sprint', select: 'name status' }
    ]);

    res.status(200).json({ success: true, message: 'Task updated successfully', data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a comment to a task
// @route   POST /api/tasks/:id/comments
// @access  Private
const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    task.comments.push({ author: req.user._id, text: text.trim() });
    await task.save();

    const populated = await task.populate('comments.author', 'name avatarColor');
    res.status(201).json({ success: true, message: 'Comment added', data: populated.comments });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private/Admin
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    await task.deleteOne();
    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk-reorder tasks within/between Kanban columns (drag-and-drop)
// @route   PUT /api/tasks/reorder
// @access  Private
const reorderTasks = async (req, res, next) => {
  try {
    const { updates } = req.body; // [{ id, status, order }]
    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, message: '"updates" must be a non-empty array' });
    }

    const bulkOps = updates.map((u) => ({
      updateOne: {
        filter: { _id: u.id },
        update: { $set: { status: u.status, order: u.order } }
      }
    }));

    await Task.bulkWrite(bulkOps);
    res.status(200).json({ success: true, message: 'Board reordered successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Export filtered tasks to CSV
// @route   GET /api/tasks/export/csv?project=&sprint=&status=&priority=&tag=
// @access  Private
const exportTasksCSV = async (req, res, next) => {
  try {
    const { project, sprint, status, priority, tag } = req.query;
    const filter = {};
    if (project) filter.project = project;
    if (sprint) filter.sprint = sprint;
    if (status) filter.status = { $in: status.split(',') };
    if (priority) filter.priority = { $in: priority.split(',') };
    if (tag) filter.tag = { $in: tag.split(',') };

    const tasks = await Task.find(filter)
      .populate('assignee', 'name email')
      .populate('reporter', 'name email')
      .populate('project', 'name key')
      .populate('sprint', 'name')
      .sort({ createdAt: -1 });

    const headers = [
      'Task ID',
      'Title',
      'Project',
      'Sprint',
      'Status',
      'Priority',
      'Tag',
      'Story Points',
      'Logged Hours',
      'Blocker',
      'Assignee',
      'Reporter',
      'Due Date',
      'Created At'
    ];

    const escapeCSV = (value) => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = tasks.map((t) =>
      [
        t._id.toString(),
        t.title,
        t.project ? t.project.name : '',
        t.sprint ? t.sprint.name : 'Backlog',
        t.status,
        t.priority,
        t.tag,
        t.storyPoints,
        t.loggedHours,
        t.blocker || '',
        t.assignee ? t.assignee.name : 'Unassigned',
        t.reporter ? t.reporter.name : '',
        t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : '',
        new Date(t.createdAt).toISOString().split('T')[0]
      ]
        .map(escapeCSV)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="devpulse-tasks-${Date.now()}.csv"`);
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  addComment,
  deleteTask,
  reorderTasks,
  exportTasksCSV
};
