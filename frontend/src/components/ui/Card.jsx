// Reusable soft-shadow rounded card matching SoulConnect's calm Stitch style.

export default function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-surface-card text-on-surface rounded-lg border border-outline-variant shadow-soft p-6 ${className}`}
    >
      {children}
    </div>
  );
}
