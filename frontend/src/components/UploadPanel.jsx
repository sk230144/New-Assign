import { useState } from 'react';
import { api } from '../services/api.js';

export function UploadPanel({ disabled, onUploaded }) {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      setMessage('Select a video file first.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('video', file);

    setUploading(true);
    setMessage('');

    try {
      const { data } = await api.post('/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (eventInfo) => {
          if (eventInfo.total) {
            setProgress(Math.round((eventInfo.loaded / eventInfo.total) * 100));
          }
        },
      });

      setTitle('');
      setFile(null);
      setProgress(0);
      setMessage('Upload accepted. Processing has started.');
      onUploaded(data.video);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Ingest</p>
          <h2>Upload Video</h2>
        </div>
      </div>

      <form className="upload-form" onSubmit={handleSubmit}>
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Campaign demo" />
        </label>
        <label>
          Video file
          <input
            type="file"
            accept="video/mp4,video/webm,video/ogg,video/quicktime"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            disabled={disabled || uploading}
          />
        </label>
        <button className="primary-button" disabled={disabled || uploading}>
          {uploading ? `Uploading ${progress}%` : 'Start processing'}
        </button>
        {disabled ? <p className="muted">Viewer accounts cannot upload.</p> : null}
        {message ? <p className="feedback">{message}</p> : null}
      </form>
    </section>
  );
}
