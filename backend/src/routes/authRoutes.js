import { Router } from 'express';
import { listUsers, login, me, register } from '../controllers/authController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);
router.get('/users', protect, authorize('editor', 'admin'), listUsers);

export default router;
