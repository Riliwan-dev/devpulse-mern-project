const User = require('../models/User');
const Task = require('../models/Task');

// @desc    Get all team members
// @route   GET /api/users
// @access  Private
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ name: 1 });
    res.status(200).json({ success: true, count: users.length, data: users.map((u) => u.toSafeObject()) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single user's profile + workload stats
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const assignedTasks = await Task.countDocuments({ assignee: user._id, status: { $ne: 'done' } });
    const completedTasks = await Task.countDocuments({ assignee: user._id, status: 'done' });

    res.status(200).json({
      success: true,
      data: { ...user.toSafeObject(), assignedTasks, completedTasks }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own profile or (admin) another user's role/status
// @route   PUT /api/users/:id
// @access  Private
const updateUser = async (req, res, next) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isSelf = target._id.toString() === req.user._id.toString();
    if (!isSelf && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You may only edit your own profile' });
    }

    const { name, title, avatarColor, role, isActive } = req.body;

    if (name) target.name = name;
    if (title) target.title = title;
    if (avatarColor) target.avatarColor = avatarColor;

    // Only admins can change role/active status, and never on themselves
    // to avoid an admin locking themselves out.
    if (req.user.role === 'admin' && !isSelf) {
      if (role) target.role = role;
      if (typeof isActive === 'boolean') target.isActive = isActive;
    }

    await target.save();
    res.status(200).json({ success: true, message: 'User updated', data: target.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a user (admin only)
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    await user.deleteOne();
    await Task.updateMany({ assignee: user._id }, { $set: { assignee: null } });

    res.status(200).json({ success: true, message: 'User removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserById, updateUser, deleteUser };
