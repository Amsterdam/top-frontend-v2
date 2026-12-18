type IconProps = {
  color?: string
  size?: number
  className?: string
}

/** Light (thin-stroke) microphone icon, used for dictation. */
export const MicrophoneIcon: React.FC<IconProps> = ({
  color = "currentColor",
  size = "1em",
  className = "",
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    stroke={color}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    // The design system sets `fill: currentColor` on icons; keep this an outline.
    style={{ fill: "none" }}
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="8" y="2.5" width="8" height="12.5" rx="4" />
    <path d="M4.5 11a7.5 7.5 0 0 0 15 0" />
    <path d="M12 18.5v3" />
  </svg>
)
