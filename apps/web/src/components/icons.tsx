/** 共享小图标（回退字形一律不用，全 SVG） */

export const PinIcon = ({ slash = false, size = 15 }: { slash?: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path
      d="M14.2 2.8a1.6 1.6 0 0 0-2.3 0l-.6.6 4.6 4.6.6-.6a1.6 1.6 0 0 0 0-2.3l-2.3-2.3zM12.4 5.6 5.3 12.7l-.9 4.2a1 1 0 0 0 1.1 1.1l4.2-.9 7.1-7.1-4.4-4.4z"
      fill="currentColor"
    />
    {slash && (
      <path d="M4.5 19.5 19.5 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    )}
  </svg>
);
