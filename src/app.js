import express from 'express';
import {workoutRoutes} from './routes/workouts.js';
import {userRoutes} from './routes/users.js';
import {sessionRoutes} from './routes/sessions.js';
import {healthRoutes} from './routes/health.js';
import cors from 'cors';
const app = express();

app.use(express.json());

app.use(cors({
    origin:'*',
}));

app.get('/test',(req,res)=>{
    console.log("FAA")
    res.status(201).json({
        message : "Success",
    });
});

// app.use((req, res, next) => {
//   res.status(404).json({
//     success: false,
//     error: "Endpoint not found",
//   });
// });

app.use('/api/workouts',workoutRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sessions',sessionRoutes); 
app.use('/api/health', healthRoutes);

export default app;