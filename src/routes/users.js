import express from 'express';
import * as userController from '../controllers/user.controllers.js';
import { verifyToken } from '../middlewares/auth.middlewares.js';

const router = express.Router();

router.post('/register', userController.register);
router.post('/login', userController.login);

router.get('/profile', verifyToken, userController.getProfile);
router.patch('/profile', verifyToken, userController.updateProfile);
router.patch('/change-password', verifyToken, userController.changePassword);

export const userRoutes = router;