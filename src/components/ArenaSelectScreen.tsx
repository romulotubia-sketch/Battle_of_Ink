import React, { useState } from 'react';
import { ArrowLeft, Check, Lock, Shuffle } from 'lucide-react';
import { ARENA_LIST, ArenaDef, ArenaId, getArenaDef } from '../game/arenas';
import { ARENA_HALF_WIDTH, ARENA_Z_MAX, ARENA_Z_MIN } from '../game/characters';

interface ArenaSelectScreenProps {
  selectedArena: ArenaId;
  onSelectArena: (id: ArenaId) => void;
  onBack: () => void;
  onConfirm?: (id: ArenaId, randomRotation: boolean) => void;
  confirmLabel?: string;
  showRotationToggle?: boolean;
  randomRotation?: boolean;
  onRandomRotationChange?: (val: boolean) => void;
  onUiSound?: (kind: 'click' | 'select') => void;
}

/**
 * Hand-inked monochrome SVG preview scene for each of the 5 battlegrounds.
 */
export const ArenaPreviewArt: React.FC<{ arenaId: ArenaId; className?: string }> = ({
  arenaId,
  className = 'w-full h-full',
}) => {
  if (arenaId === 'courtyard') {
    return (
      <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
        <rect width="220" height="96" fill="#fff" />
        <line x1="0" y1="54" x2="220" y2="54" stroke="#000" strokeWidth="1.2" />
        <path d="M0 54 L28 34 L62 46 L102 28 L142 44 L182 31 L220 50" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1.2" />
        {/* Broken stone pillars */}
        <path d="M24 72 L24 26 L36 30 L42 22 L42 72 Z" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <line x1="30" y1="30" x2="30" y2="72" stroke="#000" strokeWidth="0.9" strokeOpacity="0.4" />
        <path d="M174 74 L174 28 L184 22 L192 31 L192 74 Z" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <line x1="184" y1="25" x2="184" y2="74" stroke="#000" strokeWidth="0.9" strokeOpacity="0.4" />
        {/* Low ruined walls & cracks */}
        <rect x="64" y="54" width="34" height="16" fill="#f5f5f5" stroke="#000" strokeWidth="1.6" />
        <rect x="128" y="58" width="28" height="14" fill="#fff" stroke="#000" strokeWidth="1.6" />
        <path d="M40 82 L68 78 L92 84 M118 82 L152 76 L188 85" fill="none" stroke="#000" strokeWidth="1" strokeOpacity="0.4" />
      </svg>
    );
  }
  if (arenaId === 'bamboo_wilds') {
    return (
      <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
        <rect width="220" height="96" fill="#fff" />
        <line x1="0" y1="58" x2="220" y2="58" stroke="#000" strokeWidth="1.2" />
        {[16, 30, 44, 174, 188, 204].map((x, i) => (
          <g key={x}>
            <line x1={x} y1="0" x2={x + (i % 2 === 0 ? 3 : -2)} y2="74" stroke="#000" strokeWidth={i % 2 === 0 ? '4' : '2.6'} />
            <line x1={x - 3} y1="20" x2={x + 4} y2="20" stroke="#fff" strokeWidth="1.2" />
            <line x1={x - 3} y1="42" x2={x + 4} y2="42" stroke="#fff" strokeWidth="1.2" />
            <path d={`M${x} 16 Q${x + 12} 10 ${x + 20} 18`} fill="none" stroke="#000" strokeWidth="1.2" />
          </g>
        ))}
        {/* Fallen bamboo log & rocks */}
        <rect x="64" y="62" width="52" height="10" rx="4" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <line x1="80" y1="62" x2="80" y2="72" stroke="#000" strokeWidth="1.2" />
        <line x1="98" y1="62" x2="98" y2="72" stroke="#000" strokeWidth="1.2" />
        <path d="M128 74 L138 56 L156 58 L164 74 Z" fill="#f5f5f5" stroke="#000" strokeWidth="1.6" />
        <path d="M48 80 L52 72 M52 80 L56 71 M158 84 L162 76" stroke="#000" strokeWidth="1" strokeOpacity="0.45" />
      </svg>
    );
  }
  if (arenaId === 'ruined_fortress') {
    return (
      <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
        <rect width="220" height="96" fill="#fff" />
        <line x1="0" y1="54" x2="220" y2="54" stroke="#000" strokeWidth="1.2" />
        {/* Battlement silhouette */}
        <path d="M0 54 L0 26 L16 26 L16 34 L30 34 L30 22 L46 22 L46 38 L70 38 L70 54" fill="#f2f2f2" stroke="#000" strokeWidth="1.8" />
        <path d="M148 54 L148 36 L172 36 L172 22 L190 22 L190 32 L204 32 L204 20 L220 20 L220 54" fill="#f2f2f2" stroke="#000" strokeWidth="1.8" />
        {/* Barricades */}
        <rect x="64" y="60" width="32" height="14" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <line x1="64" y1="60" x2="96" y2="74" stroke="#000" strokeWidth="1.2" />
        <rect x="122" y="62" width="34" height="12" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <line x1="122" y1="74" x2="156" y2="62" stroke="#000" strokeWidth="1.2" />
        <circle cx="108" cy="78" r="3" fill="#fff" stroke="#000" strokeWidth="1.2" />
        <circle cx="54" cy="79" r="2.5" fill="#fff" stroke="#000" strokeWidth="1.2" />
      </svg>
    );
  }
  if (arenaId === 'inkfall_sanctuary') {
    return (
      <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
        <rect width="220" height="96" fill="#fff" />
        <line x1="0" y1="54" x2="220" y2="54" stroke="#000" strokeWidth="1.2" />
        {/* Floating ink seal halo */}
        <circle cx="110" cy="28" r="18" fill="none" stroke="#000" strokeWidth="1.4" strokeDasharray="4 4" />
        <circle cx="110" cy="28" r="10" fill="none" stroke="#000" strokeWidth="1.1" />
        {/* Twin monoliths */}
        <path d="M36 74 L42 16 L54 12 L60 74 Z" fill="#000" />
        <line x1="48" y1="24" x2="48" y2="54" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 4" />
        <path d="M160 74 L166 12 L178 16 L184 74 Z" fill="#000" />
        <line x1="172" y1="24" x2="172" y2="54" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 4" />
        {/* Runic floor rings */}
        <ellipse cx="110" cy="74" rx="46" ry="12" fill="none" stroke="#000" strokeWidth="1.4" strokeDasharray="6 4" />
        <ellipse cx="110" cy="74" rx="22" ry="6" fill="none" stroke="#000" strokeWidth="1.2" />
      </svg>
    );
  }
  // abandoned_workshop
  return (
    <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
      <rect width="220" height="96" fill="#fff" />
      <line x1="0" y1="54" x2="220" y2="54" stroke="#000" strokeWidth="1.2" />
      {/* Giant stalled gear */}
      <circle cx="110" cy="38" r="24" fill="none" stroke="#000" strokeWidth="2.2" strokeDasharray="8 6" />
      <circle cx="110" cy="38" r="11" fill="#fff" stroke="#000" strokeWidth="1.8" />
      {/* Machinery blocks & crates */}
      <rect x="22" y="42" width="38" height="32" fill="#f2f2f2" stroke="#000" strokeWidth="1.8" />
      <circle cx="34" cy="54" r="5" fill="#fff" stroke="#000" strokeWidth="1.4" />
      <rect x="160" y="46" width="36" height="28" fill="#f2f2f2" stroke="#000" strokeWidth="1.8" />
      <line x1="160" y1="56" x2="196" y2="56" stroke="#000" strokeWidth="1.2" />
      <rect x="74" y="60" width="20" height="18" fill="#fff" stroke="#000" strokeWidth="1.6" />
      <line x1="74" y1="60" x2="94" y2="78" stroke="#000" strokeWidth="1.1" />
      <line x1="94" y1="60" x2="74" y2="78" stroke="#000" strokeWidth="1.1" />
      <rect x="132" y="64" width="18" height="14" fill="#fff" stroke="#000" strokeWidth="1.6" />
      <line x1="132" y1="64" x2="150" y2="78" stroke="#000" strokeWidth="1.1" />
    </svg>
  );
};

/**
 * Top-down tactical layout preview displaying exact obstacle coordinates & spawns.
 */
export const ArenaLayoutMap: React.FC<{ arena: ArenaDef; className?: string }> = ({
  arena,
  className = 'w-full h-full',
}) => {
  const w = 180;
  const h = 140;
  const mapX = (x: number) => ((x + ARENA_HALF_WIDTH) / (ARENA_HALF_WIDTH * 2)) * (w - 16) + 8;
  const mapY = (z: number) => ((ARENA_Z_MAX - z) / (ARENA_Z_MAX - ARENA_Z_MIN)) * (h - 16) + 8;
  const sx = (w - 16) / (ARENA_HALF_WIDTH * 2);
  const sy = (h - 16) / (ARENA_Z_MAX - ARENA_Z_MIN);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-label={`${arena.name} layout map`}>
      <rect x="4" y="4" width={w - 8} height={h - 8} fill="#fff" stroke="#000" strokeWidth="2" />
      {/* Optional telegraphed hazard markers */}
      {arena.hazard?.spots.map((sp, i) => (
        <circle
          key={i}
          cx={mapX(sp.x)}
          cy={mapY(sp.z)}
          r={arena.hazard!.radius * sx}
          fill="none"
          stroke="#000"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.55"
        />
      ))}
      {/* Obstacles */}
      {arena.obstacles.map((obs) => {
        const fill =
          obs.category === 'tall'
            ? '#000000'
            : obs.category === 'medium'
            ? '#d4d4d4'
            : '#ffffff';
        const dash = obs.category === 'short' ? '2 2' : undefined;
        if (obs.shape === 'circle') {
          return (
            <circle
              key={obs.id}
              cx={mapX(obs.x)}
              cy={mapY(obs.z)}
              r={Math.max(2.5, obs.radius * sx)}
              fill={fill}
              stroke="#000"
              strokeWidth="1.2"
              strokeDasharray={dash}
            />
          );
        }
        const rw = Math.max(4, obs.halfW * 2 * sx);
        const rh = Math.max(3, obs.halfD * 2 * sy);
        return (
          <rect
            key={obs.id}
            x={mapX(obs.x) - rw * 0.5}
            y={mapY(obs.z) - rh * 0.5}
            width={rw}
            height={rh}
            fill={fill}
            stroke="#000"
            strokeWidth="1.2"
            strokeDasharray={dash}
          />
        );
      })}
      {/* Spawn markers */}
      <g>
        <circle cx={mapX(-1.5)} cy={mapY(10.5)} r="5" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <text x={mapX(-1.5)} y={mapY(10.5) + 2.5} fontSize="6" fontWeight="700" textAnchor="middle" fill="#000">
          P
        </text>
      </g>
      <g>
        <circle cx={mapX(1.5)} cy={mapY(37.5)} r="5" fill="#000" />
        <text x={mapX(1.5)} y={mapY(37.5) + 2.5} fontSize="6" fontWeight="700" textAnchor="middle" fill="#fff">
          AI
        </text>
      </g>
    </svg>
  );
};

export const ArenaSelectScreen: React.FC<ArenaSelectScreenProps> = ({
  selectedArena,
  onSelectArena,
  onBack,
  onConfirm,
  confirmLabel = 'Select Arena',
  showRotationToggle = false,
  randomRotation = false,
  onRandomRotationChange,
  onUiSound,
}) => {
  const [focusedId, setFocusedId] = useState<ArenaId>(selectedArena);
  const focused = getArenaDef(focusedId);

  return (
    <div className="fixed inset-0 z-50 bg-white text-black flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 py-2 border-b-2 border-black bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              onUiSound?.('click');
              onBack();
            }}
            className="ink-btn px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            style={{ boxShadow: '2px 2px 0px #000000' }}
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl leading-none tracking-wide truncate">
              Battleground Selection
            </h1>
            <p className="hidden sm:block text-[10.5px] font-mono-num text-black/60">
              {ARENA_LIST.length} arenas · short = climb · medium = jump · tall = barrier
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showRotationToggle && onRandomRotationChange && (
            <button
              type="button"
              onClick={() => {
                onUiSound?.('select');
                onRandomRotationChange(!randomRotation);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-bold border-2 border-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                randomRotation ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{randomRotation ? 'Rotation: Random' : 'Rotation: Fixed'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!focused.unlocked}
            onClick={() => {
              onUiSound?.('click');
              onSelectArena(focused.id);
              onConfirm?.(focused.id, randomRotation);
              if (!onConfirm) onBack();
            }}
            className="ink-btn-solid px-4 py-1.5 font-display text-sm tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            style={{ boxShadow: '2px 2px 0px #000000' }}
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </header>

      {/* Main Landscape Split */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* Left: 5 Arena Cards */}
        <aside className="w-[46%] sm:w-[48%] h-full min-h-0 overflow-y-auto border-r-2 border-black p-2.5 sm:p-3 flex flex-col gap-2">
          {ARENA_LIST.map((arena) => {
            const isSelected = arena.id === focusedId;
            return (
              <button
                key={arena.id}
                type="button"
                onClick={() => {
                  onUiSound?.('select');
                  setFocusedId(arena.id);
                  if (arena.unlocked) onSelectArena(arena.id);
                }}
                className={`w-full text-left border-2 border-black p-2 flex items-center gap-2.5 cursor-pointer transition-colors ${
                  isSelected ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
                }`}
                style={isSelected ? { boxShadow: '3px 3px 0px #000000' } : undefined}
              >
                <div className="w-20 sm:w-24 h-12 border border-black shrink-0 overflow-hidden bg-white">
                  <ArenaPreviewArt arenaId={arena.id} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-display text-sm sm:text-base leading-none truncate">
                      {arena.name}
                    </span>
                    <span
                      className={`text-[8.5px] font-mono-num uppercase px-1 py-0.5 shrink-0 border ${
                        isSelected
                          ? 'border-white/70 text-white'
                          : 'border-black/60 text-black'
                      }`}
                    >
                      {arena.unlocked ? 'Available' : (
                        <span className="flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" /> Locked
                        </span>
                      )}
                    </span>
                  </div>
                  <div
                    className={`text-[10px] font-bold truncate mt-0.5 ${
                      isSelected ? 'text-white/80' : 'text-black/65'
                    }`}
                  >
                    {arena.subtitle}
                  </div>
                  <div
                    className={`text-[9.5px] truncate mt-0.5 ${
                      isSelected ? 'text-white/65' : 'text-black/55'
                    }`}
                  >
                    {arena.atmosphere}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right: Detailed Preview + Tactical Layout Map */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto p-3 sm:p-4 flex flex-col gap-3">
          <div className="border-2 border-black overflow-hidden bg-white shrink-0">
            <div className="aspect-[22/9] max-h-[170px] w-full bg-white">
              <ArenaPreviewArt arenaId={focused.id} />
            </div>
            <div className="border-t-2 border-black px-3 py-2 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl leading-none">{focused.name}</h2>
              <span className="font-mono-num text-[10px] text-black/65 shrink-0">
                {focused.subtitle}
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-black/85">{focused.description}</p>

          <div className="flex flex-row gap-3 items-start flex-1 min-h-0">
            <div className="w-[46%] max-w-[210px] aspect-[180/140] shrink-0">
              <ArenaLayoutMap arena={focused} />
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5 text-[10.5px]">
              <div className="font-bold uppercase tracking-wider text-[10px] border-b border-black/25 pb-0.5">
                Layout Legend
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border border-black bg-black inline-block shrink-0" />
                <span>Tall barrier (blocks movement & shots)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border border-black bg-neutral-300 inline-block shrink-0" />
                <span>Medium cover (jump over)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border border-dashed border-black bg-white inline-block shrink-0" />
                <span>Short platform (climb & stand on)</span>
              </div>
              <div className="border-t border-black/20 pt-1.5 font-mono-num text-[10px] text-black/75">
                Obstacles: {focused.obstacles.length} · Tall:{' '}
                {focused.obstacles.filter((o) => o.category === 'tall').length} · Med:{' '}
                {focused.obstacles.filter((o) => o.category === 'medium').length} · Short:{' '}
                {focused.obstacles.filter((o) => o.category === 'short').length}
              </div>
              {focused.hazard ? (
                <div className="border border-black border-dashed p-1.5 text-[10px] leading-snug bg-white">
                  <strong>Hazard: {focused.hazard.name}</strong> — Telegraphed every{' '}
                  {focused.hazard.interval}s ({focused.hazard.telegraph}s warning) on outer flanks.
                </div>
              ) : (
                <div className="text-[10px] text-black/60 font-mono-num">
                  No environmental hazards — pure duel layout.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
