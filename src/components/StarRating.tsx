export default function StarRating({ rating, size = 28 }: { rating: number; size?: number }) {
  const pct = (rating / 5) * 100;
  return (
    <div className="relative inline-block" style={{ height: size }}>
      <div className="flex gap-1 text-[var(--color-border)]">
        {[0,1,2,3,4].map(i => <StarIcon key={i} size={size} />)}
      </div>
      <div className="absolute top-0 left-0 overflow-hidden flex gap-1 text-[var(--foreground)]" style={{ width: `${pct}%` }}>
        {[0,1,2,3,4].map(i => <StarIcon key={i} size={size} />)}
      </div>
    </div>
  );
}
function StarIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} style={{ flexShrink: 0 }}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  );
}
