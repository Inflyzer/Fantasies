import React, { useState } from 'react';
import { StubArt } from './Arts';

export interface StubConfig {
  icon: number;
  bg: number;
  tint: number;
}

const STORAGE_KEY = 'profile_stub_preview_cfg';

const BG_STYLES = [
  'radial-gradient(circle at 30% 25%, #2b1322, #180912 72%)',
  'radial-gradient(circle at 30% 25%, #24212b, #141218 72%)',
  'radial-gradient(circle at 30% 25%, #28162e, #150b19 72%)',
  'radial-gradient(circle at 30% 25%, #2f121b, #19080e 72%)',
  'radial-gradient(circle at 30% 25%, #18232c, #0e141a 72%)',
  'linear-gradient(145deg, #261420, #160a12)',
];

const TINT_COLORS = ['#f9a8d4', '#cbd5e1', '#fcd34d', '#d8b4fe'];

export function loadStubConfig(): StubConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { icon: Number(p.icon) || 0, bg: Number(p.bg) || 0, tint: Number(p.tint) || 0 };
    }
  } catch {}
  return { icon: 0, bg: 0, tint: 0 };
}

export function getStubBackground(config: StubConfig): string {
  return BG_STYLES[config.bg] || BG_STYLES[0];
}

export function StubSvg({ config }: { config: StubConfig }) {
  const color = TINT_COLORS[config.tint] || TINT_COLORS[0];
  return <StubArt icon={config.icon} color={color} />;
}

export function StubPicker({ config, onChange }: { config: StubConfig; onChange: (n: StubConfig) => void }) {
  const [open, setOpen] = useState(false);

  const update = (patch: Partial<StubConfig>) => {
    const next = { ...config, ...patch };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    onChange(next);
  };

  return (
    <>
      <button
        type="button"
        className={`btn-ghost profile-stub-btn ${open ? 'active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Подобрать заглушку"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="9" cy="10" r="1.2" fill="currentColor" />
          <circle cx="15" cy="10" r="1.2" fill="currentColor" />
          <circle cx="12" cy="15" r="1.2" fill="currentColor" />
        </svg>
      </button>

      {open && (
        <div className="stub-picker-box">
          <div className="stub-icons-grid">
            {Array.from({ length: 10 }, (_, idx) => (
              <button
                key={idx}
                type="button"
                className={`stub-icon-cell ${config.icon === idx ? 'selected' : ''}`}
                style={{ background: getStubBackground(config) }}
                onClick={() => update({ icon: idx })}
              >
                <StubSvg config={{ ...config, icon: idx }} />
              </button>
            ))}
          </div>

          <div className="stub-controls-row">
            <div className="stub-dots-group">
              {BG_STYLES.map((bg, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`stub-swatch ${config.bg === idx ? 'selected' : ''}`}
                  style={{ background: bg }}
                  onClick={() => update({ bg: idx })}
                  aria-label={`Фон ${idx + 1}`}
                />
              ))}
            </div>

            <div className="stub-dots-group">
              {TINT_COLORS.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`stub-swatch ${config.tint === idx ? 'selected' : ''}`}
                  style={{ background: c }}
                  onClick={() => update({ tint: idx })}
                  aria-label={`Цвет ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
