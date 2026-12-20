export const WhatsAppMediaFolderIcon = ({
  size = 20,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="2" y="5" width="16" height="13" rx="2.5" opacity="0.6" />
      <rect x="6" y="8" width="16" height="13" rx="2.5" />
      <circle cx="11" cy="13" r="1.5" />
      <path d="m22 17-4.5-4.5-4 4" />
    </svg>
  );
};

export const WhatsAppPinIcon = ({
  size = 12,
  width,
  height,
  className = "shrink-0",
  title = "Pinned message",
  ...props
}) => {
  const w = width || Math.abs(size);
  const h = height || Math.round(w * 1.25);
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 12 15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      title={title}
      {...props}
    >
      <path d="M2.5 1.5h7" />
      <path d="M3.5 1.5v3.6l-1.8 3.2v1.5h8.6V8.3L8.5 5.1V1.5" />
      <path d="M6 9.8v4.2" />
    </svg>
  );
};

export const WhatsAppUnpinIcon = ({
  size = 16,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Unpin message"
      role="img"
      {...props}
    >
      <g
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 3.5H13" />
        <path d="M8 3.5V7L6 10V12H14V10L12 7V3.5" />
        <path d="M10 12V16.5" />
        <path d="M4 3.5L16 16.5" />
      </g>
    </svg>
  );
};

export const WhatsAppDisappearingIcon = ({
  size = 15,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width || size;
  const h = height || size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" strokeDasharray="3.2 2.2" />
      <polyline points="12 6.8 12 12 15.6 14.2" strokeDasharray="none" />
    </svg>
  );
};

export const TailOutIcon = ({
  width = 8,
  height = 13,
  className = "",
  ...props
}) => (
  <svg
    viewBox="0 0 8 13"
    height={height}
    width={width}
    className={className}
    {...props}
  >
    <path
      opacity="0.13"
      fill="#000000"
      d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
    />
    <path
      fill="currentColor"
      d="M5.188 0H0v12.193l6.467-8.625C7.526 2.156 6.958 0 5.188 0z"
    />
  </svg>
);

export const TailInIcon = ({
  width = 8,
  height = 13,
  className = "",
  ...props
}) => (
  <svg
    viewBox="0 0 8 13"
    height={height}
    width={width}
    className={className}
    {...props}
  >
    <path
      opacity="0.13"
      fill="#000000"
      d="M1.533 4.568 8 13.193V1H2.812C1.042 1 .474 3.156 1.533 4.568z"
    />
    <path
      fill="currentColor"
      d="M1.533 3.568 8 12.193V0H2.812C1.042 0 .474 2.156 1.533 3.568z"
    />
  </svg>
);

export const ProhibitedIcon = ({
  size = 16,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  );
};
export const StatusRingPlaceholderIcon = ({
  size = 62,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 48 48"
      width={w}
      height={h}
      className={className}
      {...props}
    >
      <circle cx="24" cy="24" r="7.5" fill="currentColor" />
      <circle
        cx="24"
        cy="24"
        r="15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeDasharray="20 5.13"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const ArchivedBoxIcon = ({
  size = 19,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
      <line x1="12" y1="12" x2="12" y2="16" />
      <polyline points="9 14 12 17 15 14" />
    </svg>
  );
};

export const MutedBellIcon = ({
  size = 19,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
      <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
      <path d="M18 8a6 6 0 0 0-9.33-5" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
};
export const MarkUnreadIcon = ({
  size = 19,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h9" />
      <line x1="7" y1="9" x2="13" y2="9" />
      <line x1="7" y1="13" x2="11" y2="13" />
      <circle cx="18" cy="6" r="3" fill="currentColor" />
    </svg>
  );
};

export const AddToListIcon = ({
  size = 19,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="3" y="3" width="14" height="14" rx="2" />
      <path d="M7 21h12a2 2 0 0 0 2-2V7" />
      <circle cx="9" cy="9" r="1.5" fill="currentColor" />
      <path d="M4 15l4-3 5 4" />
    </svg>
  );
};

export const MinusCircleIcon = ({
  size = 19,
  width,
  height,
  className = "shrink-0",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
};

export const ArrowLeftIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
};

export const ChevronUpIcon = ({
  size = 12,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      className={className}
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.5}
        d="M5 15l7-7 7 7"
      />
    </svg>
  );
};

export const ChevronDownIcon = ({
  size = 12,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      className={className}
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.5}
        d="M19 9l-7 7-7-7"
      />
    </svg>
  );
};

export const CheckmarkIcon = ({
  size = 14,
  width,
  height,
  className = "w-3.5 h-3.5 fill-current stroke-current",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 20 20"
      width={w}
      height={h}
      className={className}
      {...props}
    >
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
};

export const MessageCheckIcon = ({
  size = 14,
  width,
  height,
  className = "w-3.5 h-3.5 stroke-white fill-none stroke-[2.5]",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 16 16"
      width={w}
      height={h}
      className={className}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3.5 8.5l3 3 6-6" />
    </svg>
  );
};

export const SelectCheckboxIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
};

export const GoToMessageIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <line x1="8" y1="9" x2="16" y2="9" />
      <line x1="8" y1="13" x2="14" y2="13" />
    </svg>
  );
};

export const ReplyArrowIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="9 14 4 9 9 4" />
      <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
    </svg>
  );
};

export const ReplyPrivatelyIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="15" cy="7" r="3.5" />
      <path d="M19.5 19v-1a4 4 0 0 0-4-4h-2.5" />
      <polyline points="7 14 3 18 7 22" />
      <path d="M3 18h7a3 3 0 0 0 3-3v-1" />
    </svg>
  );
};

export const DownloadIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
};

export const CopyIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
};

export const ForwardDoubleArrowIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="15 7 20 12 15 17" />
      <path d="M4 18v-2a4 4 0 0 1 4-4h12" />
      <polyline points="10 7 15 12 10 17" />
    </svg>
  );
};

export const StarIcon = ({
  size = 18,
  width,
  height,
  filled = false,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
};

export const TrashBinIcon = ({
  size = 18,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
};

export const EndToEndEncryptionIllustration = ({
  isDark = true,
  showBadge = false,
  width = 160,
  height = 125,
  className = "overflow-visible",
  ...props
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 160 125"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <g transform="translate(14, 20)">
      <circle
        cx="28"
        cy="28"
        r="23"
        fill={isDark ? "#182229" : "#222e35"}
        stroke="#ffffff"
        strokeWidth="5"
      />
      <line
        x1="12"
        y1="44"
        x2="44"
        y2="12"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
    <path
      d="M62 48V28C62 17.5 70 9 80 9C90 9 98 17.5 98 28V48"
      stroke="#dcf8c6"
      strokeWidth="11"
      strokeLinecap="round"
    />
    <rect x="54" y="44" width="52" height="46" rx="14" fill="#dcf8c6" />
    <circle cx="80" cy="62" r="5" fill="#111b21" />
    <path d="M77 62L75 76H85L83 62Z" fill="#111b21" />
    <g transform="translate(86, 20)">
      <circle cx="34" cy="34" r="28" fill="#00a884" />
      <circle cx="34" cy="34" r="23" fill="#111b21" />

      <circle cx="34" cy="16" r="1.5" fill="#ffffff" />
      <circle cx="44" cy="19" r="1.5" fill="#ffffff" />
      <circle cx="51" cy="26" r="1.5" fill="#ffffff" />
      <circle cx="52" cy="35" r="1.5" fill="#ffffff" />
      <circle cx="17" cy="26" r="1.5" fill="#ffffff" />
      <circle cx="24" cy="19" r="1.5" fill="#ffffff" />

      <line
        x1="34"
        y1="34"
        x2="25"
        y2="23"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="34" cy="34" r="3" fill="#ffffff" />
    </g>
    {showBadge && (
      <g transform="translate(74, 82)">
        <rect x="0" y="0" width="30" height="13" rx="6.5" fill="#25d366" />
        <circle cx="6.5" cy="6.5" r="6.5" fill="#00a884" />
        <rect x="15" y="4" width="36" height="5" rx="2.5" fill="#ffffff" />
      </g>
    )}
  </svg>
);

export const AdvancedChatPrivacyIllustration = ({
  isDark = true,
  width = 104,
  height = 72,
  className = "",
  ...props
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 104 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <rect
      x="12"
      y="16"
      width="58"
      height="40"
      rx="8"
      fill={isDark ? "#1f2c34" : "#e7f8f0"}
      stroke={isDark ? "#2a3942" : "#bbf7d0"}
      strokeWidth="1.5"
    />
    <path
      d="M12 44 L5 52 L16 52 Z"
      fill={isDark ? "#1f2c34" : "#e7f8f0"}
      stroke={isDark ? "#2a3942" : "#bbf7d0"}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <line
      x1="24"
      y1="30"
      x2="54"
      y2="30"
      stroke={isDark ? "#8696a0" : "#00a884"}
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <line
      x1="24"
      y1="40"
      x2="44"
      y2="40"
      stroke={isDark ? "#8696a0" : "#00a884"}
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M60 24 V15 C60 9.5 64.5 5 70 5 C75.5 5 80 9.5 80 15 V24"
      stroke="#00a884"
      strokeWidth="4"
      strokeLinecap="round"
      fill="none"
    />
    <rect x="52" y="22" width="36" height="32" rx="7" fill="#00a884" />
    <circle cx="70" cy="35" r="2.8" fill={isDark ? "#111b21" : "#ffffff"} />
    <rect
      x="68.6"
      y="35"
      width="2.8"
      height="6"
      rx="1.4"
      fill={isDark ? "#111b21" : "#ffffff"}
    />
  </svg>
);

export const DisappearingMessagesIllustration = ({
  width = 200,
  height = 125,
  className = "drop-shadow-md select-none",
  ...props
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 220 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <path
      d="M175 35 C175 22 163 12 148 12 C133 12 121 22 121 35 C121 44 126 51 134 55 L130 68 L143 58 C145 58 146 58 148 58 C163 58 175 48 175 35 Z"
      fill="#fff9e6"
    />
    <circle cx="112" cy="70" r="44" fill="#00a884" />
    <circle cx="112" cy="70" r="37" fill="#25d366" />
    <circle cx="112" cy="70" r="30" fill="#00a884" />
    <circle cx="112" cy="37" r="2.2" fill="#ffffff" />
    <circle cx="128" cy="41" r="2.2" fill="#ffffff" />
    <circle cx="142" cy="54" r="2.2" fill="#ffffff" />
    <circle cx="147" cy="70" r="2.2" fill="#ffffff" />
    <circle cx="142" cy="86" r="2.2" fill="#ffffff" />
    <circle cx="128" cy="99" r="2.2" fill="#ffffff" />
    <circle cx="112" cy="103" r="2.2" fill="#ffffff" />
    <circle cx="96" cy="99" r="2.2" fill="#ffffff" />
    <circle cx="82" cy="86" r="2.2" fill="#ffffff" />
    <circle cx="77" cy="69" r="2.2" fill="#ffffff" />
    <circle cx="81" cy="52" r="2.2" fill="#ffffff" />
    <circle cx="95" cy="39" r="2.2" fill="#ffffff" />
    <path
      d="M110 70 L133 47 C134.5 45.5 136.5 47.5 135 49 L114 72 Z"
      fill="#111b21"
    />
    <circle cx="112" cy="70" r="4.5" fill="#111b21" />
    <circle cx="72" cy="84" r="19" fill="#b9f5d0" />
    <circle cx="93" cy="94" r="14" fill="#b9f5d0" />
    <circle cx="81" cy="98" r="11" fill="#b9f5d0" />
    <circle cx="66" cy="64" r="6" fill="#b9f5d0" />
    <circle cx="162" cy="90" r="4.5" fill="#00a884" />
    <circle cx="170" cy="84" r="3" fill="#00a884" />
  </svg>
);

export const FavouritesEmptyIllustration = () => (
  <svg
    viewBox="0 0 200 180"
    className="w-48 h-44 mb-6 select-none"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect
      x="66"
      y="32"
      width="82"
      height="110"
      rx="24"
      fill="#00a884"
      stroke="#111b21"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />

    <path
      d="M 148 68 C 145 59, 131 56, 123 66 C 114 77, 127 89, 148 103 C 169 89, 182 77, 173 66 C 165 56, 151 59, 148 68 Z"
      fill="#00a884"
      stroke="#111b21"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <rect
      x="52"
      y="24"
      width="82"
      height="110"
      rx="24"
      fill="#dcf8d6"
      stroke="#111b21"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    {[42, 64, 86, 108].map((y) => (
      <rect
        key={y}
        x="43"
        y={y}
        width="16"
        height="8"
        rx="4"
        fill="#ffffff"
        stroke="#111b21"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    ))}

    <circle
      cx="93"
      cy="56"
      r="17"
      fill="none"
      stroke="#111b21"
      strokeWidth="3"
    />
    <circle
      cx="93"
      cy="51"
      r="5.5"
      fill="none"
      stroke="#111b21"
      strokeWidth="2.6"
    />
    <path
      d="M 81 67 C 82 60, 104 60, 105 67"
      fill="none"
      stroke="#111b21"
      strokeWidth="2.6"
      strokeLinecap="round"
    />

    <line
      x1="76"
      y1="85"
      x2="110"
      y2="85"
      stroke="#111b21"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <line
      x1="71"
      y1="96"
      x2="115"
      y2="96"
      stroke="#111b21"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <line
      x1="85"
      y1="107"
      x2="101"
      y2="107"
      stroke="#111b21"
      strokeWidth="3"
      strokeLinecap="round"
    />

    <path
      d="M 142 63 C 139 54, 125 51, 117 61 C 108 72, 121 84, 142 98 C 163 84, 176 72, 167 61 C 159 51, 145 54, 142 63 Z"
      fill="#9ae68e"
      stroke="#111b21"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const CallLaptopIllustration = ({ className = "w-44 h-32" }) => (
  <svg
    viewBox="0 0 160 110"
    className={`${className} select-none drop-shadow-md`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse cx="80" cy="98" rx="58" ry="4" fill="#000000" opacity="0.35" />

    <rect
      x="36"
      y="18"
      width="88"
      height="66"
      rx="10"
      fill="#111b21"
      stroke="#1f2c34"
      strokeWidth="2.5"
    />

    <g clipPath="url(#laptopScreenClip)">
      <rect x="40" y="22" width="40" height="58" fill="#00c57c" />
      <line
        x1="45"
        y1="27"
        x2="49"
        y2="31"
        stroke="#111b21"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="49"
        y1="27"
        x2="45"
        y2="31"
        stroke="#111b21"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="45"
        y1="40"
        x2="69"
        y2="40"
        stroke="#111b21"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <line
        x1="45"
        y1="48"
        x2="69"
        y2="48"
        stroke="#111b21"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <line
        x1="45"
        y1="56"
        x2="59"
        y2="56"
        stroke="#111b21"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <rect x="80" y="22" width="40" height="58" fill="#f8faf6" />
      <g transform="translate(100, 51) rotate(-35) scale(0.95)">
        <path
          d="M -9 -14 C -11 -14, -14 -11, -14 -8 C -14 6, -5 15, 9 15 C 12 15, 15 12, 15 10 L 12 2 C 11 0, 9 -1, 7 0 L 4 2 C 0 0, -1 -1, -3 -5 L -1 -8 C 0 -10, 0 -12 -1 -13 L -8 -15 Z"
          fill="#00a884"
          stroke="#111b21"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    </g>

    <defs>
      <clipPath id="laptopScreenClip">
        <rect x="40" y="22" width="80" height="58" rx="7" />
      </clipPath>
    </defs>

    <path
      d="M 28 86 C 28 86, 31 83, 36 83 H 124 C 129 83, 132 86, 132 86 L 136 93 C 136 95, 133 96.5, 129 96.5 H 31 C 27 96.5, 24 95, 24 93 Z"
      fill="#f4f6f3"
      stroke="#111b21"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="73" y="86.5" width="14" height="2" rx="1" fill="#94a3b8" />
  </svg>
);

export const WhatsAppChatsIcon = ({
  size = 24,
  width,
  height,
  className = "",
  strokeWidth = 2,
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M 3.5 5.5 H 17.5 A 3 3 0 0 1 20.5 8.5 V 15.5 A 3 3 0 0 1 17.5 18.5 H 9 A 3 3 0 0 1 6.5 16 V 10 L 3.5 5.5 Z" />
      <path d="M 10.5 10.5 H 16" />
      <path d="M 10.5 14 H 13.8" />
    </svg>
  );
};

export const EncryptionLogo = () => (
  <svg
    viewBox="0 0 240 155"
    className="w-56 h-auto sm:w-64 overflow-visible"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Animated encryption lock illustration"
  >
    <circle
      cx="55"
      cy="76"
      r="35"
      stroke="#F7F4ED"
      strokeWidth="9"
      className="enc-ring"
    />
    <path
      d="M31 56 L79 91"
      stroke="#F7F4ED"
      strokeWidth="9"
      strokeLinecap="round"
      className="enc-slash"
    />
    <path
      d="M105 48 V32 A18 18 0 0 1 141 32 V48"
      stroke="#D9FFD5"
      strokeWidth="13"
      strokeLinecap="round"
      className="enc-shackle"
    />
    <rect
      x="77"
      y="45"
      width="91"
      height="76"
      rx="23"
      fill="#D9FFD5"
      stroke="#17231D"
      strokeWidth="2"
      className="enc-lock"
    />
    <path
      d="M121 61 A10 10 0 0 0 115 79 L108 102 H134 L127 79 A10 10 0 0 0 121 61Z"
      stroke="#17231D"
      strokeWidth="2"
      strokeLinejoin="round"
      fill="#D9FFD5"
      className="enc-keyhole"
    />
    <circle
      cx="174"
      cy="80"
      r="39"
      fill="#16CF70"
      stroke="#17231D"
      strokeWidth="2"
      className="enc-dial"
    />
    <circle
      cx="174"
      cy="80"
      r="32"
      stroke="#17231D"
      strokeWidth="1.7"
      className="enc-dial-inner"
    />

    <g className="enc-hand">
      <path
        d="M174 80 L190 65"
        stroke="#17231D"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M174 80 L187 67"
        stroke="#E2FFE4"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>

    <g className="enc-dots" fill="#D9FFD5" stroke="#17231D">
      <circle cx="174" cy="49" r="2.5" />
      <circle cx="197" cy="63" r="2" />
      <circle cx="201" cy="88" r="2.5" />
      <circle cx="191" cy="107" r="2" />
      <circle cx="159" cy="108" r="2" />
    </g>
    <rect
      x="139"
      y="115"
      width="81"
      height="16"
      rx="8"
      fill="#FFFFFF"
      stroke="#17231D"
      strokeWidth="2"
    />
    <rect
      x="139"
      y="115"
      width="43"
      height="16"
      rx="8"
      fill="#16CF70"
      stroke="#17231D"
      strokeWidth="2"
      className="enc-progress"
    />
    <circle
      cx="173"
      cy="123"
      r="12"
      fill="#16CF70"
      stroke="#17231D"
      strokeWidth="2"
      className="enc-orb"
    />
  </svg>
);

export const VideoCallOutgoingIcon = ({
  size = 22,
  width,
  height,
  className = "",
  color = "currentColor",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14v-4z"
        fill={color}
      />
      <rect x="3" y="6" width="12" height="12" rx="2" fill={color} />
      <path
        d="M15 3h6v6m0-6l-7 7"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const VideoCallIncomingIcon = ({
  size = 22,
  width,
  height,
  className = "",
  color = "currentColor",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14v-4z"
        fill={color}
      />
      <rect x="3" y="6" width="12" height="12" rx="2" fill={color} />
      <path
        d="M9 21H3v-6m0 6l7-7"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const CallOutgoingIcon = ({
  size = 22,
  width,
  height,
  className = "",
  color = "currentColor",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M19.23 15.26l-2.54-.29a1.99 1.99 0 0 0-1.64.57l-1.84 1.84a15.05 15.05 0 0 1-6.59-6.59l1.85-1.85c.43-.43.64-1.03.57-1.64l-.29-2.52a2 2 0 0 0-1.99-1.77H4.41c-1.13 0-2.07.94-2 2.07.53 8.54 7.44 15.45 15.98 15.98 1.13.07 2.07-.87 2.07-2v-2.38c0-1.05-.82-1.93-1.87-1.98z"
        fill={color}
      />
      <path
        d="M15 3h6v6m0-6l-7 7"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const BackspaceIcon = ({
  size = 24,
  width,
  height,
  className = "stroke-current",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
      <line x1="18" y1="9" x2="12" y2="15" />
      <line x1="12" y1="9" x2="18" y2="15" />
    </svg>
  );
};

export const SendPaperPlaneIcon = ({
  size = 16,
  width,
  height,
  className = "",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
};
export const StatusStoryRing = ({
  count = 1,
  size = 54,
  strokeWidth = 4,
  className = "",
  color = "#10b981",
  ...props
}) => {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const segmentLength = circumference / Math.max(1, count);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`pointer-events-none -rotate-90 ${className}`}
      {...props}
    >
      {Array.from({ length: Math.max(1, count) }).map((_, index) => (
        <circle
          key={index}
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={count > 1 ? `${segmentLength - 4} 4` : undefined}
          strokeDashoffset={count > 1 ? -(index * segmentLength) : 0}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
};

export const WhatsAppAiSparklesLargeIcon = ({
  size = 64,
  width,
  height,
  className = "text-[#25d366]",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 100 100"
      width={w}
      height={h}
      fill="currentColor"
      className={className}
      {...props}
    >
      <circle cx="28" cy="30" r="5.5" />
      <path d="M52 14 C52 13 53 12 54 12 C55 12 56 13 56 14 L56 18 L60 18 C61 18 62 19 62 20 C62 21 61 22 60 22 L56 22 L56 26 C56 27 55 28 54 28 C53 28 52 27 52 26 L52 22 L48 22 C47 22 46 21 46 20 C46 19 47 18 48 18 L52 18 Z" />
      <path d="M72 23 C73 21 75 21 76 22 L83 31 C84 32 83 34 81 35 L71 36 C69 36 68 34 69 33 Z" />
      <path d="M50 26 C50 39 39 50 26 50 C39 50 50 61 50 74 C50 61 61 50 74 50 C61 50 50 39 50 26 Z" />
    </svg>
  );
};

export const AiLockQualityIcon = ({
  size = 20,
  width,
  height,
  className = "text-[#8696a0]",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="currentColor"
      className={className}
      {...props}
    >
      <path
        fillRule="evenodd"
        d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z"
        clipRule="evenodd"
      />
    </svg>
  );
};

export const GenerativeAiSparkleIcon = ({
  size = 20,
  width,
  height,
  className = "text-[#8696a0]",
  ...props
}) => {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={w}
      height={h}
      fill="currentColor"
      className={className}
      {...props}
    >
      <path d="M12 2C12 7.52 7.52 12 2 12C7.52 12 12 16.48 12 22C12 16.48 16.48 12 22 12C16.48 12 12 7.52 12 2Z" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="19" r="1.5" />
    </svg>
  );
};

export const DisconnectedIllustration = ({ isDark, isChecking, accent }) => {
  const bubbleFill = isDark ? "#1c2b33" : "#e9f5f2";
  const bubbleStroke = isDark ? "#2d434e" : "#b8dfd4";
  const serverFill = isDark ? "#152026" : "#ffffff";
  const serverStroke = isDark ? "#2f414b" : "#cdd6db";
  const accentColor = isChecking
    ? "#00a884"
    : accent === "amber"
      ? isDark
        ? "#f5b841"
        : "#b45309"
      : isDark
        ? "#f4707a"
        : "#be123c";
  const accentBg = isChecking
      ? isDark
        ? "#0b3b31"
        : "#d9f7ee"
      : accent === "amber"
        ? isDark
          ? "#3b2c12"
          : "#fef3c7"
        : isDark
          ? "#3c1a22"
          : "#ffe4e6";

  return (
    <div className="relative mx-auto flex h-32 w-44 items-center justify-center sm:h-36 sm:w-48">
      <svg
        aria-hidden="true"
        viewBox="0 0 200 140"
        fill="none"
        className="h-full w-full overflow-visible"
      >
        <circle
          cx="100"
          cy="70"
          r="50"
          stroke={isChecking ? "#00a884" : accentColor}
          strokeOpacity="0.22"
          strokeWidth="1.5"
          className="server-offline-ring"
        />
        <circle
          cx="100"
          cy="70"
          r="38"
          stroke={isDark ? "#2a3f4a" : "#cfd9dd"}
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        <g className="server-offline-float">
          <path
            d="M44 48c0-11 9-20 20-20h34c11 0 20 9 20 20v14c0 11-9 20-20 20H72l-16 11v-11h-0c-7-3-12-10-12-20V48Z"
            fill={bubbleFill}
            stroke={bubbleStroke}
            strokeWidth="1.5"
          />
          <rect
            x="59"
            y="45"
            width="28"
            height="4"
            rx="2"
            fill={isDark ? "#4a6572" : "#76a89a"}
            fillOpacity="0.6"
          />
          <rect
            x="59"
            y="55"
            width="19"
            height="4"
            rx="2"
            fill={isDark ? "#4a6572" : "#76a89a"}
            fillOpacity="0.4"
          />

          <g transform="translate(88, 38)">
            <rect
              x="0"
              y="0"
              width="66"
              height="68"
              rx="12"
              fill={serverFill}
              stroke={serverStroke}
              strokeWidth="1.75"
            />
            <rect
              x="9"
              y="11"
              width="48"
              height="19"
              rx="5"
              fill={isDark ? "#1e2c33" : "#f1f4f6"}
              stroke={isDark ? "#2c3f49" : "#dce3e7"}
              strokeWidth="1"
            />
            <circle cx="18" cy="20.5" r="2.75" fill={accentColor} />
            <rect
              x="26"
              y="18.75"
              width="23"
              height="3.5"
              rx="1.75"
              fill={isDark ? "#425864" : "#b8c4cc"}
            />

            <rect
              x="9"
              y="38"
              width="48"
              height="19"
              rx="5"
              fill={isDark ? "#1e2c33" : "#f1f4f6"}
              stroke={isDark ? "#2c3f49" : "#dce3e7"}
              strokeWidth="1"
            />
            <circle
              cx="18"
              cy="47.5"
              r="2.75"
              fill={isDark ? "#4b616e" : "#a8b5be"}
            />
            <rect
              x="26"
              y="45.75"
              width="17"
              height="3.5"
              rx="1.75"
              fill={isDark ? "#425864" : "#b8c4cc"}
            />
          </g>

          <g transform="translate(137, 84)">
            <circle
              cx="14"
              cy="14"
              r="14"
              fill={accentBg}
              stroke={isDark ? "#111b21" : "#ffffff"}
              strokeWidth="2.5"
            />
            {isChecking ? (
              <path
                d="M14 7.5a6.5 6.5 0 1 1-5.6 3.2"
                stroke={accentColor}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  d="M10.5 10.5 17.5 17.5"
                  stroke={accentColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M17.5 10.5 10.5 17.5"
                  stroke={accentColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};

