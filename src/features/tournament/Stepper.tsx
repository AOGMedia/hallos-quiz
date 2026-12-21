import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

interface StepperProps {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max?: number;
  by?: number;
}

/** A number you can type or step. Typing is only checked when you leave it, so clearing it to retype works. */
const Stepper = ({ label, value, onChange, min, max = Infinity, by = 1 }: StepperProps) => {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const fit = (n: number) => Math.min(max, Math.max(min, n));
  const commit = () => {
    const next = draft === "" ? value : fit(Number(draft));
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div>
      <span className="tr-label">{label}</span>
      <div className="tr-stepper">
        <button type="button" aria-label={`${label}: less`} disabled={value <= min} onClick={() => onChange(fit(value - by))}><Minus className="w-5 h-5" /></button>
        <input
          inputMode="numeric"
          autoComplete="off"
          aria-label={label}
          maxLength={7}
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <button type="button" aria-label={`${label}: more`} disabled={value >= max} onClick={() => onChange(fit(value + by))}><Plus className="w-5 h-5" /></button>
      </div>
    </div>
  );
};

export default Stepper;
