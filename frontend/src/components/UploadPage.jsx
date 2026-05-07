import { useEffect, useMemo, useState } from 'react';
import { fetchFiles, uploadFile, createNotification, createBulkUploadSuccessNotification } from '../api';
import DocumentTable from './DocumentTable';

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function UploadPage() {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileItems, setFileItems] = useState([]);
  const [filesOnServer, setFilesOnServer] = useState([]);
  const [backgroundProcessing, setBackgroundProcessing] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadFiles();
  }, []);

  async function loadFiles() {
    const files = await fetchFiles();
    setFilesOnServer(files);
  }

  const activeBatchCount = useMemo(() => selectedFiles.length, [selectedFiles]);

  function setProgress(fileId, progress) {
    setFileItems((prev) =>
      prev.map((item) => (item.id === fileId ? { ...item, progress, status: item.status !== 'failed' ? 'uploading' : item.status } : item))
    );
  }

  function setStatus(fileId, status) {
    setFileItems((prev) => prev.map((item) => (item.id === fileId ? { ...item, status } : item)));
  }

  function handleFiles(files) {
    const items = Array.from(files).map((file, index) => ({
      id: `${file.name}-${file.size}-${index}`,
      file,
      progress: 0,
      status: 'pending',
      size: file.size,
      type: file.type
    }));
    setSelectedFiles(items);
    setFileItems(items);
  }

  async function handleDrop(event) {
    event.preventDefault();
    handleFiles(event.dataTransfer.files);
  }

  async function handleUpload() {
    if (!selectedFiles.length) {
      return;
    }

    setUploading(true);
    setBackgroundProcessing(activeBatchCount > 3);
    setShowDetails(activeBatchCount <= 3);

    const uploadPromises = selectedFiles.map((item) =>
      uploadFile(item.file, (progress) => setProgress(item.id, progress), activeBatchCount)
        .then(() => {
          setStatus(item.id, 'complete');
          return true;
        })
        .catch(async () => {
          setStatus(item.id, 'failed');
          await createNotification(`Upload failed for ${item.file.name}.`, 'error');
          return false;
        })
    );

    const results = await Promise.all(uploadPromises);
    setUploading(false);
    setBackgroundProcessing(false);
    setShowDetails(true);
    await loadFiles();

    const allSucceeded = results.every((value) => value === true);
    if (activeBatchCount > 3 && allSucceeded) {
      await createBulkUploadSuccessNotification(activeBatchCount);
    }
  }

  return (
    <div className="page-container">
      <section className="upload-card">
        <h1>Upload PDF Documents</h1>
        <div
          className="drop-zone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <p>Drag and drop PDF files here, or click to choose files.</p>
          <input
            type="file"
            accept="application/pdf"
            multiple
            onChange={(event) => handleFiles(event.target.files)}
          />
        </div>

        {activeBatchCount > 3 && (
          <div className="notice-banner">
            Upload in progress — processing {activeBatchCount} files in background.
          </div>
        )}

        {fileItems.length > 0 && (
          <div className="progress-shell">
            <div className="progress-header">
              <span>{fileItems.length} file(s) selected</span>
              {activeBatchCount > 3 && (
                <button className="link-button" onClick={() => setShowDetails((open) => !open)}>
                  {showDetails ? 'Hide details' : 'Show details'}
                </button>
              )}
            </div>
            {showDetails && (
              <div className="progress-list">
                {fileItems.map((item) => (
                  <div key={item.id} className="file-progress-card">
                    <div className="file-progress-row">
                      <strong>{item.file.name}</strong>
                      <span>{item.progress}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                    </div>
                    <div className="file-meta">
                      <span>{formatBytes(item.size)}</span>
                      <span>{item.type || 'PDF'}</span>
                      <span className={`status ${item.status}`}>{item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <button className="primary-button" disabled={uploading || !selectedFiles.length} onClick={handleUpload}>
          {uploading ? 'Uploading...' : 'Start Upload'}
        </button>
      </section>

      <section className="documents-card">
        <h2>Document List</h2>
        <DocumentTable files={filesOnServer} />
      </section>
    </div>
  );
}

export default UploadPage;
