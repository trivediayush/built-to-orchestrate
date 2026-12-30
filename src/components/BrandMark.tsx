interface BrandMarkProps {
  size?: number;
  framed?: boolean;
  className?: string;
}

/**
 * Isometric Orchestration Triad — cohesive brand mark matching Vibrant Studio Light.
 */
export function BrandMark({
  size = 28,
  framed = true,
  className,
}: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Studio Light Squircle Frame */}
      {framed && (
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill="#FFFFFF"
          stroke="#111116"
          strokeWidth="3"
        />
      )}

      {/* Orchestration Mesh Links (connecting 3 nodes to central control core) */}
      <path
        d="M32 22V33M21 40L32 33M43 40L32 33"
        stroke="#111116"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Top Node (Coral — Control / API) */}
      <polygon
        points="32,10 42,15.5 32,21 22,15.5"
        fill="#F95738"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="22,15.5 32,21 32,26.5 22,21"
        fill="#D94126"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="42,15.5 32,21 32,26.5 42,21"
        fill="#FF7B5E"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Bottom-Left Node (Electric Violet — Network / Mesh) */}
      <polygon
        points="19,34 29,39.5 19,45 9,39.5"
        fill="#7C3AED"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="9,39.5 19,45 19,50.5 9,45"
        fill="#5B21B6"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="29,39.5 19,45 19,50.5 29,45"
        fill="#A78BFA"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Bottom-Right Node (Emerald — Healthy / Ready Workload) */}
      <polygon
        points="45,34 55,39.5 45,45 35,39.5"
        fill="#10B981"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="35,39.5 45,45 45,50.5 35,45"
        fill="#047857"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="55,39.5 45,45 45,50.5 55,45"
        fill="#34D399"
        stroke="#111116"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Central Orchestration Hub Core */}
      <circle
        cx="32"
        cy="33"
        r="5"
        fill="#FFFFFF"
        stroke="#111116"
        strokeWidth="2.6"
      />
    </svg>
  );
}
