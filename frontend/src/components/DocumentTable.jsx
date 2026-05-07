import { downloadFile } from '../api';

function formatDate(value) {
  const date = new Date(value);
  return date.toLocaleString();
}

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function DocumentTable({ files }) {
  const handleDownload = async (id, name) => {
    const blob = await downloadFile(id);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="document-table-wrapper">
      <table className="document-table">
        <thead>
          <tr>
            <th>File name</th>
            <th>Size</th>
            <th>Upload date</th>
            <th>Download</th>
          </tr>
        </thead>
        <tbody>
          {files.map((file) => (
            <tr key={file.id}>
              <td>{file.original_name}</td>
              <td>{formatBytes(file.size)}</td>
              <td>{formatDate(file.upload_date)}</td>
              <td>
                <button className="secondary-button" onClick={() => handleDownload(file.id, file.original_name)}>
                  Download
                </button>
              </td>
            </tr>
          ))}
          {!files.length && (
            <tr>
              <td colSpan="4" className="empty-state">No uploaded documents yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DocumentTable;
