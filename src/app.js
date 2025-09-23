import express from 'express';
import {workoutRoutes} from './routes/workouts.js';
import {userRoutes} from './routes/users.js';
const app = express();

app.use(express.json());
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


export default app;