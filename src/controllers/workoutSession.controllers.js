import { query } from "../config/db.js";

export const startWorkoutSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { workout_id } = req.body;

    if (!workout_id) {
      return res.status(400).json({
        message: "Workout ID is required"
      });
    }

    // Check if workout exists and belongs to user
    const workouts = await query(
      "SELECT * FROM workouts WHERE id = ? AND user_id = ? AND is_active = true",
      [workout_id, userId]
    );

    if (workouts.length === 0) {
      return res.status(404).json({
        message: "Workout not found"
      });
    }

    // Check if user has any active sessions
    const activeSessions = await query(
      "SELECT * FROM workout_sessions WHERE user_id = ? AND status = 'in_progress'",
      [userId]
    );

    if (activeSessions.length > 0) {
      return res.status(400).json({
        message: "You already have an active workout session. Please end it first.",
        active_session: activeSessions[0]
      });
    }

    // Start new session
    const result = await query(
      "INSERT INTO workout_sessions (user_id, workout_id, planned_duration) VALUES (?, ?, ?)",
      [userId, workout_id, workouts[0].duration]
    );

    res.status(201).json({
      message: "Workout session started",
      data: {
        session_id: result.insertId,
        workout_type: workouts[0].workout,
        planned_duration: workouts[0].duration,
        started_at: new Date(),
        status: 'in_progress'
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to start workout session",
      error: err.message
    });
  }
};

// End a workout session
export const endWorkoutSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { session_id } = req.params;

    // Get active session
    const sessions = await query(
      `SELECT ws.*, w.workout 
       FROM workout_sessions ws
       JOIN workouts w ON ws.workout_id = w.id
       WHERE ws.id = ? AND ws.user_id = ? AND ws.status = 'in_progress'`,
      [session_id, userId]
    );

    if (sessions.length === 0) {
      return res.status(404).json({
        message: "Active workout session not found"
      });
    }

    const session = sessions[0];
    const startedAt = new Date(session.started_at);
    const endedAt = new Date();
    const actualDuration = Math.round((endedAt - startedAt) / (1000 * 60)); // in minutes

    // Update session
    await query(
      `UPDATE workout_sessions 
       SET ended_at = NOW(), 
           actual_duration = ?, 
           status = 'completed' 
       WHERE id = ?`,
      [actualDuration, session_id]
    );

    // Calculate performance
    const performance = {
      planned: session.planned_duration,
      actual: actualDuration,
      difference: actualDuration - session.planned_duration,
      percentage: Math.round((actualDuration / session.planned_duration) * 100)
    };

    res.status(200).json({
      message: "Workout session completed",
      data: {
        session_id: parseInt(session_id),
        workout_type: session.workout,
        started_at: session.started_at,
        ended_at: endedAt,
        performance
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to end workout session",
      error: err.message
    });
  }
};

// Cancel a workout session
export const cancelWorkoutSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { session_id } = req.params;

    const result = await query(
      `UPDATE workout_sessions 
       SET status = 'cancelled', 
           ended_at = NOW() 
       WHERE id = ? AND user_id = ? AND status = 'in_progress'`,
      [session_id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Active workout session not found"
      });
    }

    res.status(200).json({
      message: "Workout session cancelled"
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to cancel workout session",
      error: err.message
    });
  }
};

// Get user's session history
export const getSessionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, offset = 0 } = req.query;

    const sessions = await query(
      `SELECT 
        ws.*,
        w.workout as workout_type,
        CASE 
          WHEN ws.status = 'completed' 
          THEN ROUND((ws.actual_duration / ws.planned_duration * 100), 2)
          ELSE NULL 
        END as completion_percentage
       FROM workout_sessions ws
       JOIN workouts w ON ws.workout_id = w.id
       WHERE ws.user_id = ?
       ORDER BY ws.started_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), parseInt(offset)]
    );

    res.status(200).json({
      message: "Session history fetched",
      data: sessions
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch session history",
      error: err.message
    });
  }
};

// Get enhanced workout stats with session data
export const getEnhancedStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Basic workout stats
    const workoutStats = await query(`
      SELECT 
        w.workout,
        COUNT(DISTINCT w.id) as workout_plans,
        COUNT(ws.id) as total_sessions,
        COUNT(CASE WHEN ws.status = 'completed' THEN 1 END) as completed_sessions,
        COUNT(CASE WHEN ws.status = 'cancelled' THEN 1 END) as cancelled_sessions,
        AVG(w.duration) as avg_planned_duration,
        AVG(ws.actual_duration) as avg_actual_duration,
        SUM(ws.actual_duration) as total_actual_minutes
      FROM workouts w
      LEFT JOIN workout_sessions ws ON w.id = ws.workout_id
      WHERE w.user_id = ? AND w.is_active = true
      GROUP BY w.workout
    `, [userId]);

    // Overall performance stats
    const performanceStats = await query(`
      SELECT 
        COUNT(*) as total_sessions,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
        AVG(CASE 
          WHEN status = 'completed' AND actual_duration IS NOT NULL 
          THEN (actual_duration / planned_duration * 100) 
        END) as avg_completion_rate,
        SUM(actual_duration) as total_workout_minutes
      FROM workout_sessions
      WHERE user_id = ?
    `, [userId]);

    // Recent performance trend (last 7 sessions)
    const recentTrend = await query(`
      SELECT 
        started_at,
        planned_duration,
        actual_duration,
        status,
        (actual_duration / planned_duration * 100) as completion_rate
      FROM workout_sessions
      WHERE user_id = ? AND status = 'completed'
      ORDER BY started_at DESC
      LIMIT 7
    `, [userId]);

    res.status(200).json({
      message: "Enhanced statistics fetched",
      data: {
        by_workout_type: workoutStats,
        overall_performance: performanceStats[0],
        recent_trend: recentTrend
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch enhanced stats",
      error: err.message
    });
  }
};