import type { CSSProperties } from 'react';

interface LiquidSliderProps {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function LiquidSlider({
  id,
  label,
  value,
  min = 0,
  max = 100,
  unit = '%',
  onChange,
}: LiquidSliderProps) {
  const pct = Math.round(((value - min) / (max - min)) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
        <label htmlFor={id}>{label}</label>
        <span className="font-mono-tabular text-sky-300">
          {value}
          {unit}
        </span>
      </div>
      <div
        className="cg-liquid-slider"
        style={{ '--slider-complete': pct } as CSSProperties}
      >
        <div className="cg-liquid-slider__track">
          <div className="cg-liquid-slider__fill" />
        </div>
        <div className="cg-liquid-slider__thumb" aria-hidden="true" />
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}

interface LiquidSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}

export function LiquidSwitch({ id, label, checked, onToggle }: LiquidSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm font-semibold text-slate-100 cursor-pointer">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-pressed={checked}
        onClick={() => onToggle(!checked)}
        className="cg-liquid-switch focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        <span className="cg-liquid-switch__knob" aria-hidden="true" />
      </button>
    </div>
  );
}
