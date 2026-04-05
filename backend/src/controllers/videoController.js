import fs from 'node:fs';
import path from 'node:path';
import { Video } from '../models/Video.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { assertVideoAccess } from '../services/videoAccessService.js';
import { queueVideoProcessing } from '../services/videoProcessor.js';

const serializeVideo = (video) => ({
  id: video._id.toString(),
  title: video.title,
  originalName: video.originalName,
  filename: video.filename,
  size: video.size,
  mimeType: video.mimeType,
  durationSeconds: video.durationSeconds,
  status: video.status,
  progress: video.progress,
  sensitivity: video.sensitivity,
  sensitivityReason: video.sensitivityReason,
  uploader: video.uploader,
  tenantId: video.tenantId,
  streamReady: video.streamReady,
  createdAt: video.createdAt,
  updatedAt: video.updatedAt,
});

export const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Video file is required');
  }

  const title = req.body.title?.trim() || req.file.originalname;

  const video = await Video.create({
    title,
    originalName: req.file.originalname,
    filename: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploader: req.user._id,
    tenantId: req.user.tenantId,
    status: 'uploaded',
    progress: 5,
  });

  queueVideoProcessing({ videoId: video._id, io: req.app.get('io') });

  res.status(201).json({ video: serializeVideo(video) });
});

export const listVideos = asyncHandler(async (req, res) => {
  const query = req.user.role === 'admin' ? {} : { tenantId: req.user.tenantId };

  if (req.query.status) {
    query.status = req.query.status;
  }

  if (req.query.sensitivity) {
    query.sensitivity = req.query.sensitivity;
  }

  const videos = await Video.find(query).populate('uploader', 'name email role').sort({ createdAt: -1 });

  res.json({ videos: videos.map(serializeVideo) });
});

export const getVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.videoId).populate('uploader', 'name email role');

  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  assertVideoAccess(req.user, video);

  res.json({ video: serializeVideo(video) });
});

export const deleteVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.videoId);

  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  assertVideoAccess(req.user, video);

  if (req.user.role === 'viewer') {
    throw new ApiError(403, 'Viewer role cannot delete videos');
  }

  await video.deleteOne();
  res.json({ message: 'Video deleted' });
});

export const getVideoStatus = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.videoId);

  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  assertVideoAccess(req.user, video);

  res.json({
    id: video._id.toString(),
    status: video.status,
    progress: video.progress,
    sensitivity: video.sensitivity,
    sensitivityReason: video.sensitivityReason,
    streamReady: video.streamReady,
  });
});

export const updateVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.videoId);

  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  assertVideoAccess(req.user, video);

  if (req.user.role === 'viewer') {
    throw new ApiError(403, 'Viewer role cannot update videos');
  }

  const { title } = req.body;

  if (!title || !title.trim()) {
    throw new ApiError(400, 'title is required');
  }

  video.title = title.trim();
  await video.save();

  res.json({ video: serializeVideo(video) });
});

export const streamVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.videoId);

  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  assertVideoAccess(req.user, video);

  if (!video.streamReady || !video.processedFilename) {
    throw new ApiError(409, 'Video is not ready for streaming');
  }

  const videoPath = path.join(env.uploadDir, 'processed', video.processedFilename);

  if (!fs.existsSync(videoPath)) {
    throw new ApiError(404, 'Processed file not found');
  }

  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (!range) {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(videoPath).pipe(res);
    return;
  }

  const [startToken, endToken] = range.replace(/bytes=/, '').split('-');
  const start = Number(startToken);
  const end = endToken ? Number(endToken) : Math.min(start + 1024 * 1024, fileSize - 1);

  if (Number.isNaN(start) || start >= fileSize) {
    throw new ApiError(416, 'Requested range not satisfiable');
  }

  const chunkSize = end - start + 1;
  const stream = fs.createReadStream(videoPath, { start, end });

  res.writeHead(206, {
    'Content-Range': `bytes ${start}-${end}/${fileSize}`,
    'Accept-Ranges': 'bytes',
    'Content-Length': chunkSize,
    'Content-Type': 'video/mp4',
  });

  stream.pipe(res);
});
