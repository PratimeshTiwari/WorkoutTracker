import express from 'express';
import * as sessionController from '../controllers/workoutSession.controllers.js';
import { verifyToken } from '../middlewares/auth.middlewares.js';

const router = express.Router();

router.use(verifyToken);

router.post('/start', sessionController.startWorkoutSession);
router.patch('/:session_id/end', sessionController.endWorkoutSession);
router.patch('/:session_id/cancel', sessionController.cancelWorkoutSession);
router.get('/history', sessionController.getSessionHistory);
router.get('/stats', sessionController.getEnhancedStats);

export const sessionRoutes = router;