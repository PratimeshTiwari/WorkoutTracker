import express from 'express';
import * as healthController from '../controllers/health.controllers.js';
import { verifyToken } from '../middlewares/auth.middlewares.js';

const router = express.Router();

router.use(verifyToken);

router.get('/bmi', healthController.calculateBMI);
router.post('/calories', healthController.calculateCalories);
router.post('/workout-calories', healthController.calculateWorkoutCalories);
router.get('/summary', healthController.getHealthSummary);

export const healthRoutes = router;