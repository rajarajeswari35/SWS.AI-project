import { useMemo } from 'react';

function NotificationPanel({ notifications, unreadCount, open, onToggle, onMarkRead, onMarkAll }) {
  const latestNotifications = useMemo(() => notifications.slice(0, 5), [notifications]);

  return (
    <div className="notification-panel">
      <button className="notification-button" onClick={onToggle}>
        Notifications
        {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
      </button>
      {open && (
        <div className="notification-dropdown">
          <div className="notification-dropdown-header">
            <span>Recent alerts</span>
            <button className="link-button" onClick={onMarkAll}>Mark all read</button>
          </div>
          <ul>
            {latestNotifications.map((notification) => (
              <li key={notification.id} className={notification.read ? 'read' : 'unread'}>
                <div className="notification-message">
                  <span className={`pill ${notification.type}`}>{notification.type}</span>
                  <span>{notification.message}</span>
                </div>
                <button className="small-button" onClick={() => onMarkRead(notification.id)}>
                  Mark read
                </button>
              </li>
            ))}
            {!latestNotifications.length && <li className="empty-state">No notifications yet.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationPanel;
