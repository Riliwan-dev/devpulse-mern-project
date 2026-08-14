/**
 * Restricts a route to one or more roles.
 * Usage: router.delete('/:id', protect, authorize('admin'), deleteProject)
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized — please log in' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied — requires one of the following roles: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
};

/**
 * Row-level ownership check for tasks: an admin may act on any task,
 * a developer may only mutate tasks they are assigned to or reported.
 * Expects req.resource (the loaded Mongoose document) to be set by a
 * preceding loader, OR falls back to checking req.body/query.
 */
const enforceOwnership = (resource, userId, role) => {
  if (role === 'admin') return true;
  if (!resource) return false;

  const assigneeId = resource.assignee ? resource.assignee.toString() : null;
  const reporterId = resource.reporter ? resource.reporter.toString() : null;

  return assigneeId === userId.toString() || reporterId === userId.toString();
};

module.exports = { authorize, enforceOwnership };
