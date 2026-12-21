import type { ReactNode } from "react";

/** Nobody (or nothing) here: you, across from an empty seat. */
const EmptyState = ({ title, children, action, art }: { title: string; children: ReactNode; action?: ReactNode; art?: ReactNode }) => (
  <div className="lb-none">
    {art ?? <svg className="art" viewBox="0 0 190 120" aria-hidden="true">
      <path d="M12 12h74l-12 84H12z" fill="#7c3aed" />
      <path d="M104 12h74v84H92z" fill="#1a2654" />
      <circle cx="46" cy="44" r="15" fill="#b794ff" />
      <path d="M22 96c0-20 11-30 24-30s22 10 22 30z" fill="#b794ff" />
      <path d="M134 46c0-9 15-9 15 1 0 7-8 7-8 14" fill="none" stroke="#ff8c42" strokeWidth="6" strokeLinecap="round" />
      <circle cx="141" cy="73" r="4" fill="#ff8c42" />
    </svg>}
    <h3>{title}</h3>
    <p>{children}</p>
    {action}
  </div>
);

export default EmptyState;
