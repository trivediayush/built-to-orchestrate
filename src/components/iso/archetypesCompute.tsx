import {
  ISO_STROKE,
  IsoBaseSlab,
  IsoBox,
  faceLeftMatrix,
  faceRightMatrix,
  faceTopMatrix,
  iso,
  rawPoly,
  renderStatusDot,
  roundedPoly,
  type ArchetypeRenderContext,
} from './isoMath';

export type ComputeArchetype =
  | 'iso-device'
  | 'iso-crowd'
  | 'iso-cluster'
  | 'iso-server'
  | 'iso-pod'
  | 'iso-chip';

export function renderComputeArchetype(
  primitive: ComputeArchetype,
  ctx: ArchetypeRenderContext
) {
  const {
    node,
    idPrefix,
    isPaused,
    ramp,
    topFill,
    leftFill,
    rightFill,
    slateTop,
    slateLeft,
    slateRight,
    softShadowFilter,
  } = ctx;

  switch (primitive) {
    /* 1. Laptop / Client Terminal (`iso-device`) */
    case 'iso-device': {
      const accent = node.status === 'alert' ? '#E11D48' : '#6D28D9';
      return (
        <g transform="translate(0, 6)">
          <path
            d={roundedPoly(
              [iso(-1.25, 1.5, -6), iso(1.25, 1.5, -6), iso(1.25, -1.5, -6), iso(-1.25, -1.5, -6)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Laptop base keyboard deck */}
          <IsoBox
            x0={-1.18}
            x1={1.18}
            y0={-1.45}
            y1={1.45}
            z0={-4}
            z1={1.5}
            topFill={node.status === 'alert' ? topFill : slateTop}
            leftFill={node.status === 'alert' ? leftFill : slateLeft}
            rightFill={node.status === 'alert' ? rightFill : slateRight}
            strokeWidth={1.5}
            r={1.8}
          />
          {/* Keyboard rows & trackpad mapped onto top face */}
          <g transform={faceTopMatrix(-1.02, -1.25, 1.5)}>
            <rect x="2" y="4" width="31" height="17" rx="1.8" fill="#E2E2EC" stroke={ISO_STROKE} strokeOpacity="0.22" strokeWidth="0.8" />
            {[7.5, 11.5, 15.5].map((ry) => (
              <line key={ry} x1="4.5" y1={ry} x2="30.5" y2={ry} stroke="#FFFFFF" strokeWidth="2.1" strokeDasharray="3.2 1.6" strokeLinecap="round" />
            ))}
            <rect x="11.5" y="23.5" width="12" height="7" rx="1.4" fill="#FFFFFF" fillOpacity="0.7" stroke={ISO_STROKE} strokeOpacity="0.28" strokeWidth="0.8" />
          </g>
          {/* Upright hinged screen housing */}
          <IsoBox
            x0={-1.16}
            x1={-0.84}
            y0={-1.42}
            y1={1.42}
            z0={1.5}
            z1={30}
            topFill={node.status === 'alert' ? topFill : slateTop}
            leftFill={node.status === 'alert' ? leftFill : slateLeft}
            rightFill={node.status === 'alert' ? rightFill : slateRight}
            strokeWidth={1.5}
            r={1.8}
          />
          {/* Screen bezel & terminal/browser UI mapped onto front-right face */}
          <g transform={faceRightMatrix(-0.84, -1.42, 30)}>
            <rect x="2.6" y="2.6" width="34.6" height="23.2" rx="2.2" fill={`url(#${idPrefix}-screen-dark)`} stroke={ISO_STROKE} strokeWidth="0.9" />
            {/* Window traffic dots */}
            <circle cx="6.2" cy="6.2" r="1.2" fill="#F95738" />
            <circle cx="9.8" cy="6.2" r="1.2" fill="#D91E75" />
            <circle cx="13.4" cy="6.2" r="1.2" fill="#059669" />
            {/* URL / prompt bar */}
            <rect x="16.8" y="4.9" width="17.2" height="2.6" rx="1.3" fill="#3B3B54" />
            {/* 3 crisp terminal/code lines */}
            <line x1="5.6" y1="12" x2="21.5" y2="12" stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.85" strokeLinecap="round" />
            <line x1="5.6" y1="16.5" x2="28.5" y2="16.5" stroke={accent === '#E11D48' ? '#FDA4AF' : '#A78BFA'} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="5.6" y1="21" x2="15" y2="21" stroke="#34D399" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="17" y="19.8" width="2.6" height="2.6" rx="0.4" fill="#FFFFFF" fillOpacity="0.8" />
            {/* Diagonal glass glare */}
            <path d="M 27,3 L 34,3 L 22,25.5 L 17,25.5 Z" fill="#FFFFFF" fillOpacity="0.08" />
          </g>
          {renderStatusDot(...iso(1.18, 0.9, 1.5), node.status, isPaused)}
        </g>
      );
    }

    /* 2. Traffic / User Crowd Platform (`iso-crowd`) */
    case 'iso-crowd': {
      // 3x2 grid of miniature user pawns depth-sorted back-to-front by (x - y) ascending
      const pawnSpecs: Array<{ x: number; y: number; color: string }> = [
        { x: -0.68, y: 0.92, color: '#6D28D9' },
        { x: 0.56, y: 0.92, color: '#F95738' },
        { x: -0.68, y: 0.0, color: '#D91E75' },
        { x: 0.56, y: 0.0, color: '#059669' },
        { x: -0.68, y: -0.92, color: '#F95738' },
        { x: 0.56, y: -0.92, color: '#6D28D9' },
      ].sort((a, b) => a.x - a.y - (b.x - b.y));

      return (
        <g transform="translate(0, 2)">
          <IsoBaseSlab
            hx={1.5}
            hy={1.5}
            z0={-6}
            z1={0}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          {pawnSpecs.map((p, idx) => {
            const [sx, sy] = iso(p.x, p.y, 0);
            return (
              <g key={idx} transform={`translate(${sx}, ${sy})`}>
                <ellipse cx="0" cy="0.5" rx="4.6" ry="2.1" fill="#111116" fillOpacity="0.14" />
                {/* Isometric dome torso */}
                <path
                  d="M -4.6,0 Q -4.6,-8.5 0,-8.5 Q 4.6,-8.5 4.6,0 Z"
                  fill={p.color}
                  stroke={ISO_STROKE}
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />
                {/* Crisp circular head */}
                <circle cx="0" cy="-12.2" r="3.4" fill={p.color} stroke={ISO_STROKE} strokeWidth="1.25" />
                <circle cx="-1" cy="-13.2" r="0.9" fill="#FFFFFF" fillOpacity="0.68" />
              </g>
            );
          })}
          {renderStatusDot(...iso(1.15, 0.9, 0), node.status, isPaused)}
        </g>
      );
    }

    /* 3. Multi-Node Cluster / Region (`iso-cluster`) */
    case 'iso-cluster': {
      const workerTop = `url(#${idPrefix}-slate-top)`;
      const workerLeft = `url(#${idPrefix}-slate-left)`;
      const workerRight = `url(#${idPrefix}-slate-right)`;
      const ctrlTop = `url(#${idPrefix}-violet-top)`;
      const ctrlLeft = `url(#${idPrefix}-violet-left)`;
      const ctrlRight = `url(#${idPrefix}-violet-right)`;
      const dot1 = node.status === 'alert' ? '#E11D48' : '#059669';

      return (
        <g transform="translate(0, 3)">
          <IsoBaseSlab
            hx={1.55}
            hy={1.55}
            z0={-6}
            z1={0}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          {/* Corner bracket markers on deck top */}
          <g transform={faceTopMatrix(-1.42, -1.42, 0)} fill="none" stroke={ramp.accent} strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round">
            <path d="M 1,7 L 1,1 L 7,1" />
            <path d="M 33,1 L 39,1 L 39,7" />
            <path d="M 39,33 L 39,39 L 33,39" />
            <path d="M 7,39 L 1,39 L 1,33" />
          </g>
          {/* Subtle interconnect traces between towers */}
          <g fill="none" stroke={ramp.accent} strokeWidth="1.3" strokeOpacity="0.55" strokeDasharray="3 2">
            <path d={`M ${iso(-0.6, 0.2, 0)[0]} ${iso(-0.6, 0.2, 0)[1]} L ${iso(0.05, -0.55, 0)[0]} ${iso(0.05, -0.55, 0)[1]}`} />
            <path d={`M ${iso(0.6, 0.2, 0)[0]} ${iso(0.6, 0.2, 0)[1]} L ${iso(0.05, -0.55, 0)[0]} ${iso(0.05, -0.55, 0)[1]}`} />
          </g>
          {/* Back-left worker tower (tallest) */}
          <IsoBox
            x0={-1.08}
            x1={-0.25}
            y0={0.18}
            y1={1.02}
            z0={0}
            z1={30}
            topFill={workerTop}
            leftFill={workerLeft}
            rightFill={workerRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(-0.25, 0.18, 30)}>
            <line x1="2.2" y1="7" x2="9.4" y2="7" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="2.2" y1="12" x2="9.4" y2="12" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="8" cy="21" r="1.7" fill={dot1} stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
          {/* Back-right worker tower */}
          <IsoBox
            x0={0.25}
            x1={1.08}
            y0={0.18}
            y1={1.02}
            z0={0}
            z1={24}
            topFill={workerTop}
            leftFill={workerLeft}
            rightFill={workerRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(1.08, 0.18, 24)}>
            <line x1="2.2" y1="6.5" x2="9.4" y2="6.5" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="2.2" y1="11.5" x2="9.4" y2="11.5" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="8" cy="18" r="1.7" fill={dot1} stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
          {/* Front compact control-plane cube */}
          <IsoBox
            x0={-0.46}
            x1={0.5}
            y0={-1.08}
            y1={-0.16}
            z0={0}
            z1={16}
            topFill={node.status === 'alert' ? topFill : ctrlTop}
            leftFill={node.status === 'alert' ? leftFill : ctrlLeft}
            rightFill={node.status === 'alert' ? rightFill : ctrlRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(0.5, -1.08, 16)}>
            <rect x="2.2" y="3.5" width="8.5" height="3.2" rx="0.8" fill={node.status === 'alert' ? '#E11D48' : '#6D28D9'} fillOpacity="0.8" />
            <circle cx="3.8" cy="11" r="1.6" fill="#059669" stroke="#FFFFFF" strokeWidth="0.6" />
            <circle cx="8.2" cy="11" r="1.6" fill="#F95738" stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
        </g>
      );
    }

    /* 4. Tall 3U Server Rack Tower (`iso-server`) */
    case 'iso-server': {
      const ledColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.2}
            hy={1.2}
            z0={-6}
            z1={-2}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          <IsoBox
            x0={-0.88}
            x1={0.88}
            y0={-1.0}
            y1={1.0}
            z0={-2}
            z1={34}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Top exhaust grill lines */}
          <g transform={faceTopMatrix(-0.62, -0.7, 34)}>
            {[3, 8, 13].map((v) => (
              <line key={v} x1="1" y1={v} x2="18.5" y2={v} stroke={ISO_STROKE} strokeOpacity="0.26" strokeWidth="1.4" strokeLinecap="round" />
            ))}
          </g>
          {/* Side accent stripe */}
          <g transform={faceLeftMatrix(-0.88, -1.0, 34)}>
            <rect x="4" y="6" width="16.5" height="24" rx="2" fill="#FFFFFF" fillOpacity="0.25" stroke={ISO_STROKE} strokeOpacity="0.16" strokeWidth="0.9" />
            {[10, 15, 20, 25].map((vy) => (
              <line key={vy} x1="7" y1={vy} x2="17.5" y2={vy} stroke={ramp.accent} strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
            ))}
          </g>
          {/* 3U drive / blade bays on front-right face */}
          <g transform={faceRightMatrix(0.88, -1.0, 34)}>
            {[3, 13.5, 24].map((by, idx) => (
              <g key={idx}>
                <rect x="2.6" y={by} width="22.8" height="8.5" rx="1.6" fill="#FFFFFF" fillOpacity="0.72" stroke={ISO_STROKE} strokeOpacity="0.45" strokeWidth="0.9" />
                {/* Vent slits */}
                <line x1="5.2" y1={by + 3} x2="14.2" y2={by + 3} stroke={ISO_STROKE} strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
                <line x1="5.2" y1={by + 5.6} x2="14.2" y2={by + 5.6} stroke={ISO_STROKE} strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
                {/* 2 status LEDs */}
                <circle cx="19" cy={by + 4.25} r="1.4" fill={idx === 2 ? ramp.accent : ledColor} />
                <circle cx="22.6" cy={by + 4.25} r="1.2" fill={idx === 0 ? '#059669' : '#D8D8E4'} />
              </g>
            ))}
          </g>
          {renderStatusDot(...iso(0.88, 0.85, 34), node.status, isPaused)}
        </g>
      );
    }

    /* 5. Shipping Container Pod Cube (`iso-pod`) */
    case 'iso-pod': {
      return (
        <g transform="translate(0, 5)">
          <IsoBaseSlab
            hx={1.32}
            hy={1.32}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          <IsoBox
            x0={-1.02}
            x1={1.02}
            y0={-1.02}
            y1={1.02}
            z0={-2}
            z1={24}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.6}
          />
          {/* Top face container ribs & center hatch */}
          <g transform={faceTopMatrix(-1.02, -1.02, 24)}>
            {[5, 10, 18.5, 23.5].map((vy) => (
              <line key={vy} x1="3.2" y1={vy} x2="25.4" y2={vy} stroke={ramp.accent} strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" />
            ))}
            <rect x="9.8" y="9.8" width="9" height="9" rx="1.8" fill="#FFFFFF" fillOpacity="0.88" stroke={ISO_STROKE} strokeOpacity="0.5" strokeWidth="1.1" />
            <circle cx="14.3" cy="14.3" r="2.2" fill={ramp.accent} />
          </g>
          {/* Left face vertical shipping-container corrugation louvers */}
          <g transform={faceLeftMatrix(-1.02, -1.02, 24)}>
            {[4.5, 9.5, 14.5, 19.5, 24].map((ux) => (
              <line key={ux} x1={ux} y1="3.5" x2={ux} y2="22.5" stroke={ISO_STROKE} strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
            ))}
          </g>
          {/* Right face cargo double doors + latch bars + health LED */}
          <g transform={faceRightMatrix(1.02, -1.02, 24)}>
            <rect x="2.8" y="2.8" width="23" height="20.4" rx="1.6" fill="none" stroke={ISO_STROKE} strokeOpacity="0.34" strokeWidth="1" />
            <line x1="14.3" y1="2.8" x2="14.3" y2="23.2" stroke={ISO_STROKE} strokeOpacity="0.4" strokeWidth="1.1" />
            <line x1="11.4" y1="7" x2="11.4" y2="19" stroke={ramp.accent} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="17.2" y1="7" x2="17.2" y2="19" stroke={ramp.accent} strokeWidth="1.6" strokeLinecap="round" />
            <rect x="4.8" y="4.8" width="4.4" height="2.4" rx="0.8" fill="#FFFFFF" fillOpacity="0.85" />
          </g>
          {renderStatusDot(...iso(1.02, 0.72, 24), node.status, isPaused)}
        </g>
      );
    }

    /* 6. Silicon IC / Kernel / CPU / GPU Chip (`iso-chip`) */
    case 'iso-chip': {
      const pinPositions = [-0.95, -0.47, 0, 0.47, 0.95];
      return (
        <g transform="translate(0, 2)">
          <path
            d={roundedPoly(
              [iso(-1.55, 1.55, -7), iso(1.55, 1.55, -7), iso(1.55, -1.55, -7), iso(-1.55, -1.55, -7)],
              5
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Protruding metallic pins along front-left (y = -1.4..-1.75) */}
          {pinPositions.map((px, i) => (
            <path
              key={`lp-${i}`}
              d={rawPoly([
                iso(px - 0.1, -1.36, -1),
                iso(px + 0.1, -1.36, -1),
                iso(px + 0.1, -1.78, -5.5),
                iso(px - 0.1, -1.78, -5.5),
              ])}
              fill="#D8D8E4"
              stroke={ISO_STROKE}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
          ))}
          {/* Protruding metallic pins along front-right (x = 1.4..1.75) */}
          {pinPositions.map((py, i) => (
            <path
              key={`rp-${i}`}
              d={rawPoly([
                iso(1.36, py - 0.1, -1),
                iso(1.36, py + 0.1, -1),
                iso(1.78, py + 0.1, -5.5),
                iso(1.78, py - 0.1, -5.5),
              ])}
              fill="#C7C7D6"
              stroke={ISO_STROKE}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
          ))}
          {/* Wide flat IC body */}
          <IsoBox
            x0={-1.38}
            x1={1.38}
            y0={-1.38}
            y1={1.38}
            z0={-6}
            z1={8}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={2}
          />
          {/* Etched silicon die & copper circuit traces */}
          <g transform={faceTopMatrix(-1.38, -1.38, 8)}>
            {/* Fine traces fanning outward */}
            <g stroke={ramp.accent} strokeOpacity="0.45" strokeWidth="1.35" strokeLinecap="round">
              <line x1="12" y1="2" x2="12" y2="10.5" />
              <line x1="19.3" y1="2" x2="19.3" y2="10.5" />
              <line x1="26.6" y1="2" x2="26.6" y2="10.5" />
              <line x1="12" y1="28.1" x2="12" y2="36.6" />
              <line x1="19.3" y1="28.1" x2="19.3" y2="36.6" />
              <line x1="26.6" y1="28.1" x2="26.6" y2="36.6" />
              <line x1="2" y1="12" x2="10.5" y2="12" />
              <line x1="2" y1="19.3" x2="10.5" y2="19.3" />
              <line x1="2" y1="26.6" x2="10.5" y2="26.6" />
              <line x1="28.1" y1="12" x2="36.6" y2="12" />
              <line x1="28.1" y1="19.3" x2="36.6" y2="19.3" />
              <line x1="28.1" y1="26.6" x2="36.6" y2="26.6" />
            </g>
            {/* Outer etched die */}
            <rect x="9.6" y="9.6" width="19.4" height="19.4" rx="2.6" fill="#FFFFFF" fillOpacity="0.92" stroke={ISO_STROKE} strokeWidth="1.25" />
            {/* Inner active core square */}
            <rect x="13.8" y="13.8" width="11" height="11" rx="1.6" fill={ramp.accent} fillOpacity="0.9" stroke={ISO_STROKE} strokeWidth="0.9" />
            <circle cx="19.3" cy="19.3" r="2.2" fill="#FFFFFF" fillOpacity="0.88" />
          </g>
          {renderStatusDot(...iso(1.15, 0.85, 8), node.status, isPaused)}
        </g>
      );
    }

  }
}
