import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="center-screen">
      <EmptyState
        title="This page drifted out of orbit"
        text="The address may be wrong, or the project was removed."
        action={<Link to="/" className="btn btn-primary">Back to dashboard</Link>}
      />
    </div>
  );
}
