import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function VideoPlayerPage() {
  const { videoId } = useParams();
  const { token } = useAuth();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadVideo = async () => {
      try {
        const { data } = await api.get(`/videos/${videoId}`);
        setVideo(data.video);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load video');
      }
    };

    loadVideo();
  }, [videoId]);

  if (error) {
    return (
      <section className="panel">
        <p className="feedback error">{error}</p>
        <Link to="/">Back to dashboard</Link>
      </section>
    );
  }

  if (!video) {
    return <section className="panel">Loading player...</section>;
  }

  return (
    <div className="stack">
      <section className="panel">
        <Link to="/">← Back to dashboard</Link>
        <div className="player-header">
          <div>
            <p className="eyebrow">Player</p>
            <h2>{video.title}</h2>
            <p className="muted">{video.sensitivityReason}</p>
          </div>
          <div className="player-meta">
            <span>Status: {video.status}</span>
            <span>Sensitivity: {video.sensitivity}</span>
          </div>
        </div>
        <video
          className="player"
          controls
          preload="metadata"
          src={`${import.meta.env.VITE_API_URL || 'http://localhost:4000/api'}/videos/${videoId}/stream?token=${token}`}
        />
      </section>
    </div>
  );
}
