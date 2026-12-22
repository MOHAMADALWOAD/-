import React from 'react';
import type { Team } from '../types/football';

interface ClubCrestProps {
  team: Team;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ team, size = 28, className = '' }) => {
  const { id, primaryColor, secondaryColor, crestShape, crestStripe, code } = team;
  const clipId = `crest-clip-${id}-${size}`;
  const isLightPrimary =
    primaryColor.toLowerCase() === '#ffffff' ||
    primaryColor.toLowerCase() === '#f8fafc' ||
    primaryColor.toLowerCase() === '#facc15' ||
    primaryColor.toLowerCase() === '#f5c518';
  const textColor = isLightPrimary ? '#0F172A' : '#FFFFFF';
  const strokeColor = isLightPrimary ? '#CBD5E1' : 'rgba(255,255,255,0.22)';

  const renderShapePath = () => {
    switch (crestShape) {
      case 'circle':
        return <circle cx="20" cy="20" r="17.5" />;
      case 'hexagon':
        return <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" />;
      case 'diamond':
        return <polygon points="20,2 37,20 20,38 3,20" />;
      case 'shield':
      default:
        return (
          <path d="M20 2.5 L35 7.5 V20 C35 29.2 28.4 35.1 20 38 C11.6 35.1 5 29.2 5 20 V7.5 Z" />
        );
    }
  };

  const renderPattern = () => {
    switch (crestStripe) {
      case 'split':
        return <rect x="20" y="0" width="20" height="40" fill={secondaryColor} />;
      case 'band':
        return <polygon points="0,30 40,8 40,17 0,39" fill={secondaryColor} opacity="0.9" />;
      case 'stripes':
        return (
          <>
            <rect x="9" y="0" width="5" height="40" fill={secondaryColor} />
            <rect x="18" y="0" width="4" height="40" fill={secondaryColor} />
            <rect x="26" y="0" width="5" height="40" fill={secondaryColor} />
          </>
        );
      case 'solid':
      default:
        return <rect x="0" y="29" width="40" height="11" fill={secondaryColor} opacity="0.9" />;
    }
  };

  const getBorderElement = () => {
    switch (crestShape) {
      case 'circle':
        return <circle cx="20" cy="20" r="17.5" fill="none" stroke={strokeColor} strokeWidth="1.5" />;
      case 'hexagon':
        return (
          <polygon
            points="20,2 36,11 36,29 20,38 4,29 4,11"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        );
      case 'diamond':
        return (
          <polygon
            points="20,2 37,20 20,38 3,20"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        );
      case 'shield':
      default:
        return (
          <path
            d="M20 2.5 L35 7.5 V20 C35 29.2 28.4 35.1 20 38 C11.6 35.1 5 29.2 5 20 V7.5 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        );
    }
  };

  const badgeTextBg =
    crestStripe === 'stripes' || crestStripe === 'split'
      ? primaryColor
      : 'transparent';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`shrink-0 select-none ${className}`}
      aria-label={`شعار ${team.name}`}
      role="img"
    >
      <defs>
        <clipPath id={clipId}>{renderShapePath()}</clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="40" height="40" fill={primaryColor} />
        {renderPattern()}
        {badgeTextBg !== 'transparent' && (
          <circle cx="20" cy="19.5" r="9.5" fill={primaryColor} opacity="0.92" />
        )}
      </g>
      {getBorderElement()}
      <text
        x="20"
        y="21"
        textAnchor="middle"
        dominantBaseline="central"
        fill={textColor}
        fontSize={code.length > 2 ? '9.5' : '11'}
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
        letterSpacing="-0.3"
      >
        {code}
      </text>
    </svg>
  );
};
