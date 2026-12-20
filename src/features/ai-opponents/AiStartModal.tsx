import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import CategoryPicker from "@/features/lobby/CategoryPicker";
import { useCategories } from "@/hooks/useChallenge";
import type { QuizCategory } from "@/lib/api/lobby";
import { soundEngine } from "@/lib/soundEngine";
import AiErrorState from "./AiErrorState";
import { useStartAiMatch } from "./hooks";
import { enterAiMatch } from "./session";
import type { AiError, AiOpponent } from "./api";

/**
 * Starting a game against an AI player:
 *   pick a category → "Zara accepted your challenge!" (about a second) → /game
 * A rematch passes `initialCategoryId` and skips straight to starting.
 *
 * It uses the same sheet as challenging a person.
 */
interface AiStartModalProps {
  opponent: AiOpponent;
  me?: { name: string; avatar: string };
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

const AiStartModal = ({ opponent, me, initialCategoryId, onClose }: AiStartModalProps) => {
  const navigate = useNavigate();
  const { data: categoriesData, isLoading: loadingCategories } = useCategories();
  const { mutateAsync: start } = useStartAiMatch();

  const [stage, setStage] = useState<Stage>(initialCategoryId ? "starting" : "pick");
  const [selected, setSelected] = useState<string | null>(initialCategoryId ?? null);
  const [error, setError] = useState<AiError | null>(null);
  const timers = useRef<number[]>([]);

  const categories = useMemo(() => {
    const all: QuizCategory[] = categoriesData?.categories ?? [];
    const isStrong = (c: QuizCategory) => opponent.strong.some((s) => sameName(s, c.name));
    // Their strong categories first, so the choice is an honest one.
    return [...all].sort((a, b) => Number(isStrong(b)) - Number(isStrong(a)) || a.name.localeCompare(b.name));
  }, [categoriesData, opponent.strong]);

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

  const closable = stage === "pick" || stage === "error";
  const isStrong = (c: QuizCategory) => opponent.strong.some((s) => sameName(s, c.name));

  return (
    <ChallengeSheet
      label={`Challenge ${opponent.nickname}`}
      me={me}
      opponent={{ name: opponent.nickname, avatar: opponent.avatarUrl }}
      onClose={closable ? onClose : undefined}
      closeOutside
    >
      {stage === "accepted" ? (
        <div className="mid lb-hit" role="status">
          <h2>{opponent.nickname} accepted!</h2>
          <p className="sub">Get ready</p>
        </div>
      ) : stage === "starting" ? (
        <div className="mid" role="status">
          <h2>Challenging {opponent.nickname}</h2>
          <Loader2 className="w-6 h-6 animate-spin mx-auto mt-4" />
        </div>
      ) : stage === "error" && error ? (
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
      ) : (
        <>
          <CategoryPicker
            categories={categories}
            loading={loadingCategories}
            selected={selected}
            onPick={(c) => setSelected(selected === c.id ? null : c.id)}
            note={(c) => (isStrong(c) ? `${opponent.nickname} is strong here` : undefined)}
          />
          <p className="sub mb-5">Free match. It won't count toward your record.</p>
          <button className="lb-btn main lb-full" onClick={() => selected && begin(selected)} disabled={!selected}>
            {selected ? `Challenge ${opponent.nickname}` : "Pick a category"}
          </button>
        </>
      )}
    </ChallengeSheet>
  );
};

export default AiStartModal;
