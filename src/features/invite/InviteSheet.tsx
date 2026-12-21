import { useState } from "react";
import { Copy, Loader2, MessageSquare } from "lucide-react";
import CategoryPicker from "@/features/lobby/CategoryPicker";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import { useCategories } from "@/hooks/useChallenge";
import { useChutaBalance } from "@/hooks/useChutaWallet";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { Someone, WhatsApp } from "./art";
import SentInvites from "./SentInvites";
import { useInviteLink } from "./useInviteLink";
import "./invite.css";

const AMOUNTS = [0, 50, 100, 200];

interface InviteSheetProps {
  me: { name: string; avatar: string };
  onClose: () => void;
}

/** Inviting a friend: a plain invite or a game that's already set up, sent however they like. */
const InviteSheet = ({ me, onClose }: InviteSheetProps) => {
  const [tab, setTab] = useState<"send" | "sent">("send");
  const [isGame, setIsGame] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [preset, setPreset] = useState(0);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  /** Shown to copy by hand when the browser won't do it. */
  const [byHand, setByHand] = useState<string | null>(null);

  const { data: categories, isLoading } = useCategories();
  const { data: wallet } = useChutaBalance();
  const have = wallet ? toAmount(wallet.balance) : null;
  const amount = typed ? Number(typed) : preset;
  const tooMuch = isGame && have !== null && amount > have;
  const link = useInviteLink(isGame ? { categoryId: categoryId ?? undefined, wagerAmount: amount } : { wagerAmount: 0 });
  const blocked = link.making || (isGame && (!categoryId || tooMuch));

  /** Any change makes the last message about the link untrue. */
  const change = (apply: () => void) => {
    setSaid(null);
    setByHand(null);
    link.reset();
    apply();
  };

  const whatsApp = async () => {
    setSaid(null);
    const ready = link.ready();
    // Browsers only allow a new tab straight from the tap, so it opens before the link is made.
    const opened = window.open(ready?.whatsappUrl ?? "about:blank", "_blank");
    if (opened) opened.opener = null;
    if (ready) return;
    try {
      const { whatsappUrl } = await link.get();
      if (opened) opened.location.href = whatsappUrl;
      else setSaid("Your link is ready. Tap WhatsApp once more.");
    } catch {
      opened?.close();
    }
  };

  const text = async () => {
    setSaid(null);
    try {
      window.location.href = (await link.get()).smsUri;
    } catch {
      /* the message above the buttons says why */
    }
  };

  const copy = async () => {
    setSaid(null);
    const url = link.get().then((invite) => invite.inviteUrl);
    try {
      // Safari only copies straight from the tap, so it's handed the link before it exists.
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": url.then((u) => new Blob([u], { type: "text/plain" })) })]);
      } else {
        await navigator.clipboard.writeText(await url);
      }
      setSaid("Link copied");
    } catch {
      const made = await url.catch(() => null);
      if (!made) return;
      try {
        await navigator.clipboard.writeText(made);
        setSaid("Link copied");
      } catch {
        setByHand(made);
      }
    }
  };

  const badge = tab !== "send" || !isGame || tooMuch ? undefined : amount ? `${formatMP(amount * 2)} MP to the winner` : "Free game";

  return (
    <ChallengeSheet label="Invite a friend" me={me} opponent={{ name: "Your friend" }} opponentPicture={<Someone colour="#ffb27d" />} badge={badge} onClose={onClose} closeOutside>
      <h2>Invite a friend</h2>
      <p className="sub">Play someone you know.</p>
      <div className="lb-tabs iv-tabs">
        <div role="tablist" aria-label="Invites">
          <button role="tab" aria-selected={tab === "send"} onClick={() => setTab("send")}>Send an invite</button>
          <button role="tab" aria-selected={tab === "sent"} onClick={() => setTab("sent")}>My invites</button>
        </div>
      </div>

      {tab === "sent" ? (
        <SentInvites onInvite={() => setTab("send")} onCancelled={link.forget} />
      ) : (
        <>
          <div className="iv-kinds" role="group" aria-label="What to send">
            <button aria-pressed={!isGame} onClick={() => change(() => setIsGame(false))}><b>Just an invite</b><span>They join, then you challenge them</span></button>
            <button aria-pressed={isGame} onClick={() => change(() => setIsGame(true))}><b>Set up a game</b><span>Starts when they accept, if you're online</span></button>
          </div>
          {isGame && (
            <>
              <CategoryPicker categories={categories?.categories ?? []} loading={isLoading} selected={categoryId} onPick={(c) => change(() => setCategoryId(c.id))} />
              <div className="lb-part">
                <div className="top"><h3>Morgan Points each</h3></div>
                <div className="lb-chips">
                  {AMOUNTS.map((n) => (
                    <button key={n} className="lb-chip" aria-pressed={!typed && preset === n} onClick={() => change(() => { setPreset(n); setTyped(""); })}>
                      {n ? `${n} MP` : "Free"}
                    </button>
                  ))}
                  <label className="lb-field iv-own">
                    <input inputMode="numeric" maxLength={6} placeholder="Other" aria-label="Another amount in Morgan Points" value={typed}
                      onChange={(e) => change(() => setTyped(e.target.value.replace(/\D/g, "")))} />
                    MP
                  </label>
                </div>
              </div>
            </>
          )}
          {(tooMuch || link.error) && (
            <p className="lb-oops iv-gap" role="alert">{tooMuch ? `You have ${formatMP(have)} MP, so you can offer up to that.` : link.error}</p>
          )}
          <div className="iv-send">
            <button className="lb-btn main iv-wa" onClick={whatsApp} disabled={blocked}>
              {link.making ? <Loader2 className="animate-spin" /> : <WhatsApp />}
              {isGame && !categoryId ? "Pick a category" : "Send on WhatsApp"}
            </button>
            <button className="lb-btn" onClick={text} disabled={blocked}><MessageSquare className="w-5 h-5" />Text message</button>
            <button className="lb-btn" onClick={copy} disabled={blocked}><Copy className="w-5 h-5" />Copy link</button>
          </div>
          {byHand && (
            <label className="lb-field iv-hand"><input readOnly aria-label="Your invite link" value={byHand} onFocus={(e) => e.currentTarget.select()} /></label>
          )}
          <p className="iv-fine" role="status">
            {said ??
              (byHand
                ? "Press and hold the link to copy it."
                : isGame && amount > 0
                  ? `Your ${formatMP(amount)} MP only goes in when the game starts.`
                  : "They don't need an account yet. We tell you when they join.")}
          </p>
        </>
      )}
    </ChallengeSheet>
  );
};

export default InviteSheet;
