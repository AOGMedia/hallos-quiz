import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";
import HallosLogo from "@/components/icons/AahbibiLogo";
import "@/features/lobby/lobby.css";
import "./onboarding.css";

const STEPS = 4;

interface FrameProps {
  /** Which of the four steps this is. The first shows no progress bar. */
  step: number;
  onBack: () => void;
  onSkip?: () => void;
  children: ReactNode;
}

/** The page around each first-time step: back (or leave), progress and skip. */
const Frame = ({ step, onBack, onSkip, children }: FrameProps) => {
  const main = useRef<HTMLElement>(null);

  // A new step starts at the top, and is where the keyboard carries on from.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (step) main.current?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div className="lb ob">
      <header className={`ob-top${step ? "" : " first"}`}>
        <button type="button" className="ob-back" onClick={onBack} aria-label={step ? "Back" : "Leave the quiz"}>
          {step ? <ArrowLeft className="w-5 h-5" /> : <X className="w-5 h-5" />}
        </button>
        {step > 0 && (
          <ol className="ob-steps" role="img" aria-label={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => <li key={i} className={i <= step ? "on" : ""} />)}
          </ol>
        )}
        <HallosLogo className="ob-logo" />
        {onSkip && <button type="button" className="ob-link ob-skip" onClick={onSkip}>Skip</button>}
      </header>
      <main ref={main} tabIndex={-1}>{children}</main>
    </div>
  );
};

export default Frame;
