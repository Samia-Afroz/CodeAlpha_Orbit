import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../api/client.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from './Avatar.jsx';
import { timeAgo } from '../utils/format.js';

export default function NotificationBell() {
  const socket = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.notifications);
      setUnread(data.unreadCount);
    } catch {
      /* the bell just stays empty */
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Live notifications arrive over Socket.IO.
  useEffect(() => {
    if (!socket) return undefined;
    const onNew = (n) => {
      setItems((prev) => [n, ...prev.filter((x) => x._id !== n._id)].slice(0, 30));
      setUnread((c) => c + 1);
      toast(n.message, 'info');
    };
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket, toast]);

  // Close the dropdown when clicking elsewhere.
  useEffect(() => {
    const onClick = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      api.patch(`/notifications/${n._id}/read`).catch(() => {});
    }
    if (n.project) navigate(`/projects/${n.project}`);
  };

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);
    api.patch('/notifications/read-all').catch(() => {});
  };

  return (
    <div className="bell" ref={wrapRef}>
      <button className="icon-btn bell-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications, ${unread} unread`}>
        <Bell size={19} />
      </button>
      {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}

      {open && (
        <div className="notif-pop">
          <div className="notif-head">
            <h3>Notifications</h3>
            <button className="btn btn-ghost btn-sm" onClick={markAll} disabled={unread === 0}>
              <CheckCheck size={15} /> Mark all read
            </button>
          </div>
          {items.length === 0 ? (
            <p className="muted" style={{ padding: 24, textAlign: 'center' }}>
              You are all caught up. New activity from your teams shows up here.
            </p>
          ) : (
            items.map((n) => (
              <button key={n._id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                <Avatar user={n.actor} size={32} />
                <span>
                  <span className="msg">{n.message}</span>
                  <br />
                  <span className="when">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
