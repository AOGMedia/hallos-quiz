import { toast } from "sonner";
import Sheet from "@/features/shared/Sheet";
import { useRegisterTournament, useUnregisterTournament } from "@/hooks/useTournament";
import { FORMAT_LABELS, type Tournament } from "@/lib/api/tournament";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { soundEngine } from "@/lib/soundEngine";
import { Oops } from "./bits";
import { feeText, when } from "./facts";

interface SheetProps {
  t: Tournament;
  onClose: () => void;
}

/** What it costs and what happens next, before any Morgan Points move. */
export const JoinSheet = ({ t, balance, onClose }: SheetProps & { balance?: number }) => {
  const { mutate, isPending, error } = useRegisterTournament(t.id);
  const fee = toAmount(t.entryFee);
  const join = () =>
    mutate(undefined, {
      onSuccess: () => {
        soundEngine.play("registered");
        toast.success("You're in. Good luck");
        onClose();
      },
    });

  return (
    <Sheet title={`Join ${t.name}?`} lead="You don't have to wait here. We take you straight in when it starts." locked={isPending} onClose={onClose}>
      <dl className="lb-terms">
        <div><dt>Kind</dt><dd>{FORMAT_LABELS[t.format]}</dd></div>
        <div><dt>Starts</dt><dd>{when(t.startTime)}</dd></div>
        <div><dt>Entry</dt><dd className={fee > 0 ? "mp" : ""}>{feeText(fee)}</dd></div>
        {fee > 0 && balance !== undefined && <div><dt>You will have</dt><dd>{formatMP(balance - fee)} MP</dd></div>}
      </dl>
      {error && <Oops>{(error as Error).message}</Oops>}
      <p className="sh-hint">
        {fee > 0
          ? "You get it all back if you leave before it closes, or if too few people join."
          : "You can leave any time before it closes."}
      </p>
      <button type="button" className="lb-btn main lb-full" disabled={isPending} onClick={join}>
        {isPending ? "Joining" : fee > 0 ? `Pay ${formatMP(fee)} MP and join` : "Join"}
      </button>
    </Sheet>
  );
};

/** Giving up your place before it starts, for a full refund. */
export const LeaveSheet = ({ t, onClose }: SheetProps) => {
  const { mutate, isPending, error } = useUnregisterTournament(t.id);
  const fee = toAmount(t.entryFee);
  const leave = () =>
    mutate(undefined, {
      onSuccess: (res) => {
        const back = toAmount(res.refundAmount);
        toast.success(back > 0 ? `${formatMP(back)} MP is back in your wallet` : "You have left");
        onClose();
      },
    });

  return (
    <Sheet
      title={`Leave ${t.name}?`}
      lead={`${fee > 0 ? `Your ${formatMP(fee)} MP comes straight back.` : "Your place goes to someone else."} You can join again if there is room.`}
      locked={isPending}
      onClose={onClose}
    >
      {error && <Oops>{(error as Error).message}</Oops>}
      <div className="lb-acts">
        <button type="button" className="lb-btn" disabled={isPending} onClick={onClose}>Stay in</button>
        <button type="button" className="lb-btn main" disabled={isPending} onClick={leave}>{isPending ? "Leaving" : "Leave"}</button>
      </div>
    </Sheet>
  );
};
