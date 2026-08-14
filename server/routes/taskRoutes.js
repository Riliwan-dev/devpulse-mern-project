const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  addComment,
  deleteTask,
  reorderTasks,
  exportTasksCSV
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/export/csv', exportTasksCSV);
router.put('/reorder', reorderTasks);

router.get('/', getTasks);
router.get('/:id', getTaskById);
router.post('/', createTask);
router.put('/:id', updateTask);
router.post('/:id/comments', addComment);
router.delete('/:id', authorize('admin'), deleteTask);

module.exports = router;
