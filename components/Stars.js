export default function Stars({ value = 0, size = 14, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-[1px] ${className}`} aria-label={`${value.toFixed?.(1) || value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20">
            <defs>
              <linearGradient id={`g${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#B8893B" />
                <stop offset={`${fill * 100}%`} stopColor="#E3D8CB" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#g${i}-${Math.round(fill * 100)})`}
              d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z"
            />
          </svg>
        );
      })}
    </span>
  );
}
