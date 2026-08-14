const express = require('express');
const router = express.Router();
const {
  getSprints,
  getSprintById,
  createSprint,
  updateSprint,
  deleteSprint,
  getVelocity,
  getBurndown
} = require('../controllers/sprintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/analytics/velocity', getVelocity);
router.get('/:id/burndown', getBurndown);

router.get('/', getSprints);
router.get('/:id', getSprintById);
router.post('/', authorize('admin'), createSprint);
router.put('/:id', authorize('admin'), updateSprint);
router.delete('/:id', authorize('admin'), deleteSprint);

module.exports = router;
