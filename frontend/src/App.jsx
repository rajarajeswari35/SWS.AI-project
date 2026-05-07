import { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import UploadPage from './components/UploadPage';
import NotificationPage from './components/NotificationPage';
import NotificationPanel from './components/NotificationPanel';
import {
  fetchNotifications,
  createNotificationStream,
  markNotificationRead,
  markAllNotificationsRead
} from './api';

function App() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadNotifications();
    const eventSource = createNotificationStream((notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    return () => {
      eventSource.close();
    };
  }, []);

  async function loadNotifications() {
    const list = await fetchNotifications();
    setNotifications(list);
    setUnreadCount(list.filter((item) => !item.read).length);
  }

  async function handleMarkRead(id) {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: 1 } : item)));
    setUnreadCount((prev) => Math.max(prev - 1, 0));
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <Link to="/" className="brand">SWS.AI Document Upload</Link>
        </div>
        <div className="header-actions">
          <button className="nav-link" onClick={() => navigate('/')}>Upload</button>
          <button className="nav-link" onClick={() => navigate('/notifications')}>Notifications</button>
          <NotificationPanel
            notifications={notifications}
            unreadCount={unreadCount}
            open={dropdownOpen}
            onToggle={() => setDropdownOpen((open) => !open)}
            onMarkRead={handleMarkRead}
            onMarkAll={async () => {
              await markAllNotificationsRead();
              setNotifications((prev) => prev.map((item) => ({ ...item, read: 1 })));
              setUnreadCount(0);
            }}
          />
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route
            path="/notifications"
            element={<NotificationPage notifications={notifications} onMarkRead={handleMarkRead} />}
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
