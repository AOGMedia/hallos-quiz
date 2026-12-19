import { useState } from "react";
import { Bot, BookOpen, Swords } from "lucide-react";
import type { AiLevel, AiOpponent } from "./api";

/** How strong an AI player is, as 1 to 3 filled bars, in brand colours. */
const LEVEL_STYLE: Record<AiLevel, { bars: number; text: string; fill: string }> = {
  rookie: { bars: 1, text: "text-accent", fill: "bg-accent" },
  pro: { bars: 2, text: "text-primary", fill: "bg-primary" },
  genius: { bars: 3, text: "text-warning", fill: "bg-warning" },
};

export const LevelBadge = ({ level, label }: { level: AiLevel; label: string }) => {
  const s = LEVEL_STYLE[level] ?? LEVEL_STYLE.pro;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${s.text}`}>
      <span className="flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`w-[3px] rounded-sm ${i <= s.bars ? s.fill : "bg-muted"}`} style={{ height: 4 + i * 3 }} />
        ))}
      </span>
      {label}
    </span>
  );
};

export const AiAvatar = ({ opponent, size = 48 }: { opponent: Pick<AiOpponent, "nickname" | "avatarUrl">; size?: number }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="relative rounded-full border-2 border-border bg-secondary flex-shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {!failed && opponent.avatarUrl ? (
        <img
          src={opponent.avatarUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full rounded-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Bot className="w-1/2 h-1/2 text-muted-foreground" />
      )}
      <span className="absolute -bottom-1 -right-1 bg-accent text-accent-foreground text-[9px] font-bold leading-none px-1.5 py-[3px] rounded-md border-2 border-card">
        AI
      </span>
    </div>
  );
};

/** Same size and frame as a person's avatar on the lobby card. */
const CardAvatar = ({ opponent }: { opponent: Pick<AiOpponent, "nickname" | "avatarUrl"> }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="w-12 h-12 rounded-full border-2 border-border bg-secondary flex-shrink-0 overflow-hidden flex items-center justify-center">
      {!failed && opponent.avatarUrl ? (
        <img src={opponent.avatarUrl} alt={opponent.nickname} loading="lazy" decoding="async" className="w-full h-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <Bot className="w-6 h-6 text-muted-foreground" />
      )}
    </div>
  );
};

/** Level as 1 to 3 small bars, sized like the icons on a person's card. */
const LevelBars = ({ level }: { level: AiLevel }) => {
  const s = LEVEL_STYLE[level] ?? LEVEL_STYLE.pro;
  return (
    <span className="flex items-end gap-[2px] h-4" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`w-[3px] rounded-sm ${i <= s.bars ? s.fill : "bg-muted"}`} style={{ height: 4 + i * 3 }} />
      ))}
    </span>
  );
};

interface AiOpponentCardProps {
  opponent: AiOpponent;
  onPlay: () => void;
}

const AiOpponentCard = ({ opponent, onPlay }: AiOpponentCardProps) => (
  <article className="card-player flex flex-col h-full snap-start" aria-label={`${opponent.nickname}, AI player, ${opponent.levelLabel}`}>
    <div className="flex items-center gap-3 mb-4">
      <CardAvatar opponent={opponent} />
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-semibold text-foreground truncate">{opponent.nickname}</span>
        <span className="bg-accent text-accent-foreground text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0">AI</span>
      </div>
    </div>

    {/* Same two rows, in the same places, as a person's card (points, wins) */}
    <div className="space-y-2 mb-4 flex-1">
      <div className="flex items-center gap-2 text-sm">
        <span className="w-4 flex justify-center flex-shrink-0">
          <LevelBars level={opponent.level} />
        </span>
        <span className="text-muted-foreground">{opponent.levelLabel} level</span>
      </div>
      <div className="flex items-center gap-2 text-sm min-w-0">
        <BookOpen className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        <span className="text-muted-foreground truncate">
          {opponent.strong.length ? `Good at ${opponent.strong.slice(0, 2).join(", ")}` : "All-rounder"}
        </span>
      </div>
    </div>

    <div className="flex items-center gap-2 mt-auto">
      <button onClick={onPlay} className="btn-accent flex-1 flex items-center justify-center gap-2" aria-label={`Challenge ${opponent.nickname}`}>
        <Swords className="w-4 h-4" />
        Challenge
      </button>
    </div>
  </article>
);

export default AiOpponentCard;
