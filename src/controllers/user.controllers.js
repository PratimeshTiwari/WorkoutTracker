import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import {JWT_SECRET} from '../constants.js';

export const register = async (req, res) => {
  try {
    const { name, email, password, age, weight, height } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required"
      });
    }

    const existingUser = await query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: "User with this email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await query(
      "INSERT INTO users (name, email, password, age, weight, height) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, hashedPassword, age || null, weight || null, height || null]
    );

    const token = jwt.sign(
      { id: result.insertId, email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: "User registered successfully",
      data: {
        id: result.insertId,
        name,
        email,
        token
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Registration failed",
      error: err.message
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const users = await query(
      "SELECT * FROM users WHERE email = ? AND is_active = true",
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const user = users[0];

    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    delete user.password;

    res.status(200).json({
      message: "Login successful",
      data: {
        ...user,
        token
      }
    });
  } catch (err) {
    res.status(500).json({
      message: "Login failed",
      error: err.message
    });
  }
};

export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const users = await query(
      "SELECT id, name, email, age, weight, height, createdAt, updatedAt FROM users WHERE id = ? AND is_active = true",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      data: users[0]
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: err.message
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, age, weight, height } = req.body;

    const updates = [];
    const values = [];

    if (name) {
      updates.push("name = ?");
      values.push(name);
    }
    if (age !== undefined) {
      updates.push("age = ?");
      values.push(age);
    }
    if (weight !== undefined) {
      updates.push("weight = ?");
      values.push(weight);
    }
    if (height !== undefined) {
      updates.push("height = ?");
      values.push(height);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        message: "Nothing to update"
      });
    }

    values.push(userId);

    await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ? AND is_active = true`,
      values
    );

    res.status(200).json({
      message: "Profile updated successfully"
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to update profile",
      error: err.message
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required"
      });
    }

    const users = await query(
      "SELECT password FROM users WHERE id = ?",
      [userId]
    );

    const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
    
    if (!isValidPassword) {
      return res.status(401).json({
        message: "Current password is incorrect"
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await query(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );

    res.status(200).json({
      message: "Password changed successfully"
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to change password",
      error: err.message
    });
  }
};