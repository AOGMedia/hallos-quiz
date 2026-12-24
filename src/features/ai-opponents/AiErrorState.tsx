import { useEffect, useState } from "react";
import { Clock, Coffee, CloudOff, Swords, Users, Layers, RotateCcw, type LucideIcon } from "lucide-react";
import AiIllustration from "./AiIllustration";
import type { AiError } from "./api";

/**
 * One friendly screen for every reason an AI game couldn't start. Plain
 * words, an illustration, and the one button that actually helps.
 */
interface AiErrorStateProps {
  error: AiError;
  opponentName?: string;
  onRetry: () => void;
  onPickCategory: () => void;
  onClose: () => void;
}

interface Screen {
  icon: LucideIcon;
  tone: "calm" | "warn";
  title: string;
  message: string;
  action: "retry" | "category" | "close";
  actionLabel: string;
  waits?: boolean;
}

function screenFor(error: AiError, name: string): Screen {
  switch (error.code) {
    case "HOURLY_LIMIT":
      return { icon: Coffee, tone: "calm", title: "Time for a short break", message: error.message, action: "close", actionLabel: "Back to lobby", waits: true };
    case "AI_BUSY":
      return { icon: Users, tone: "calm", title: "Every AI player is in a game", message: "So many people are playing right now. Try again in a minute, or challenge a real player.", action: "retry", actionLabel: "Try again", waits: true };
    case "TOO_FAST":
      return { icon: Clock, tone: "calm", title: "One moment", message: "Give it a few seconds, then start your game.", action: "retry", actionLabel: "Try again", waits: true };
    case "IN_MATCH":
      return { icon: Swords, tone: "warn", title: "You're still in a game", message: "You have a game or a challenge with another player going on. Finish it, or wait for your challenge to be answered, then try again.", action: "close", actionLabel: "Back to lobby" };
    case "THIN_CATEGORY":
    case "BAD_CATEGORY":
      return { icon: Layers, tone: "calm", title: "Pick another category", message: "This category doesn't have enough questions for a full game yet.", action: "category", actionLabel: "Choose a category" };
    case "UNKNOWN_OPPONENT":
      return { icon: Users, tone: "calm", title: `${name} isn't available`, message: "Pick another AI player from the lobby.", action: "close", actionLabel: "Back to lobby" };
    case "AI_OFF":
      return { icon: Coffee, tone: "calm", title: "AI players are taking a break", message: "Challenge a real player in the lobby, or check back soon.", action: "close", actionLabel: "Back to lobby" };
    case "MODE_LOCKED":
      return { icon: Layers, tone: "calm", title: "Not open yet", message: error.message, action: "close", actionLabel: "Back to lobby" };
    case "BAD_MODE":
      return { icon: Layers, tone: "calm", title: "Pick another way to play", message: error.message, action: "close", actionLabel: "Back to lobby" };
    case "BOSS_TRIES":
      return { icon: Clock, tone: "calm", title: "No tries left today", message: error.message, action: "close", actionLabel: "Back to lobby" };
    case "BOSS_BEATEN":
      return { icon: Swords, tone: "calm", title: "You beat this boss", message: error.message, action: "close", actionLabel: "Back to lobby" };
    case "OFFLINE":
      return { icon: CloudOff, tone: "warn", title: "You're offline", message: "Check your connection, then try again.", action: "retry", actionLabel: "Try again" };
    default:
      return { icon: RotateCcw, tone: "warn", title: "That didn't work", message: "We couldn't start this game. Please try again.", action: "retry", actionLabel: "Try again" };
  }
}

const formatWait = (seconds: number) => {
  if (seconds >= 60) {
    const m = Math.ceil(seconds / 60);
    return `${m} min`;
  }
  return `${seconds}s`;
};

const AiErrorState = ({ error, opponentName = "This AI player", onRetry, onPickCategory, onClose }: AiErrorStateProps) => {
  const screen = screenFor(error, opponentName);
  const [wait, setWait] = useState(screen.waits ? error.retryAfterSeconds ?? 0 : 0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const blocked = screen.action === "retry" && wait > 0;
  const act = screen.action === "retry" ? onRetry : screen.action === "category" ? onPickCategory : onClose;

  return (
    <div className="flex flex-col items-center text-center py-2" role="alert">
      <AiIllustration badge={screen.icon} tone={screen.tone} className="mb-5" />
      <h3 className="text-lg font-bold text-foreground mb-1.5">{screen.title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">{screen.message}</p>
      <div className="flex flex-col sm:flex-row gap-3.5 w-full">
        {screen.action !== "close" && (
          <button onClick={onClose} className="lb-btn flex-1">
            Back to lobby
          </button>
        )}
        <button onClick={act} disabled={blocked} className="lb-btn main flex-1">
          {blocked ? `${screen.actionLabel} in ${formatWait(wait)}` : screen.actionLabel}
        </button>
      </div>
    </div>
  );
};

export default AiErrorState;
