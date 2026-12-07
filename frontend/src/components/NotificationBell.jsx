import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

// In-app notifications (FR7): the same rows the worker sends by e-mail, read through our Backend API.
// "Unread" = newer than the last time this user opened the list (remembered in this browser only).
const SEEN_KEY = 'unicarpool_notifications_seen_at';
const POLL_MS = 15000;
const time = (s) => Date.parse(s) || 0;

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(SEEN_KEY)) || 0);
  const [highlightAfter, setHighlightAfter] = useState(0);
  const knownIds = useRef(null);
  const boxRef = useRef(null);

  // Poll the backend; show a toast when a notification appears that we have not seen before.
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const data = await api.notifications();
        if (!alive) return;
        if (knownIds.current) {
          const fresh = data.find((n) => !knownIds.current.has(n.id));
          if (fresh) setToast(fresh);
        }
        knownIds.current = new Set(data.map((n) => n.id));
        setItems(data);
      } catch {
        // backend not reachable: keep showing the last list
      }
    }
    load();
    const timer = setInterval(load, POLL_MS);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const unread = items.filter((n) => time(n.created_at) > seenAt).length;

  function toggle() {
    if (!open) {
      setHighlightAfter(seenAt);
      if (items.length) {
        const newest = Math.max(...items.map((n) => time(n.created_at)));
        localStorage.setItem(SEEN_KEY, String(newest));
        setSeenAt(newest);
      }
    }
    setOpen(!open);
  }

  return (
    <span className="bell" ref={boxRef}>
      <button className="bell-button" onClick={toggle} aria-label={`Notifications, ${unread} unread`}>
        🔔{unread > 0 && <span className="bell-badge">{unread}</span>}
      </button>
      {open && (
        <div className="bell-panel">
          <strong>Notifications</strong>
          {items.length === 0 && <p className="muted">No notifications yet.</p>}
          {items.map((n) => (
            <div key={n.id} className={'bell-item' + (time(n.created_at) > highlightAfter ? ' new' : '')}>
              <div className="bell-subject">{n.subject}</div>
              <div>{n.body}</div>
              <div className="muted">{new Date(n.created_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}
      {toast && (
        <div className="toast" role="status" onClick={() => setToast(null)}>
          <strong>{toast.subject}</strong>
          <div>{toast.body}</div>
        </div>
      )}
    </span>
  );
}
