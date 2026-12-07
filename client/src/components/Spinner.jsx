export default function Spinner({ fullscreen = false }) {
  if (fullscreen) {
    return (
      <div className="center-screen">
        <div className="spinner" role="status" aria-label="Loading" />
      </div>
    );
  }
  return <div className="spinner" role="status" aria-label="Loading" />;
}
