import type { ReactNode } from "react";
import Sheet from "@/features/shared/Sheet";
import { CoinsDone } from "./art";

/** It worked: what arrived, and what you have now. */
const DoneSheet = ({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) => (
  <Sheet title={title} plain onClose={onClose}>
    <div className="wal-done">
      <CoinsDone />
      <h2 className="lb-num">{title}</h2>
      <p role="status">{children}</p>
      <button className="lb-btn main lb-full" onClick={onClose}>Done</button>
    </div>
  </Sheet>
);

export default DoneSheet;
