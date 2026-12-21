import Sheet from "@/features/shared/Sheet";

interface ForfeitModalProps {
  opponentName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Walking out of a game in progress. */
const ForfeitModal = ({ opponentName, onConfirm, onCancel }: ForfeitModalProps) => (
  <Sheet title="Forfeit the match?" lead={`${opponentName} gets the win.`} onClose={onCancel}>
    <div className="lb-acts">
      <button type="button" className="lb-btn" onClick={onConfirm}>Forfeit</button>
      <button type="button" className="lb-btn main" onClick={onCancel}>Keep playing</button>
    </div>
  </Sheet>
);

export default ForfeitModal;
