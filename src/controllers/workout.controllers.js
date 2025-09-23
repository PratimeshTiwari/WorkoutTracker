// src/controllers/workout.controllers.js
import { query } from "../config/db.js";

// Get all workouts for logged-in user
export const getAllWorkouts = async (req, res) => {
  try {
    const userId = req.user.id; // From JWT middleware
    
    const results = await query(
      "SELECT * FROM workouts WHERE user_id = ? AND is_active = true ORDER BY createdAt DESC",
      [userId]
    );
    
    res.status(200).json({
      message: "All workouts fetched",
      count: results.length,
      data: results
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch workouts",
      error: err.message
    });
  }
};

// Get single workout (verify ownership)
export const getSingleWorkout = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const results = await query(
      "SELECT * FROM workouts WHERE id = ? AND user_id = ? AND is_active = true", 
      [id, userId]
    );
    
    if (results.length === 0) {
      return res.status(404).json({
        message: "Workout not found"
      });
    }
    
    res.status(200).json({
      message: "Workout fetched",
      data: results[0]
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch workout",
      error: err.message
    });
  }
};

// Add new workout for logged-in user
export const addWorkout = async (req, res) => {
  try {
    const { workout, duration } = req.body;
    // const { workout } = req.body;
    const userId = req.user.id;
    
    // Validate
    // if (!workout || !duration) {
    //   return res.status(400).json({
    //     message: "Workout type and duration are required"
    //   });
    // }
    
    // const validWorkouts = ['HIPS_', 'RUNNING', 'JOGGING'];
    // if (!validWorkouts.includes(workout.toUpperCase())) {
    //   return res.status(400).json({
    //     message: "Invalid workout type"
    //   });
    // }
    
    const result = await query(
      "INSERT INTO workouts (workout, duration, user_id) VALUES (?, ?, ?)",
      [workout, duration, userId]
    );

    // const result = await query(
    //   "INSERT INTO workouts (workout, user_id) VALUES (?,?)",
    //   [workout, userId]
    // );
    
    res.status(201).json({
      message: "Workout added successfully",
      data: {
        workout : workout,
        // workout: workout.toUpperCase(),
        user_id: userId,
        duration : duration,
        is_active: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to add workout",
      error: err.message
    });
  }
};

// Update workout (verify ownership)
export const updateWorkout = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { workout, duration } = req.body;
    
    // Check ownership
    const existing = await query(
      "SELECT * FROM workouts WHERE id = ? AND user_id = ? AND is_active = true", 
      [id, userId]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({
        message: "Workout not found"
      });
    }
    
    // Build update query
    const updates = [];
    const values = [];
    
    if (workout) {
      const validWorkouts = ['SWIMMING', 'RUNNING', 'JOGGING'];
      if (!validWorkouts.includes(workout.toUpperCase())) {
        return res.status(400).json({
          message: "Invalid workout type"
        });
      }
      updates.push("workout = ?");
      values.push(workout.toUpperCase());
    }
    
    if (duration) {
      updates.push("duration = ?");
      values.push(duration);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        message: "Nothing to update"
      });
    }
    
    values.push(id, userId);
    
    await query(
      `UPDATE workouts SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
      values
    );
    
    res.status(200).json({
      message: "Workout updated successfully"
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to update workout",
      error: err.message
    });
  }
};

// Delete workout (verify ownership)
export const deleteWorkout = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const result = await query(
      "UPDATE workouts SET is_active = false WHERE id = ? AND user_id = ? AND is_active = true",
      [id, userId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Workout not found"
      });
    }
    
    res.status(200).json({
      message: "Workout deleted successfully"
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to delete workout",
      error: err.message
    });
  }
};

// Get workout statistics for user
export const getWorkoutStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const stats = await query(`
      SELECT 
        workout,
        COUNT(*) as count,
        SUM(duration) as total_duration,
        AVG(duration) as avg_duration
      FROM workouts 
      WHERE user_id = ? AND is_active = true 
      GROUP BY workout
    `, [userId]);
    
    const totalStats = await query(`
      SELECT 
        COUNT(*) as total_workouts,
        SUM(duration) as total_duration
      FROM workouts 
      WHERE user_id = ? AND is_active = true
    `, [userId]);
    
    res.status(200).json({
      message: "Workout statistics fetched",
      data: {
        by_type: stats,
        totals: totalStats[0]
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch statistics",
      error: err.message
    });
  }
};