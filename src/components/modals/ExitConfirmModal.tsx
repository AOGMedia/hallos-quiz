import Sheet from "@/features/shared/Sheet";

interface ExitConfirmModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

const ExitConfirmModal = ({ onClose, onConfirm }: ExitConfirmModalProps) => (
  <Sheet title="Leave the quiz?" lead="You'll go back to your Hallos dashboard. You can come back any time." onClose={onClose}>
    <div className="lb-acts">
      <button type="button" className="lb-btn" onClick={onConfirm}>Leave</button>
      <button type="button" className="lb-btn main" onClick={onClose}>Stay</button>
    </div>
  </Sheet>
);

export default ExitConfirmModal;
