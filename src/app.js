import express from 'express';
import {workoutRoutes} from './routes/workouts.js';
import {userRoutes} from './routes/users.js';
const app = express();

app.use(express.json());
app.use('/api/workouts',workoutRoutes);
app.use('/api/users', userRoutes);


export default app;