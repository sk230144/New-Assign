import { Router } from 'express';
import {
  deleteVideo,
  getVideo,
  getVideoStatus,
  listVideos,
  streamVideo,
  updateVideo,
  uploadVideo as uploadVideoController,
} from '../controllers/videoController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { uploadVideo } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', listVideos);
router.get('/:videoId', getVideo);
router.get('/:videoId/status', getVideoStatus);
router.get('/:videoId/stream', streamVideo);
router.patch('/:videoId', authorize('editor', 'admin'), updateVideo);
router.post('/upload', authorize('editor', 'admin'), uploadVideo.single('video'), uploadVideoController);
router.delete('/:videoId', authorize('editor', 'admin'), deleteVideo);

export default router;
