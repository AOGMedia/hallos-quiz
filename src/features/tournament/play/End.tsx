import type { ReactNode } from "react";
import type { TournamentFormat } from "@/lib/api/tournament";
import { KindArt } from "../art";

interface EndProps {
  kind?: TournamentFormat;
  title: string;
  children?: ReactNode;
  action: string;
  onAction: () => void;
}

/** A full-screen pause: waiting, round over, free pass, or out. */
const End = ({ kind, title, children, action, onAction }: EndProps) => (
  <main className="lb tr tr-full">
    <div className="tr-end">
      {kind && <KindArt kind={kind} chalk />}
      <h1>{title}</h1>
      {children}
      <button type="button" className="lb-btn main" onClick={onAction}>{action}</button>
    </div>
  </main>
);

export default End;
