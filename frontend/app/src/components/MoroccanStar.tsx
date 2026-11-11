export function MoroccanStar({ className = '', size = 20 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M12 2L13.5 8.5L20 7L15.5 11.5L22 14L15.5 15.5L18 22L12 17.5L6 22L8.5 15.5L2 14L8.5 11.5L4 7L10.5 8.5L12 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="12" cy="13" r="2.5" stroke="currentColor" strokeWidth="1" fill="none" />
    </svg>
  )
}
