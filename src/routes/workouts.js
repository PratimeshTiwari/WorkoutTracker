import express from 'express';
import * as controllerFn from '../controllers/workout.controllers.js';
import { verifyToken } from '../middlewares/auth.middlewares.js';

const router = express.Router();
router.use(verifyToken);
router.get('/', controllerFn.getAllWorkouts);
router.get('/stats', controllerFn.getWorkoutStats); 
router.get('/:id', controllerFn.getSingleWorkout);
router.post('/', controllerFn.addWorkout);
router.patch('/:id', controllerFn.updateWorkout); 
router.delete('/:id', controllerFn.deleteWorkout); 

export const workoutRoutes = router;