const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export async function fetchFiles() {
  const res = await fetch(`${API_BASE}/api/files`);
  return res.json();
}

export async function downloadFile(id) {
  const res = await fetch(`${API_BASE}/api/files/${id}/download`);
  const blob = await res.blob();
  return blob;
}

export function uploadFile(file, onProgress, batchCount = 1) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('files', file);
    formData.append('batchCount', batchCount);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(xhr.responseText || 'Upload failed')); 
      }
    };

    xhr.onerror = () => reject(new Error('Upload request failed.'));
    xhr.open('POST', `${API_BASE}/api/upload`);
    xhr.send(formData);
  });
}

export async function fetchNotifications() {
  const res = await fetch(`${API_BASE}/api/notifications`);
  return res.json();
}

export async function markNotificationRead(id) {
  await fetch(`${API_BASE}/api/notifications/mark-read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
}

export async function markAllNotificationsRead() {
  await fetch(`${API_BASE}/api/notifications/mark-all-read`, {
    method: 'POST'
  });
}

export async function createNotification(message, type = 'info') {
  await fetch(`${API_BASE}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, type })
  });
}

export async function createBulkUploadSuccessNotification(count) {
  await fetch(`${API_BASE}/api/notifications/bulk-complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count })
  });
}

export function createNotificationStream(onNotification) {
  const eventSource = new EventSource(`${API_BASE}/api/notifications/stream`);
  eventSource.addEventListener('notification', (event) => {
    try {
      const notification = JSON.parse(event.data);
      onNotification(notification);
    } catch (error) {
      console.error('Unable to parse SSE notification:', error);
    }
  });
  eventSource.onerror = (error) => {
    console.error('Notification stream error', error);
  };
  return eventSource;
}
