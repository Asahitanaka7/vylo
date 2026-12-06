export function BrandMark({ size = 27 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className="brand-mark"
    >
      <path
        d="M4.5 7h6.2L16 20.1 21.3 7h6.2l-8.8 18h-5.4L4.5 7Z"
        fill="currentColor"
      />
    </svg>
  )
}
