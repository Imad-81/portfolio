export function RegistrationRow({
  count = 4,
  light = false,
  className = "",
}: {
  count?: number;
  light?: boolean;
  className?: string;
}) {
  const strokeColor = light ? "rgba(10, 11, 11, 0.28)" : "rgba(245, 245, 247, 0.26)";
  return (
    <div
      aria-hidden="true"
      className={`flex w-full items-center justify-between ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <svg
          key={idx}
          width="13"
          height="13"
          viewBox="0 0 13 13"
          fill="none"
          style={{ color: strokeColor }}
        >
          <path
            d="M6.5 1V12M1 6.5H12"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}

