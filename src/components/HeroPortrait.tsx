import React from 'react';
import { CharacterId } from '../game/types';

interface HeroPortraitProps {
  id: CharacterId;
  inverted?: boolean;
  className?: string;
}

/**
 * Pure monochrome sketchbook SVG portrait for all 20 Inkbound heroes.
 * Designed to stay crisp and distinct from 22px (mobile grid) to 64px (detail card).
 */
export const HeroPortrait: React.FC<HeroPortraitProps> = ({
  id,
  inverted = false,
  className = 'w-7 h-7',
}) => {
  const fg = inverted ? '#ffffff' : '#000000';
  const bg = inverted ? '#000000' : '#ffffff';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke={fg}
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Shared minimal bust shoulders for grounded portrait framing */}
      <path d="M14 57 C16 45 24 41 32 41 C40 41 48 45 50 57" fill={bg} stroke={fg} />

      {/* Unique hero headgear / weapon / silhouette per class */}
      {id === 'guardian' && (
        <>
          <circle cx="32" cy="30" r="10" fill={bg} />
          <path d="M22 25 L16 14 L26 21 M42 25 L48 14 L38 21 M32 20 L32 10" />
          <path d="M39 36 L52 36 L50 50 L45.5 55 L41 50 Z" fill={bg} />
        </>
      )}
      {id === 'assassin' && (
        <>
          <path d="M18 39 L32 10 L46 39 L32 33 Z" fill={fg} stroke="none" />
          <circle cx="32" cy="31" r="8.5" fill={bg} />
          <path d="M14 48 L27 36 M48 44 L55 24" />
        </>
      )}
      {id === 'elementalist' && (
        <>
          <circle cx="32" cy="33" r="8.5" fill={bg} />
          <path d="M12 26 L52 26" strokeWidth="4" />
          <polygon points="20,26 36,6 44,26" fill={fg} stroke="none" />
          <circle cx="51" cy="41" r="3" fill={fg} stroke="none" />
          <circle cx="13" cy="38" r="2.5" fill={fg} stroke="none" />
        </>
      )}
      {id === 'arcanist' && (
        <>
          <circle cx="30" cy="30" r="9" fill={bg} />
          <line x1="49" y1="56" x2="49" y2="14" />
          <polygon points="49,7 55,15 49,22 43,15" fill={fg} stroke="none" />
          <path d="M20 22 A13 13 0 0 1 40 22" strokeDasharray="4 4" strokeWidth="2.8" />
        </>
      )}
      {id === 'sharpshooter' && (
        <>
          <circle cx="32" cy="31" r="9" fill={bg} />
          <circle cx="32" cy="31" r="14.5" strokeDasharray="6 5" strokeWidth="2.6" />
          <line x1="12" y1="31" x2="21" y2="31" strokeWidth="2.8" />
          <line x1="43" y1="31" x2="52" y2="31" strokeWidth="2.8" />
          <line x1="32" y1="10" x2="32" y2="19" strokeWidth="2.8" />
          <path d="M46 14 L54 8" strokeWidth="3.2" />
        </>
      )}
      {id === 'illusionist' && (
        <>
          <circle cx="32" cy="30" r="10.5" fill={bg} />
          <path d="M32 19.5 A10.5 10.5 0 0 1 32 40.5 Z" fill={fg} stroke="none" />
          <path d="M12 20 Q20 12 26 20" strokeDasharray="3 4" strokeWidth="2.6" />
          <path d="M38 20 Q44 12 52 20" strokeWidth="2.6" />
        </>
      )}
      {id === 'chronomancer' && (
        <>
          <circle cx="32" cy="30" r="10" fill={bg} />
          <circle cx="32" cy="14" r="7" fill={bg} strokeWidth="2.8" />
          <path d="M32 10 L32 14 L35.5 16" strokeWidth="2.5" />
          <path d="M14 48 L22 48 L14 36 L22 36 Z" fill={bg} strokeWidth="2.4" />
        </>
      )}
      {id === 'summoner' && (
        <>
          <circle cx="32" cy="32" r="9.5" fill={bg} />
          <path d="M22 24 C17 16 17 10 25 14 M42 24 C47 16 47 10 39 14" />
          <circle cx="14" cy="24" r="3.2" fill={fg} stroke="none" />
          <circle cx="50" cy="24" r="3.2" fill={fg} stroke="none" />
        </>
      )}
      {id === 'windcaller' && (
        <>
          <circle cx="32" cy="31" r="9" fill={bg} />
          <path d="M14 23 Q26 10 42 18 T54 12" strokeWidth="3.2" />
          <path d="M10 38 Q18 32 24 38" strokeWidth="2.8" />
          <path d="M40 44 Q49 38 55 44" strokeWidth="2.8" />
        </>
      )}
      {id === 'vanguard' && (
        <>
          <path d="M21 22 L43 22 L41 38 L32 42 L23 38 Z" fill={bg} />
          <line x1="25" y1="29" x2="39" y2="29" strokeWidth="3.8" />
          <path d="M32 22 L32 9 L26 15 M32 9 L38 15" strokeWidth="3.4" />
        </>
      )}
      {id === 'resonator' && (
        <>
          <circle cx="32" cy="31" r="9" fill={bg} />
          <path d="M16 20 A18 18 0 0 0 16 42" strokeWidth="2.8" />
          <path d="M48 20 A18 18 0 0 1 48 42" strokeWidth="2.8" />
          <path d="M27 19 L27 9 M37 19 L37 9" strokeWidth="3.2" />
        </>
      )}
      {id === 'tactician' && (
        <>
          <circle cx="32" cy="33" r="8.5" fill={bg} />
          {/* Iconic salakot-inspired geometric command hat */}
          <path d="M10 27 L32 10 L54 27 Z" fill={bg} />
          <line x1="32" y1="10" x2="32" y2="27" strokeWidth="2.2" />
          <path d="M51 35 L51 54 M51 36 L58 40 L51 44" fill={fg} strokeWidth="2.4" />
        </>
      )}
      {id === 'dreamweaver' && (
        <>
          <circle cx="32" cy="32" r="9" fill={bg} />
          <path d="M23 13 A11 11 0 1 0 41 13 A8 8 0 1 1 23 13 Z" fill={fg} stroke="none" />
          <circle cx="48" cy="18" r="2.6" fill={fg} stroke="none" />
          <path d="M14 25 L19 25 M16.5 22.5 L16.5 27.5" strokeWidth="2.2" />
        </>
      )}
      {id === 'radiant' && (
        <>
          <circle cx="32" cy="31" r="9.5" fill={bg} />
          <path d="M32 9 L32 16 M17 15 L22 20 M47 15 L42 20 M11 31 L18 31 M46 31 L53 31 M20 42 L15 47 M44 42 L49 47" strokeWidth="3.1" />
        </>
      )}
      {id === 'astralist' && (
        <>
          <circle cx="32" cy="31" r="9" fill={bg} />
          <ellipse cx="32" cy="15" rx="16" ry="4.5" transform="rotate(-14 32 15)" strokeWidth="2.6" />
          <polygon points="32,5 34.5,11 40,13 34.5,15 32,20 29.5,15 24,13 29.5,11" fill={fg} stroke="none" />
        </>
      )}
      {id === 'trickster' && (
        <>
          <circle cx="32" cy="33" r="9" fill={bg} />
          <path d="M24 27 L12 13 L29 22 Z" fill={fg} stroke="none" />
          <path d="M40 27 L52 13 L35 22 Z" fill={bg} />
          <circle cx="12" cy="13" r="2.5" fill={fg} stroke="none" />
          <circle cx="52" cy="13" r="2.5" fill={bg} strokeWidth="2.4" />
        </>
      )}
      {id === 'spiritcaller' && (
        <>
          <circle cx="32" cy="32" r="9" fill={bg} />
          <path d="M23 26 L16 14 L12 18 M20 21 L22 11 M41 26 L48 14 L52 18 M44 21 L42 11" strokeWidth="2.8" />
          <path d="M32 18 C28 13 32 7 32 7 C32 7 36 13 32 18 Z" fill={fg} stroke="none" />
        </>
      )}
      {id === 'tideweaver' && (
        <>
          <circle cx="32" cy="32" r="9" fill={bg} />
          <path d="M12 22 C18 11 26 26 32 15 C38 8 46 24 52 16" strokeWidth="3.4" />
          <path d="M14 48 C22 43 42 53 50 48" strokeWidth="2.8" />
        </>
      )}
      {id === 'artificer' && (
        <>
          <circle cx="32" cy="31" r="9.5" fill={bg} />
          <circle cx="36" cy="31" r="4" fill={bg} strokeWidth="2.5" />
          <path d="M32 11 L32 17 M22 14 L25 19 M42 14 L39 19 M18 22 L23 25 M46 22 L41 25" strokeWidth="3.2" />
          <path d="M21 19 L43 19" strokeWidth="2.5" />
        </>
      )}
      {id === 'alchemist' && (
        <>
          <circle cx="32" cy="30" r="9" fill={bg} />
          <path d="M46 33 L51 33 L51 39 L56 49 C57 52 55 55 52 55 L45 55 C42 55 40 52 41 49 L46 39 Z" fill={bg} strokeWidth="2.6" />
          <circle cx="48" cy="24" r="2.2" fill={fg} stroke="none" />
          <circle cx="53" cy="18" r="1.8" fill={fg} stroke="none" />
          <path d="M22 25 L42 25" strokeWidth="2.6" />
        </>
      )}
    </svg>
  );
};
