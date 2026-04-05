import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { UploadPanel } from '../components/UploadPanel.jsx';
import { VideoTable } from '../components/VideoTable.jsx';
import { api } from '../services/api.js';
import { getSocket } from '../services/socket.js';

export function DashboardPage() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [filters, setFilters] = useState({ status: '', sensitivity: '' });

  const fetchVideos = async (nextFilters = filters) => {
    const params = Object.fromEntries(Object.entries(nextFilters).filter(([, value]) => value));
    const { data } = await api.get('/videos', { params });
    setVideos(data.videos);
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    socket.connect();
    socket.emit('auth:join', { userId: user.id, tenantId: user.tenantId });

    const handleVideoUpdate = (payload) => {
      setVideos((current) =>
        current.map((video) => (video.id === payload.id ? { ...video, ...payload, updatedAt: new Date().toISOString() } : video)),
      );
    };

    socket.on('video:update', handleVideoUpdate);

    return () => {
      socket.off('video:update', handleVideoUpdate);
    };
  }, [user]);

  const stats = useMemo(() => {
    const total = videos.length;
    const processing = videos.filter((video) => video.status !== 'completed').length;
    const safe = videos.filter((video) => video.sensitivity === 'safe').length;
    const flagged = videos.filter((video) => video.sensitivity === 'flagged').length;
    return { total, processing, safe, flagged };
  }, [videos]);

  const handleFilterChange = (field, value) => {
    const nextFilters = { ...filters, [field]: value };
    setFilters(nextFilters);
    fetchVideos(nextFilters);
  };

  return (
    <div className="stack">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Operations</p>
          <h2>Live moderation dashboard</h2>
          <p className="muted">
            Users only see videos inside their tenant unless they hold the admin role. Editors and admins can upload.
          </p>
        </div>
        <div className="stats-grid">
          <article className="stat-card">
            <span>Total videos</span>
            <strong>{stats.total}</strong>
          </article>
          <article className="stat-card">
            <span>Processing</span>
            <strong>{stats.processing}</strong>
          </article>
          <article className="stat-card">
            <span>Safe</span>
            <strong>{stats.safe}</strong>
          </article>
          <article className="stat-card">
            <span>Flagged</span>
            <strong>{stats.flagged}</strong>
          </article>
        </div>
      </section>

      <div className="toolbar">
        <select value={filters.status} onChange={(event) => handleFilterChange('status', event.target.value)}>
          <option value="">All statuses</option>
          <option value="uploaded">Uploaded</option>
          <option value="analyzing">Analyzing</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={filters.sensitivity}
          onChange={(event) => handleFilterChange('sensitivity', event.target.value)}
        >
          <option value="">All sensitivity results</option>
          <option value="safe">Safe</option>
          <option value="flagged">Flagged</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <UploadPanel
        disabled={user.role === 'viewer'}
        onUploaded={(video) => setVideos((current) => [video, ...current])}
      />
      <VideoTable videos={videos} />
    </div>
  );
}
