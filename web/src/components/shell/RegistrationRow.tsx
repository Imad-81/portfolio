export function RegistrationRow({
  count = 4,
  light = false,
  neutral = false,
  className = "",
}: {
  count?: number;
  light?: boolean;
  neutral?: boolean;
  className?: string;
}) {
  const strokeColor = neutral
    ? "rgba(115, 115, 115, 0.45)"
    : light
      ? "rgba(10, 10, 10, 0.28)"
      : "rgba(255, 255, 255, 0.26)";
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
