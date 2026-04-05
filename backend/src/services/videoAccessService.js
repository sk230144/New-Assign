import { ApiError } from '../utils/apiError.js';

export const canAccessVideo = (user, video) => {
  if (user.role === 'admin') {
    return true;
  }

  return video.tenantId === user.tenantId;
};

export const assertVideoAccess = (user, video) => {
  if (!canAccessVideo(user, video)) {
    throw new ApiError(403, 'You do not have access to this video');
  }
};
