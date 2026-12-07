import { CheckCircle2 } from 'lucide-react';
import OrbitLogo from './OrbitLogo.jsx';

// Split screen used by Login and Register. The left side is pure CSS art,
// so no image is required. (Optional: put your own picture in
// client/src/assets/ and show it inside ".auth-art" below.)
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-art">
        <div className="brand" style={{ padding: 0, position: 'relative', zIndex: 1 }}>
          <OrbitLogo size={38} /> Orbit
        </div>
        <div>
          <h2>Keep every project in orbit.</h2>
          <p>Plan work with your team, move tasks across the board, and see what is due before it slips.</p>
          <ul className="auth-points">
            <li><CheckCircle2 size={18} /> Boards with To Do, In Progress, Review and Completed</li>
            <li><CheckCircle2 size={18} /> Assign people, set priorities and deadlines</li>
            <li><CheckCircle2 size={18} /> Comments and live updates the moment they happen</li>
          </ul>
        </div>
        <div className="rings" aria-hidden="true">
          <i /><i /><i /><i /><b /><b className="two" />
        </div>
      </section>
      <section className="auth-form-wrap">{children}</section>
    </div>
  );
}
