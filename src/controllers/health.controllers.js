// src/controllers/health.controllers.js
import { query } from "../config/db.js";

// Calculate BMI
export const calculateBMI = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user data
    const users = await query(
      "SELECT weight, height FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const { weight, height } = users[0];

    if (!weight || !height) {
      return res.status(400).json({
        message: "Weight and height are required in your profile"
      });
    }

    // BMI = weight(kg) / (height(m))^2
    const heightInMeters = height / 100; // convert cm to meters
    const bmi = parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(2));

    // BMI Categories
    let category, healthRisk, recommendation;
    
    if (bmi < 18.5) {
      category = "Underweight";
      healthRisk = "Low";
      recommendation = "Consider increasing caloric intake with nutrient-dense foods";
    } else if (bmi >= 18.5 && bmi < 25) {
      category = "Normal weight";
      healthRisk = "Minimal";
      recommendation = "Maintain current lifestyle with regular exercise";
    } else if (bmi >= 25 && bmi < 30) {
      category = "Overweight";
      healthRisk = "Moderate";
      recommendation = "Consider increasing physical activity and monitoring calorie intake";
    } else if (bmi >= 30 && bmi < 35) {
      category = "Obesity Class I";
      healthRisk = "High";
      recommendation = "Consult healthcare provider for weight management plan";
    } else if (bmi >= 35 && bmi < 40) {
      category = "Obesity Class II";
      healthRisk = "Very High";
      recommendation = "Seek medical advice for comprehensive weight loss program";
    } else {
      category = "Obesity Class III";
      healthRisk = "Extremely High";
      recommendation = "Urgent medical consultation recommended";
    }

    res.status(200).json({
      message: "BMI calculated successfully",
      data: {
        bmi,
        category,
        healthRisk,
        recommendation,
        measurements: {
          weight: `${weight} kg`,
          height: `${height} cm`
        }
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to calculate BMI",
      error: err.message
    });
  }
};

// Calculate daily calorie needs
export const calculateCalories = async (req, res) => {
  try {
    const userId = req.user.id;
    const { gender = "male", activityLevel = "moderate" } = req.body;

    // Get user data
    const users = await query(
      "SELECT age, weight, height FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const { age, weight, height } = users[0];

    if (!age || !weight || !height) {
      return res.status(400).json({
        message: "Age, weight, and height are required in your profile"
      });
    }

    // Calculate BMR using Harris-Benedict equation
    let bmr;
    if (gender.toLowerCase() === "male") {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }

    // Activity multipliers
    const activityMultipliers = {
      sedentary: 1.2,        // Little or no exercise
      light: 1.375,          // Light exercise 1-3 days/week
      moderate: 1.55,        // Moderate exercise 3-5 days/week
      active: 1.725,         // Hard exercise 6-7 days/week
      veryActive: 1.9        // Very hard exercise & physical job
    };

    const multiplier = activityMultipliers[activityLevel] || 1.55;
    const dailyCalories = Math.round(bmr * multiplier);

    // Calculate calories for different goals
    const calorieGoals = {
      maintenance: dailyCalories,
      mildWeightLoss: Math.round(dailyCalories * 0.9),      // 10% deficit
      weightLoss: Math.round(dailyCalories * 0.8),          // 20% deficit
      extremeWeightLoss: Math.round(dailyCalories * 0.7),   // 30% deficit
      mildWeightGain: Math.round(dailyCalories * 1.1),      // 10% surplus
      weightGain: Math.round(dailyCalories * 1.2)           // 20% surplus
    };

    res.status(200).json({
      message: "Calorie needs calculated successfully",
      data: {
        bmr: Math.round(bmr),
        dailyCalories,
        activityLevel,
        goals: calorieGoals,
        profile: {
          age,
          weight: `${weight} kg`,
          height: `${height} cm`,
          gender
        },
        recommendations: {
          protein: `${Math.round(weight * 0.8)}-${Math.round(weight * 1.2)}g`,
          water: `${Math.round(weight * 35)}ml`,
          steps: activityLevel === "sedentary" ? "5,000-7,000" : "8,000-10,000"
        }
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to calculate calories",
      error: err.message
    });
  }
};

// Calculate calories burned per workout
export const calculateWorkoutCalories = async (req, res) => {
  try {
    const userId = req.user.id;
    const { workout_type, duration } = req.body;

    if (!workout_type || !duration) {
      return res.status(400).json({
        message: "Workout type and duration are required"
      });
    }

    // Get user weight
    const users = await query(
      "SELECT weight FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0 || !users[0].weight) {
      return res.status(400).json({
        message: "Weight is required in your profile"
      });
    }

    const weight = users[0].weight;

    // MET (Metabolic Equivalent) values for activities
    const metValues = {
      RUNNING: 9.8,      // 6 mph pace
      JOGGING: 7.0,      // 5 mph pace
      SWIMMING: 8.0,     // moderate pace
      WALKING: 3.5,      // 3.5 mph pace
      CYCLING: 7.5,      // 12-14 mph
      WEIGHTLIFTING: 6.0,
      YOGA: 3.0,
      HIIT: 12.0
    };

    const met = metValues[workout_type.toUpperCase()] || 5.0;
    
    // Calories burned = MET × weight (kg) × duration (hours)
    const caloriesBurned = Math.round(met * weight * (duration / 60));

    // Get historical data for comparison
    const avgSessionData = await query(`
      SELECT 
        AVG(ws.actual_duration) as avg_duration,
        COUNT(*) as total_sessions
      FROM workout_sessions ws
      JOIN workouts w ON ws.workout_id = w.id
      WHERE ws.user_id = ? AND w.workout = ? AND ws.status = 'completed'
    `, [userId, workout_type.toUpperCase()]);

    res.status(200).json({
      message: "Workout calories calculated",
      data: {
        workout_type: workout_type.toUpperCase(),
        duration: `${duration} minutes`,
        caloriesBurned,
        caloriesPerMinute: parseFloat((caloriesBurned / duration).toFixed(2)),
        equivalentTo: {
          apples: Math.round(caloriesBurned / 95),
          chocolate: Math.round(caloriesBurned / 50),
          rice_bowls: Math.round(caloriesBurned / 200)
        },
        historicalData: {
          avgDuration: avgSessionData[0].avg_duration || 0,
          totalSessions: avgSessionData[0].total_sessions || 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to calculate workout calories",
      error: err.message
    });
  }
};

// Get weekly health summary
export const getHealthSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user profile
    const users = await query(
      "SELECT age, weight, height FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const { age, weight, height } = users[0];

    // Calculate BMI
    const heightInMeters = height / 100;
    const bmi = parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(2));

    // Get workout stats for last 7 days
    const weeklyStats = await query(`
      SELECT 
        COUNT(*) as total_workouts,
        SUM(actual_duration) as total_minutes,
        AVG(actual_duration) as avg_duration
      FROM workout_sessions
      WHERE user_id = ? 
        AND status = 'completed'
        AND started_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    `, [userId]);

    // Estimate weekly calories burned (simplified)
    const avgMET = 7.0; // Average MET for mixed activities
    const weeklyCaloriesBurned = Math.round(
      avgMET * weight * (weeklyStats[0].total_minutes / 60)
    );

    res.status(200).json({
      message: "Health summary generated",
      data: {
        profile: {
          age,
          weight: `${weight} kg`,
          height: `${height} cm`,
          bmi: {
            value: bmi,
            status: bmi < 18.5 ? "Underweight" : 
                    bmi < 25 ? "Normal" : 
                    bmi < 30 ? "Overweight" : "Obese"
          }
        },
        weeklyActivity: {
          workouts: weeklyStats[0].total_workouts || 0,
          totalMinutes: weeklyStats[0].total_minutes || 0,
          avgDuration: Math.round(weeklyStats[0].avg_duration || 0),
          estimatedCaloriesBurned: weeklyCaloriesBurned
        },
        recommendations: {
          dailyWater: `${Math.round(weight * 35)}ml`,
          dailyProtein: `${Math.round(weight * 0.8)}-${Math.round(weight * 1.2)}g`,
          weeklyExercise: "150 minutes moderate or 75 minutes vigorous"
        }
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to generate health summary",
      error: err.message
    });
  }
};