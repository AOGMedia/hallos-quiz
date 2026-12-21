import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import "@/features/lobby/lobby.css";
import "./shared.css";

interface SheetProps {
  /** Read out by screen readers, and shown as the heading unless `plain`. */
  title: string;
  lead?: ReactNode;
  /** The content brings its own heading. */
  plain?: boolean;
  /** Money is moving: closing now would hide what happened. */
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A window over the page: from the bottom on phones, centred on larger screens. */
const Sheet = ({ title, lead, plain, locked, onClose, children }: SheetProps) => {
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = locked ? () => {} : onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="lb lb-sheet sh" onClick={(e) => e.target === e.currentTarget && close.current()}>
      <div ref={card} className="lb-card" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="lb-body">
          <button type="button" className="lb-icon sh-x" onClick={() => close.current()} disabled={locked} aria-label="Close">
            <X className="w-5 h-5" />
          </button>
          {!plain && <h2>{title}</h2>}
          {lead && <p className="sh-lead">{lead}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

export default Sheet;
