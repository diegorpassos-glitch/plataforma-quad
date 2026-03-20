import React from 'react';
import './ui.css';

// ── Badge ───────────────────────────────────────────────────────────────────
export function Badge({ color = 'blue', children, size = 'sm' }) {
  return <span className={`badge badge--${color} badge--${size}`}>{children}</span>;
}

// ── Button ──────────────────────────────────────────────────────────────────
export function Button({ variant='primary', size='md', icon, children, className='', ...props }) {
  return (
    <button className={`btn btn--${variant} btn--${size} ${className}`} {...props}>
      {icon && <span className="btn__icon">{icon}</span>}
      {children}
    </button>
  );
}

// ── Input ───────────────────────────────────────────────────────────────────
export function Input({ label, error, icon, className='', ...props }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field__label">{label}</label>}
      <div className="field__wrap">
        {icon && <span className="field__icon">{icon}</span>}
        <input className={`field__input ${icon ? 'field__input--icon' : ''} ${error ? 'field__input--error' : ''}`} {...props} />
      </div>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

// ── Select ──────────────────────────────────────────────────────────────────
export function Select({ label, error, className='', children, ...props }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field__label">{label}</label>}
      <select className={`field__select ${error ? 'field__input--error' : ''}`} {...props}>
        {children}
      </select>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

// ── Card ────────────────────────────────────────────────────────────────────
export function Card({ children, className='', onClick, ...props }) {
  return (
    <div className={`card ${onClick ? 'card--clickable' : ''} ${className}`} onClick={onClick} {...props}>
      {children}
    </div>
  );
}

// ── Modal ───────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size='md' }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal modal--${size}`} onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <h3 className="modal__title">{title}</h3>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

// ── Confirm ──────────────────────────────────────────────────────────────────
export function Confirm({ open, onClose, onConfirm, title, message }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p style={{ color: 'var(--text2)', marginBottom: 24 }}>{message}</p>
      <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>Confirmar</Button>
      </div>
    </Modal>
  );
}

// ── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color='accent', icon }) {
  return (
    <div className={`stat-card stat-card--${color}`}>
      {icon && <div className="stat-card__icon">{icon}</div>}
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </div>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────
export function Empty({ icon, title, sub, action }) {
  return (
    <div className="empty">
      {icon && <div className="empty__icon">{icon}</div>}
      <div className="empty__title">{title}</div>
      {sub && <div className="empty__sub">{sub}</div>}
      {action}
    </div>
  );
}

// ── Progress Bar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, max, color='accent' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress">
      <div className={`progress__bar progress__bar--${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs">
      {tabs.map(t => (
        <button
          key={t.value}
          className={`tabs__tab ${active === t.value ? 'tabs__tab--active' : ''}`}
          onClick={() => onChange(t.value)}
        >
          {t.icon && <span className="tabs__icon">{t.icon}</span>}
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Toast (simple) ────────────────────────────────────────────────────────────
let _toastFn = null;
export function setToastFn(fn) { _toastFn = fn; }
export function toast(msg, type='success') { _toastFn?.(msg, type); }

export function ToastContainer() {
  const [toasts, setToasts] = React.useState([]);
  React.useEffect(() => {
    setToastFn((msg, type) => {
      const id = Math.random();
      setToasts(ts => [...ts, { id, msg, type }]);
      setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3000);
    });
  }, []);
  return (
    <div className="toasts">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast--${t.type}`}>{t.msg}</div>
      ))}
    </div>
  );
}
