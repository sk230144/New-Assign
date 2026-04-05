import { Link } from 'react-router-dom';
import { StatusBadge } from './StatusBadge.jsx';

const toneForStatus = (video) => {
  if (video.status === 'failed' || video.sensitivity === 'flagged') return 'danger';
  if (video.status === 'completed') return 'success';
  return 'warning';
};

const toneForSensitivity = (sensitivity) => {
  if (sensitivity === 'safe') return 'success';
  if (sensitivity === 'flagged') return 'danger';
  return 'warning';
};

function ProgressBar({ value }) {
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${value}%` }} />
      <span className="progress-label">{value}%</span>
    </div>
  );
}

export function VideoTable({ videos }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Library</p>
          <h2>Video Queue</h2>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Sensitivity</th>
              <th>Progress</th>
              <th>Uploaded</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {videos.map((video) => {
              const showFilename = video.originalName && video.originalName !== video.title;
              return (
                <tr key={video.id}>
                  <td>
                    <strong>{video.title}</strong>
                    {showFilename && <div className="subtle">{video.originalName}</div>}
                  </td>
                  <td>
                    <StatusBadge label={video.status} tone={toneForStatus(video)} />
                  </td>
                  <td>
                    <StatusBadge label={video.sensitivity} tone={toneForSensitivity(video.sensitivity)} />
                  </td>
                  <td>
                    <ProgressBar value={video.progress ?? 0} />
                  </td>
                  <td>{new Date(video.createdAt).toLocaleString()}</td>
                  <td>
                    {video.streamReady ? (
                      <Link className="primary-button" style={{ display: 'inline-block', textDecoration: 'none', padding: '8px 14px', fontSize: '0.85rem' }} to={`/videos/${video.id}`}>
                        Open player
                      </Link>
                    ) : video.status === 'failed' ? (
                      <span className="badge badge-danger">Failed</span>
                    ) : (
                      <span className="muted">Processing…</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {!videos.length ? (
              <tr>
                <td colSpan="6" className="empty-state">
                  No videos yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
