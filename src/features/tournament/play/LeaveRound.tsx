import Sheet from "@/features/shared/Sheet";

/** Walking out in the middle: no way back in, and no refund. */
const LeaveRound = ({ busy, onLeave, onClose }: { busy: boolean; onLeave: () => void; onClose: () => void }) => (
  <Sheet title="Leave the tournament?" lead="You will be out for good, and your entry stays in the pool." locked={busy} onClose={onClose}>
    <div className="lb-acts">
      <button type="button" className="lb-btn" disabled={busy} onClick={onLeave}>{busy ? "Leaving" : "Leave"}</button>
      <button type="button" className="lb-btn main" disabled={busy} onClick={onClose}>Keep playing</button>
    </div>
  </Sheet>
);

export default LeaveRound;
