import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings } from '../game/audio';

interface AudioSettingsModalProps {
  settings: AudioSettings;
  onChange: (partial: Partial<AudioSettings>) => void;
  onButtonClick: () => void;
  onClose: () => void;
}

const VolumeRow: React.FC<{
  id: string;
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}> = ({ id, label, value, disabled = false, onChange }) => {
  const pct = Math.round(value * 100);
  return (
    <div className={`flex flex-col gap-1 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-baseline justify-between text-xs font-bold">
        <label htmlFor={id} className="uppercase tracking-wider">
          {label}
        </label>
        <span className="font-mono-num">{pct}%</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full h-2.5 appearance-none bg-white border-2 border-black accent-black cursor-pointer disabled:cursor-not-allowed"
      />
    </div>
  );
};

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  settings,
  onChange,
  onButtonClick,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-50 bg-white/88 flex items-center justify-center p-3"
    onClick={() => {
      onButtonClick();
      onClose();
    }}
  >
    <div
      className="bg-white border-4 border-black p-5 w-full max-w-[360px] flex flex-col gap-4"
      style={{ boxShadow: '6px 6px 0px #000000' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b-2 border-black pb-2">
        <h3 className="font-display text-2xl tracking-wide leading-none">AUDIO</h3>
        <button
          type="button"
          onClick={() => {
            onButtonClick();
            onClose();
          }}
          aria-label="Close audio settings"
          className="ink-btn w-8 h-8 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          onChange({ muted: !settings.muted });
          if (settings.muted) onButtonClick();
        }}
        className={`py-2 px-3 border-2 border-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors ${
          settings.muted ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'
        }`}
        style={{ boxShadow: '2px 2px 0px #000000' }}
      >
        {settings.muted ? (
          <>
            <VolumeX className="w-4 h-4 stroke-[2.5]" />
            <span>Muted — Tap to Unmute</span>
          </>
        ) : (
          <>
            <Volume2 className="w-4 h-4 stroke-[2.5]" />
            <span>Sound On — Tap to Mute</span>
          </>
        )}
      </button>

      <div className="flex flex-col gap-3">
        <VolumeRow
          id="audio-master"
          label="Master Volume"
          value={settings.masterVolume}
          disabled={settings.muted}
          onChange={(v) => onChange({ masterVolume: v })}
        />
        <VolumeRow
          id="audio-sfx"
          label="Sound Effects"
          value={settings.sfxVolume}
          disabled={settings.muted}
          onChange={(v) => onChange({ sfxVolume: v })}
        />
        <VolumeRow
          id="audio-music"
          label="Music Volume"
          value={settings.musicVolume}
          disabled={settings.muted}
          onChange={(v) => onChange({ musicVolume: v })}
        />
      </div>

      <p className="text-[10px] text-black/60 leading-snug border-t border-black/15 pt-2">
        Preferences save locally on this device. Synthesized ink effects run offline with zero external downloads.
      </p>
    </div>
  </div>
);
