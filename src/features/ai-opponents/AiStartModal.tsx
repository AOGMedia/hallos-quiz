import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Search, Loader2, Swords, Bot } from "lucide-react";
import { useCategories } from "@/hooks/useChallenge";
import type { QuizCategory } from "@/lib/api/lobby";
import { soundEngine } from "@/lib/soundEngine";
import AiErrorState from "./AiErrorState";
import { AiAvatar, LevelBadge } from "./AiOpponentCard";
import { useStartAiMatch } from "./hooks";
import { enterAiMatch } from "./session";
import type { AiError, AiOpponent } from "./api";

/**
 * Starting a game against an AI player:
 *   pick a category → "Zara accepted your challenge!" (about a second) → /game
 * A rematch passes `initialCategoryId` and skips straight to starting.
 *
 * Phones get a bottom sheet, larger screens a centred dialog. No blur
 * behind it (cheaper to draw on low-end phones).
 */
interface AiStartModalProps {
  opponent: AiOpponent;
  initialCategoryId?: string;
  onClose: () => void;
}

type Stage = "pick" | "starting" | "accepted" | "error";

const ACCEPTED_MS = 1100;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const buzz = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
};

const AiStartModal = ({ opponent, initialCategoryId, onClose }: AiStartModalProps) => {
  const navigate = useNavigate();
  const { data: categoriesData, isLoading: loadingCategories } = useCategories();
  const { mutateAsync: start } = useStartAiMatch();

  const [stage, setStage] = useState<Stage>(initialCategoryId ? "starting" : "pick");
  const [selected, setSelected] = useState<string | null>(initialCategoryId ?? null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<AiError | null>(null);
  const timers = useRef<number[]>([]);
  const dialogRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const all: QuizCategory[] = categoriesData?.categories ?? [];
    const isStrong = (c: QuizCategory) => opponent.strong.some((s) => sameName(s, c.name));
    // Their strong categories first, so the choice is an honest one.
    return [...all].sort((a, b) => Number(isStrong(b)) - Number(isStrong(a)) || a.name.localeCompare(b.name));
  }, [categoriesData, opponent.strong]);

  const visible = categories.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));

  // Whether the sheet is still open. The request's own promise is awaited
  // (not mutate's per-call callbacks, which React Query drops when the sheet
  // re-mounts mid-request), so the reply is never lost.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const begin = useCallback(
    (categoryId: string) => {
      setStage("starting");
      setError(null);
      start({ opponentKey: opponent.key, categoryId }).then(
        (game) => {
          if (!open.current) return;
          setStage("accepted");
          soundEngine.play("start_challenge");
          buzz(15);
          timers.current.push(
            window.setTimeout(() => {
              enterAiMatch(game);
              navigate("/game");
            }, ACCEPTED_MS)
          );
        },
        (err: AiError) => {
          if (!open.current) return;
          setError(err);
          setStage("error");
          buzz(8);
        }
      );
    },
    [start, opponent.key, navigate]
  );

  // The same bell a person-vs-person challenge rings, from opening it until it's accepted or closed.
  const ringing = stage === "pick" || stage === "starting";
  useEffect(() => {
    if (!ringing) return;
    soundEngine.startBellLoop();
    return () => soundEngine.stopBellLoop();
  }, [ringing]);

  // A rematch starts at once.
  const startedRematch = useRef(false);
  useEffect(() => {
    if (initialCategoryId && !startedRematch.current) {
      startedRematch.current = true;
      begin(initialCategoryId);
    }
  }, [initialCategoryId, begin]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Escape closes (except while the game is being handed over).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && stage !== "accepted" && stage !== "starting") onClose();
    };
    window.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, onClose]);

  const closable = stage === "pick" || stage === "error";

  return (
    <div
      className="fixed inset-0 z-50 bg-background/85 flex items-end sm:items-center justify-center sm:p-6"
      onClick={(e) => closable && e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-start-title"
        tabIndex={-1}
        className="bg-card border border-border w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto animate-scale-in outline-none pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="w-10 h-1 rounded-full bg-muted mx-auto mb-4 sm:hidden" aria-hidden="true" />

        {stage === "accepted" ? (
          <div className="flex flex-col items-center text-center py-6" aria-live="assertive">
            <div className="animate-scale-in">
              <AiAvatar opponent={opponent} size={88} />
            </div>
            <h2 id="ai-start-title" className="text-xl font-bold text-foreground mt-5">
              {opponent.nickname} accepted your challenge!
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Get ready…</p>
          </div>
        ) : stage === "starting" ? (
          <div className="flex flex-col items-center text-center py-10" aria-live="polite">
            <AiAvatar opponent={opponent} size={72} />
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-5">
              <Loader2 className="w-4 h-4 animate-spin" />
              Challenging {opponent.nickname}
            </div>
            <h2 id="ai-start-title" className="sr-only">Starting your game</h2>
          </div>
        ) : stage === "error" && error ? (
          <>
            <h2 id="ai-start-title" className="sr-only">Couldn't start the game</h2>
            <AiErrorState
              error={error}
              opponentName={opponent.nickname}
              onRetry={() => (selected ? begin(selected) : setStage("pick"))}
              onPickCategory={() => {
                setSelected(null);
                setStage("pick");
              }}
              onClose={onClose}
            />
          </>
        ) : (
          <>
            <div className="flex items-start gap-3 mb-5">
              <AiAvatar opponent={opponent} size={56} />
              <div className="flex-1 min-w-0">
                <h2 id="ai-start-title" className="text-lg font-bold text-foreground truncate">
                  Challenge {opponent.nickname}
                </h2>
                <LevelBadge level={opponent.level} label={opponent.levelLabel} />
                <p className="text-xs text-muted-foreground mt-1">{opponent.tagline}</p>
              </div>
              <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-muted flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-secondary border border-border px-3 py-2.5 mb-5 text-xs text-muted-foreground">
              <Bot className="w-4 h-4 text-accent flex-shrink-0" />
              Free match. No points staked or won, and it won't count toward your record.
            </div>

            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold text-foreground">Select quiz category</h3>
              {categories.length > 10 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="search"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="input-dark pl-8 py-1.5 text-sm w-36"
                    aria-label="Search categories"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 mb-6 min-h-[2.5rem]">
              {loadingCategories ? (
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading categories
                </span>
              ) : visible.length === 0 ? (
                <span className="text-sm text-muted-foreground">No categories match "{search}".</span>
              ) : (
                visible.map((c) => {
                  const strong = opponent.strong.some((s) => sameName(s, c.name));
                  const on = selected === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelected(on ? null : c.id)}
                      aria-pressed={on}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                        on ? "bg-primary text-primary-foreground border-primary" : "border-primary/40 text-primary hover:bg-primary/10"
                      }`}
                      title={strong ? `${opponent.nickname} is strong in ${c.name}` : undefined}
                    >
                      {c.name}
                      {strong && (
                        <span className={`text-[10px] font-semibold uppercase tracking-wide ml-1 ${on ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                          Strong
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            {visible.some((c) => opponent.strong.some((s) => sameName(s, c.name))) && (
              <p className="text-[11px] text-muted-foreground -mt-4 mb-5">
                "Strong" marks the categories {opponent.nickname} knows best.
              </p>
            )}

            <button
              onClick={() => selected && begin(selected)}
              disabled={!selected}
              className="btn-accent w-full flex items-center justify-center gap-2 py-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Swords className="w-4 h-4" />
              {selected ? "Challenge · Free Match" : "Pick a category"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default AiStartModal;
