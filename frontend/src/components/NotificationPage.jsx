function NotificationPage({ notifications, onMarkRead }) {
  return (
    <div className="page-container">
      <section className="documents-card">
        <h1>Notifications</h1>
        <div className="notification-page-list">
          {notifications.length ? (
            notifications.map((note) => (
              <div key={note.id} className={`notification-card ${note.read ? 'read-note' : 'unread-note'}`}>
                <div className="notification-card-header">
                  <span className={`pill ${note.type}`}>{note.type}</span>
                  <span>{new Date(note.timestamp).toLocaleString()}</span>
                </div>
                <p>{note.message}</p>
                {!note.read && (
                  <button className="small-button" onClick={() => onMarkRead(note.id)}>
                    Mark as read
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="empty-state">No notifications yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default NotificationPage;
