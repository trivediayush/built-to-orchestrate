import { getZoneCornerTag, isLeaderNode } from '../../logic/isoArchetypeResolver';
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
  round2,
  roundedPoly,
  type ArchetypeRenderContext,
  type Pt2,
} from './isoMath';

export type InfraArchetype =
  | 'iso-switch'
  | 'iso-api'
  | 'iso-vault'
  | 'iso-shield'
  | 'iso-monitor'
  | 'iso-gitops'
  | 'iso-cylinder'
  | 'iso-globe'
  | 'iso-zone';

export function renderInfraArchetype(
  primitive: InfraArchetype,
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
    /* 7. Sleek 1U Network Switch / Load Balancer (`iso-switch`) */
    case 'iso-switch': {
      const linkColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 4)">
          <path
            d={roundedPoly(
              [iso(-1.18, 1.88, -8), iso(1.18, 1.88, -8), iso(1.18, -1.88, -8), iso(-1.18, -1.88, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          <IsoBox
            x0={-1.15}
            x1={1.15}
            y0={-1.85}
            y1={1.85}
            z0={-6}
            z1={10}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Bidirectional routing arrows on top face */}
          <g transform={faceTopMatrix(-1.15, -1.85, 10)} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" y1="11.5" x2="42" y2="11.5" stroke={ramp.accent} strokeWidth="2.4" />
            <polyline points="35.5,7.2 42,11.5 35.5,15.8" stroke={ramp.accent} strokeWidth="2.4" />
            <line x1="42" y1="21" x2="10" y2="21" stroke={ISO_STROKE} strokeWidth="2.2" />
            <polyline points="16.5,16.7 10,21 16.5,25.3" stroke={ISO_STROKE} strokeWidth="2.2" />
          </g>
          {/* 5 Ethernet / SFP ports + link LEDs on front-right face */}
          <g transform={faceRightMatrix(1.15, -1.85, 10)}>
            {[4.5, 13.5, 22.5, 31.5, 40.5].map((px, i) => (
              <g key={i}>
                <rect x={px} y="6.8" width="6.2" height="5.8" rx="1" fill="#181826" stroke={ISO_STROKE} strokeWidth="0.7" />
                <rect x={px + 1.5} y="10.8" width="3.2" height="1.2" rx="0.4" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx={px + 3.1} cy="4.2" r="1.4" fill={i === 4 ? '#F95738' : linkColor} />
              </g>
            ))}
          </g>
          {/* Front-left rack ear vents */}
          <g transform={faceLeftMatrix(-1.15, -1.85, 10)}>
            <line x1="4" y1="6.5" x2="22" y2="6.5" stroke={ISO_STROKE} strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="4" y1="10.5" x2="17" y2="10.5" stroke={ramp.accent} strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {renderStatusDot(...iso(1.15, 1.48, 10), node.status, isPaused)}
        </g>
      );
    }

    /* 8. Extruded Hexagonal Control Plane / API Hub (`iso-api`) */
    case 'iso-api': {
      const R = 1.56;
      const z0 = -6;
      const z1 = 16;
      const ring: Array<[number, number]> = Array.from({ length: 6 }, (_, i) => {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        return [R * Math.cos(ang), R * Math.sin(ang)];
      });

      // Build all 6 side faces and sort back-to-front by centroid (x - y) ascending
      const sides = ring.map((a, i) => {
        const b = ring[(i + 1) % 6];
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        const depth = mx - my;
        const isRightFacing = mx + my >= 0;
        const shade = isRightFacing ? rightFill : leftFill;
        return {
          depth,
          pts: [iso(a[0], a[1], z1), iso(b[0], b[1], z1), iso(b[0], b[1], z0), iso(a[0], a[1], z0)] as Pt2[],
          fill: shade,
          mx,
          my,
        };
      });
      const visibleSides = sides.sort((a, b) => a.depth - b.depth).slice(-3);
      const topPts: Pt2[] = ring.map(([x, y]) => iso(x, y, z1));
      const shadowPts: Pt2[] = ring.map(([x, y]) => iso(x, y, z0 - 2));

      return (
        <g transform="translate(0, 4)">
          <path d={roundedPoly(shadowPts, 3)} fill="#111116" filter={softShadowFilter} />
          {/* 3 front-facing extruded hexagonal walls */}
          {visibleSides.map((s, idx) => (
            <path
              key={idx}
              d={rawPoly(s.pts)}
              fill={s.fill}
              stroke={ISO_STROKE}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
          ))}
          {/* Subtle API port pins on the two outermost front walls */}
          {[visibleSides[1], visibleSides[2]].map((s, idx) => {
            if (!s) return null;
            const [px, py] = iso(s.mx * 1.03, s.my * 1.03, (z0 + z1) * 0.5);
            return (
              <circle
                key={`pin-${idx}`}
                cx={px}
                cy={py}
                r="2.4"
                fill="#FFFFFF"
                stroke={ISO_STROKE}
                strokeWidth="1.1"
              />
            );
          })}
          {/* Flat-topped hexagonal cap */}
          <path
            d={roundedPoly(topPts, 2)}
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          {/* Subtle inner white rim */}
          <path
            d={roundedPoly(
              ring.map(([x, y]) => iso(x * 0.84, y * 0.84, z1)),
              1.6
            )}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.72"
            strokeWidth="1.15"
          />
          {/* Control-hub wheel emblem centered on top hex face */}
          <g transform={faceTopMatrix(0, 0, z1)} fill="none" strokeLinecap="round">
            <circle cx="0" cy="0" r="10.5" stroke={ramp.accent} strokeWidth="2.1" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={round2(Math.cos(rad) * 3.8)}
                  y1={round2(Math.sin(rad) * 3.8)}
                  x2={round2(Math.cos(rad) * 13.8)}
                  y2={round2(Math.sin(rad) * 13.8)}
                  stroke={ISO_STROKE}
                  strokeWidth="1.6"
                />
              );
            })}
            <circle cx="0" cy="0" r="4" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1.2" />
          </g>
          {renderStatusDot(...iso(R * 0.65, R * 0.35, z1), node.status, isPaused)}
        </g>
      );
    }

    /* 9. Armored Security Vault / Safe (`iso-vault`) */
    case 'iso-vault': {
      const lockColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 4)">
          <path
            d={roundedPoly(
              [iso(-1.22, 1.22, -8), iso(1.22, 1.22, -8), iso(1.22, -1.22, -8), iso(-1.22, -1.22, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Heavy safe body */}
          <IsoBox
            x0={-1.12}
            x1={1.12}
            y0={-1.12}
            y1={1.12}
            z0={-6}
            z1={24}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.65}
            r={2}
          />
          {/* Chamfered top armor bezel */}
          <IsoBox
            x0={-0.84}
            x1={0.84}
            y0={-0.84}
            y1={0.84}
            z0={24}
            z1={27.5}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.35}
            r={1.4}
          />
          {/* Keyhole lock mark on top bezel */}
          <g transform={faceTopMatrix(0, 0, 27.5)}>
            <circle cx="0" cy="-1.2" r="2.6" fill={ramp.accent} />
            <rect x="-1.2" y="0.5" width="2.4" height="4" rx="0.8" fill={ramp.accent} />
          </g>
          {/* Heavy recessed vault door & combination dial on front-right face */}
          <g transform={faceRightMatrix(1.12, -1.12, 24)}>
            <rect x="3.5" y="3.2" width="24.2" height="23.6" rx="2.4" fill="#FFFFFF" fillOpacity="0.6" stroke={ISO_STROKE} strokeWidth="1.25" />
            {/* 2 heavy hinges */}
            <rect x="1.8" y="6.2" width="3.2" height="5" rx="0.9" fill={ISO_STROKE} />
            <rect x="1.8" y="18.2" width="3.2" height="5" rx="0.9" fill={ISO_STROKE} />
            {/* Combination dial + 4 ticks */}
            <circle cx="16.2" cy="15.2" r="6.8" fill={ramp.soft} stroke={ISO_STROKE} strokeWidth="1.3" />
            <circle cx="16.2" cy="15.2" r="2.8" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1" />
            <line x1="16.2" y1="9.6" x2="16.2" y2="11.6" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="16.2" y1="18.8" x2="16.2" y2="20.8" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="10.6" y1="15.2" x2="12.6" y2="15.2" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="19.8" y1="15.2" x2="21.8" y2="15.2" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            {/* Locked status LED */}
            <circle cx="24" cy="6.6" r="1.9" fill={lockColor} stroke="#FFFFFF" strokeWidth="0.7" />
          </g>
          {renderStatusDot(...iso(0.84, 0.72, 27.5), node.status, isPaused)}
        </g>
      );
    }

    /* 10. Tall Narrow Firewall / Policy Shield Monolith (`iso-shield`) */
    case 'iso-shield': {
      const barColor = node.status === 'alert' ? '#E11D48' : ramp.accent;
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.2}
            hy={1.2}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          {/* Tall narrow architectural monolith */}
          <IsoBox
            x0={-0.5}
            x1={0.5}
            y0={-1.02}
            y1={1.02}
            z0={-2}
            z1={36}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.65}
            r={1.8}
          />
          {/* Top accent cap strip */}
          <g transform={faceTopMatrix(-0.34, -0.78, 36)}>
            <rect x="0" y="0" width="21.8" height="9.5" rx="2" fill={barColor} fillOpacity="0.88" />
          </g>
          {/* Embossed shield emblem + policy status bar on front-right face */}
          <g transform={faceRightMatrix(0.5, -1.02, 36)}>
            <path
              d="M 14.3,6 L 23.6,9.6 L 22.6,18.2 C 21.4,22.8 18.2,25.5 14.3,27.2 C 10.4,25.5 7.2,22.8 6,18.2 L 5,9.6 Z"
              fill="#FFFFFF"
              stroke={ISO_STROKE}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M 10.6,16.5 L 13.4,19.4 L 18.4,13.6"
              fill="none"
              stroke={barColor}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Policy status bar */}
            <rect x="5.6" y="30.8" width="17.4" height="3.2" rx="1.6" fill={barColor} />
          </g>
          {/* Side vertical security groove */}
          <g transform={faceLeftMatrix(-0.5, -1.02, 36)}>
            <line x1="7" y1="6" x2="7" y2="32" stroke={barColor} strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          {renderStatusDot(...iso(0.5, 0.82, 36), node.status, isPaused)}
        </g>
      );
    }

    /* 11. Angled Telemetry Display Monitor (`iso-monitor`) */
    case 'iso-monitor': {
      const waveColor = node.status === 'alert' ? '#FB7185' : '#34D399';
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.15}
            hy={1.15}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          {/* Slim center pedestal */}
          <IsoBox
            x0={-0.28}
            x1={0.28}
            y0={-0.32}
            y1={0.32}
            z0={-2}
            z1={7}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            strokeWidth={1.3}
            r={1}
          />
          {/* Wide telemetry monitor housing */}
          <IsoBox
            x0={-0.38}
            x1={0.38}
            y0={-1.52}
            y1={1.52}
            z0={7}
            z1={34}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Dark bezel screen w/ sparkline wave & 3 mini bar columns */}
          <g transform={faceRightMatrix(0.38, -1.52, 34)}>
            <rect x="2.6" y="2.8" width="37.4" height="21.4" rx="2.2" fill={`url(#${idPrefix}-screen-dark)`} stroke={ISO_STROKE} strokeWidth="0.9" />
            {/* Grid baseline */}
            <line x1="6" y1="13" x2="36.5" y2="13" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="0.8" />
            {/* Sparkline telemetry wave */}
            <polyline
              points="5.8,11.8 10.6,11.8 13.8,6.8 17.6,14.2 21.8,8.8 25.4,11.8 30.2,6.2 33.8,10.2 36.8,10.2"
              fill="none"
              stroke={waveColor}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* 3 mini vertical bar columns in Emerald / Coral / Violet */}
            <rect x="7" y="17.8" width="5.2" height="4.2" rx="1" fill="#059669" />
            <rect x="14.5" y="15.8" width="5.2" height="6.2" rx="1" fill="#F95738" />
            <rect x="22" y="16.8" width="5.2" height="5.2" rx="1" fill="#8B5CF6" />
            <circle cx="33.5" cy="19.5" r="2.1" fill={waveColor} />
          </g>
          {renderStatusDot(...iso(0.38, 1.32, 34), node.status, isPaused)}
        </g>
      );
    }

    /* 12. Stacked GitOps Blueprint Cards (`iso-gitops`) */
    case 'iso-gitops': {
      return (
        <g transform="translate(0, 3)">
          <path
            d={roundedPoly(
              [iso(-1.3, 1.35, -8), iso(1.35, 1.35, -8), iso(1.35, -1.3, -8), iso(-1.3, -1.3, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Card 1 (bottom) */}
          <IsoBox
            x0={-1.18}
            x1={1.32}
            y0={-1.26}
            y1={1.24}
            z0={-6}
            z1={-1}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            strokeWidth={1.35}
            r={1.8}
          />
          {/* Card 2 (middle, slightly offset) */}
          <IsoBox
            x0={-1.32}
            x1={1.18}
            y0={-1.12}
            y1={1.38}
            z0={2}
            z1={7}
            topFill={`url(#${idPrefix}-violet-top)`}
            leftFill={`url(#${idPrefix}-violet-left)`}
            rightFill={`url(#${idPrefix}-violet-right)`}
            strokeWidth={1.4}
            r={1.8}
          />
          {/* Card 3 (top hero card) */}
          <IsoBox
            x0={-1.24}
            x1={1.24}
            y0={-1.24}
            y1={1.24}
            z0={10}
            z1={15}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.55}
            r={1.8}
          />
          {/* Git branch & merge graph mapped onto top card */}
          <g transform={faceTopMatrix(-1.24, -1.24, 15)} fill="none" strokeLinecap="round">
            <line x1="11.5" y1="7.5" x2="11.5" y2="27.5" stroke={ISO_STROKE} strokeWidth="2.1" />
            <path d="M 24.5,10 C 24.5,19 16,17 11.5,24.5" stroke={ramp.accent} strokeWidth="2.2" />
            <circle cx="11.5" cy="7.5" r="3.4" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="11.5" cy="27.5" r="3.4" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="24.5" cy="9.5" r="3.4" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="11.5" cy="17.5" r="2.2" fill="#059669" stroke={ISO_STROKE} strokeWidth="1.1" />
          </g>
          {renderStatusDot(...iso(1.12, 0.9, 15), node.status, isPaused)}
        </g>
      );
    }

    /* 13. Stacked 3D Database / Raft Cylinder (`iso-cylinder`) */
    case 'iso-cylinder': {
      const showCrown = isLeaderNode(node);
      return (
        <g>
          <ellipse cx="0" cy="24" rx="38" ry="13.5" fill="#111116" filter={softShadowFilter} />
          {/* Cylinder side body */}
          <path
            d="M -38,-14 L -38,14 A 38 13.5 0 0 0 38,14 L 38,-14 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Right-side tonal wrap shadow */}
          <path
            d="M 4,-1 L 4,27 A 38 13.5 0 0 0 38,14 L 38,-14 A 38 13.5 0 0 1 4,-1 Z"
            fill={ramp.sideRight}
            fillOpacity="0.58"
            stroke="none"
          />
          {/* Specular sheen stripe */}
          <path
            d="M -22,-3 L -22,19"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          {/* Crisp mid-seam rings */}
          <path
            d="M -38,-1 A 38 13.5 0 0 0 38,-1"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.4"
            strokeOpacity="0.38"
          />
          <path
            d="M -38,7.5 A 38 13.5 0 0 0 38,7.5"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.2"
            strokeOpacity="0.28"
          />
          {/* Top beveled ellipse cap */}
          <ellipse cx="0" cy="-14" rx="38" ry="13.5" fill={topFill} stroke={ISO_STROKE} strokeWidth="1.65" />
          <ellipse
            cx="0"
            cy="-14"
            rx="32"
            ry="10.2"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.3"
          />
          <path
            d="M -18,-18 A 21 7 0 0 1 15,-19"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.36"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* 3 front status / quorum LEDs */}
          {[-11, 0, 11].map((dx, i) => (
            <circle
              key={i}
              cx={dx}
              cy={i === 1 ? 18.8 : 17.5}
              r="2.4"
              fill={node.status === 'alert' && i === 2 ? '#E11D48' : i === 0 ? ramp.accent : '#059669'}
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
          ))}
          {/* Floating Leader crown */}
          {showCrown && (
            <g transform="translate(0, -34)">
              <polygon
                points="-10,6 -12,-3 -5,1 0,-7 5,1 12,-3 10,6"
                fill={`url(#${idPrefix}-crown-grad)`}
                stroke={ISO_STROKE}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="-7" r="1.7" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="0.9" />
              <line x1="-6" y1="3.4" x2="6" y2="3.4" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
        </g>
      );
    }

    /* 14. Wireframe Globe & Orbital Ring on Pedestal (`iso-globe`) */
    case 'iso-globe':
      return (
        <g>
          <g transform="translate(0, 20)">
            <IsoBaseSlab
              hx={0.96}
              hy={0.96}
              z0={-5}
              z1={0}
              topFill={topFill}
              leftFill={leftFill}
              rightFill={rightFill}
              shadowFilter={softShadowFilter}
            />
          </g>
          {/* Compact riser post */}
          <rect x="-3.2" y="13" width="6.4" height="7" rx="1" fill={ramp.sideRight} stroke={ISO_STROKE} strokeWidth="1.35" />

          {/* Orbit ring back half */}
          <path
            d="M -39,-2 A 40 12 -16 0 1 39,-12.5"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.4"
            strokeOpacity="0.4"
            strokeDasharray="4 3"
          />

          {/* Main wireframe globe */}
          <circle
            cx="0"
            cy="-8"
            r="23"
            fill={`url(#${idPrefix}-globe-body)`}
            stroke={ISO_STROKE}
            strokeWidth="1.65"
          />
          <ellipse cx="0" cy="-8" rx="9.8" ry="23" fill="none" stroke={ISO_STROKE} strokeWidth="1.1" strokeOpacity="0.42" />
          <ellipse cx="0" cy="-8" rx="18" ry="23" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.26" />
          <ellipse cx="0" cy="-8" rx="23" ry="7" fill="none" stroke={ISO_STROKE} strokeWidth="1.1" strokeOpacity="0.42" />
          <path d="M -19.5,-19 A 20 5.5 0 0 0 19.5,-19" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.28" />
          <path d="M -19.5,3 A 20 5.5 0 0 0 19.5,3" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.28" />
          <path d="M -14,-20.5 A 17 17 0 0 1 -4,-26.5" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeOpacity="0.86" />

          {/* Orbit ring front half */}
          <path
            d="M 39,-12.5 A 40 12 -16 0 1 -39,-2"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="-25" cy="1" r="3.1" fill="#F95738" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="23" cy="-4.5" r="2.7" fill="#059669" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      );

    /* 15. Passive Dashed Isometric Floor Boundary (`iso-zone`) */
    case 'iso-zone': {
      const cornerTag = getZoneCornerTag(node);
      return (
        <g>
          <path
            d="M -45,2 Q -52,6 -45,10 L -7,28 Q 0,31 7,28 L 45,10 Q 52,6 45,2 L 7,-16 Q 0,-19 -7,-16 Z"
            fill="#FFFFFF"
            fillOpacity="0.72"
            stroke="none"
          />
          <path
            d="M -45,2 Q -52,6 -45,10 L -7,28 Q 0,31 7,28 L 45,10 Q 52,6 45,2 L 7,-16 Q 0,-19 -7,-16 Z"
            fill={ramp.top}
            fillOpacity="0.65"
            stroke={ISO_STROKE}
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeDasharray="5 3.5"
            strokeLinejoin="round"
          />
          <path
            d="M -33,3 Q -38,6 -33,9 L -5,22 Q 0,24.5 5,22 L 33,9 Q 38,6 33,3 L 5,-10 Q 0,-12.5 -5,-10 Z"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <g transform="translate(0, 6)">
            <rect
              x={-(cornerTag.length * 3.4 + 10)}
              y="-8.5"
              width={cornerTag.length * 6.8 + 20}
              height="17"
              rx="8.5"
              ry="8.5"
              fill="#FFFFFF"
              stroke={ISO_STROKE}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.08em"
              fill={ramp.accent}
            >
              {cornerTag}
            </text>
          </g>
          {renderStatusDot(31, 4, node.status, isPaused)}
        </g>
      );
    }
  }
}
