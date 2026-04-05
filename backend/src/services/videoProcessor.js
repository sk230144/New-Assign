import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { Video } from '../models/Video.js';

const processingSteps = [
  { status: 'validating', progress: 10 },
  { status: 'stored', progress: 25 },
  { status: 'analyzing', progress: 60 },
  { status: 'optimizing', progress: 85 },
];

const flaggedKeywords = ['violence', 'adult', 'graphic', 'sensitive', 'weapon'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const emitVideoUpdate = (io, video) => {
  io?.to(`tenant:${video.tenantId}`).emit('video:update', {
    id: video._id.toString(),
    status: video.status,
    progress: video.progress,
    sensitivity: video.sensitivity,
    sensitivityReason: video.sensitivityReason,
    streamReady: video.streamReady,
  });
};

const analyzeSensitivity = (video) => {
  const normalizedTitle = `${video.title} ${video.originalName}`.toLowerCase();
  const keywordMatch = flaggedKeywords.find((keyword) => normalizedTitle.includes(keyword));

  if (keywordMatch || video.size > 80 * 1024 * 1024) {
    return {
      sensitivity: 'flagged',
      sensitivityReason: keywordMatch
        ? `Flagged due to keyword match: ${keywordMatch}`
        : 'Flagged due to large file size requiring manual review',
    };
  }

  return {
    sensitivity: 'safe',
    sensitivityReason: 'No sensitive markers detected by the screening pipeline',
  };
};

const transcodeForStreaming = async (video) => {
  const inputPath = path.join(env.uploadDir, 'source', video.filename);
  const outputName = `processed-${video.filename.replace(path.extname(video.filename), '.mp4')}`;
  const outputPath = path.join(env.uploadDir, 'processed', outputName);

  await fs.mkdir(path.join(env.uploadDir, 'processed'), { recursive: true });
  await fs.copyFile(inputPath, outputPath);

  return outputName;
};

export const queueVideoProcessing = ({ videoId, io }) => {
  setImmediate(() => {
    runPipeline(videoId, io).catch((err) => {
      console.error('[videoProcessor] unhandled pipeline error:', err);
    });
  });
};

const runPipeline = async (videoId, io) => {
  const video = await Video.findById(videoId);

  if (!video) {
    return;
  }

  try {
    for (const step of processingSteps) {
      video.status = step.status;
      video.progress = step.progress;
      await video.save();
      emitVideoUpdate(io, video);
      await wait(900);
    }

    const processedFilename = await transcodeForStreaming(video);
    const result = analyzeSensitivity(video);

    video.processedFilename = processedFilename;
    video.status = 'completed';
    video.progress = 100;
    video.sensitivity = result.sensitivity;
    video.sensitivityReason = result.sensitivityReason;
    video.streamReady = true;
    await video.save();
    emitVideoUpdate(io, video);
  } catch (error) {
    console.error('[videoProcessor] pipeline failed for', videoId, error);
    video.status = 'failed';
    video.progress = 100;
    video.sensitivity = 'flagged';
    video.sensitivityReason = error.message || 'Processing failed';
    video.streamReady = false;
    await video.save();
    emitVideoUpdate(io, video);
  }
};
