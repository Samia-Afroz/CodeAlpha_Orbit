// Friendly empty screen with a small orbit drawing and an optional action.
export default function EmptyState({ title, text, action }) {
  return (
    <div className="empty">
      <svg className="empty-orbit" viewBox="0 0 84 84" fill="none" aria-hidden="true">
        <circle cx="42" cy="42" r="34" stroke="#c9cde3" strokeDasharray="3 5" />
        <circle cx="42" cy="42" r="20" stroke="#dee1ef" />
        <circle cx="42" cy="42" r="8" fill="#3d5afe" />
        <circle cx="70" cy="30" r="5" fill="#ffb020" />
      </svg>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
