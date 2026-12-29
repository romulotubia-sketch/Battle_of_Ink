import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, z: number) => void;
  disabled?: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, disabled = false }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const maxRadius = 38;

  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromEvent = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(ang) * clamped : 0;

    setKnob({ x: kx, y: ky });
    // Screen Y-up corresponds to moving deeper (+Z) toward the opponent!
    onMove(kx / maxRadius, -ky / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    centerRef.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromEvent(e.clientX, e.clientY);
  };

  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      aria-label="Movement Joystick"
      className="relative flex items-center justify-center rounded-full border-2 border-black bg-white/85 touch-none select-none cursor-grab active:cursor-grabbing"
      style={{
        width: 108,
        height: 108,
        boxShadow: '2px 2px 0px #000000',
      }}
    >
      {/* Subtle monochrome direction ticks */}
      <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-0.5 h-2 bg-black/50 pointer-events-none" />
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-0.5 h-2 bg-black/50 pointer-events-none" />
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-black/50 pointer-events-none" />
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-black/50 pointer-events-none" />

      {/* Inner guide ring */}
      <div className="absolute inset-4 rounded-full border border-dashed border-black/30 pointer-events-none" />

      {/* Thumb knob */}
      <div
        className={`w-11 h-11 rounded-full border-2 border-black pointer-events-none flex items-center justify-center transition-transform duration-75 ${
          active ? 'bg-black text-white' : 'bg-white text-black'
        }`}
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      >
        <div className={`w-2.5 h-2.5 rounded-full ${active ? 'bg-white' : 'bg-black'}`} />
      </div>
    </div>
  );
};
