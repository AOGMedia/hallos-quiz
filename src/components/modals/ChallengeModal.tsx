import { useState } from "react";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import CategoryPicker from "@/features/lobby/CategoryPicker";
import { useCategories } from "@/hooks/useChallenge";
import type { QuizCategory } from "@/lib/api/lobby";
import TypePicker from "@/features/game-types/TypePicker";
import TypeBadge from "@/features/game-types/TypeBadge";
import type { TypeId } from "@/features/game-types/model";

type GameType = TypeId | null;

interface ChallengeModalProps {
  /** Morgan clubs, shown on the two pictures. */
  meClub?: import("@/features/clubs/model").ClubId | null;
  opponentClub?: import("@/features/clubs/model").ClubId | null;
  player: {
    name: string;
    avatar: string;
    /** Needed for the types of game: both players must have each one's level. */
    userId?: number;
  };
  me?: { name: string; avatar: string };
  onClose: () => void;
  onChallenge: (payload: {
    categoryId: string;
    categoryName: string;
    wagerAmount: number;
    /** A way to play; left out for a normal game. */
    mode?: GameType;
  }) => void;
}

const WAGER_PRESETS = [0, 50, 100, 200, 500];

const ChallengeModal = ({ player, me, meClub, opponentClub, onClose, onChallenge }: ChallengeModalProps) => {
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory | null>(null);
  const [wagerAmount, setWagerAmount] = useState(0);
  const [customWager, setCustomWager] = useState("");
  const [mode, setMode] = useState<GameType>(null);
  // Ways to play are free for now; roulette picks its own categories.
  const free = mode !== null;
  const roulette = mode === "roulette";

  const { data: categoriesData, isLoading: loadingCategories } = useCategories();
  const allCategories = categoriesData?.categories ?? [];

  const toggleCategory = (cat: QuizCategory) => {
    setSelectedCategory((prev) => prev?.id === cat.id ? null : cat);
  };

  const effectiveWager = free ? 0 : customWager !== "" ? parseInt(customWager) || 0 : wagerAmount;

  // 0 wager is valid (free match), negative is not
  const isWagerValid = effectiveWager >= 0 && (customWager === "" || !isNaN(parseInt(customWager)));
  const canChallenge = (roulette || selectedCategory !== null) && isWagerValid;

  const handleChallenge = () => {
    if (!canChallenge) return;
    if (roulette) return onChallenge({ categoryId: "", categoryName: "Every question a surprise", wagerAmount: 0, mode });
    if (!selectedCategory) return;
    onChallenge({ categoryId: selectedCategory.id, categoryName: selectedCategory.name, wagerAmount: effectiveWager, ...(mode ? { mode } : {}) });
  };

  return (
    <ChallengeSheet label={`Challenge ${player.name}`} me={me} opponent={player} meClub={meClub} opponentClub={opponentClub} onClose={onClose} badge={mode ? <TypeBadge type={mode} /> : undefined}>
      {player.userId ? <TypePicker value={mode} onPick={setMode} them={{ userId: player.userId, name: player.name }} /> : null}

      {!roulette && <CategoryPicker categories={allCategories} loading={loadingCategories} selected={selectedCategory?.id ?? null} onPick={toggleCategory} />}

      {free ? (
        <div className="lb-part">
          <div className="top"><h3>Morgan Points on it</h3></div>
          <p className="sub">Free match. Points on these games are coming later. Wins still count on your record.</p>
        </div>
      ) : (
      <div className="lb-part">
        <div className="top"><h3>Morgan Points on it</h3></div>
        <div className="lb-chips">
          {WAGER_PRESETS.map((preset) => (
            <button
              key={preset}
              className="lb-chip"
              aria-pressed={wagerAmount === preset && !customWager}
              onClick={() => { setWagerAmount(preset); setCustomWager(""); }}
            >
              {preset ? `${preset} MP` : "Free"}
            </button>
          ))}
        </div>
        <label className="lb-field wide">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={customWager}
            onChange={(e) => setCustomWager(e.target.value)}
            placeholder="Or type an amount"
            aria-label="Your own amount in Morgan Points"
          />
          MP
        </label>
        {effectiveWager < 0 ? (
          <p className="lb-oops mt-3" role="alert">Points can't be below zero.</p>
        ) : effectiveWager > 0 ? (
          <p className="sub">You each put in {effectiveWager.toLocaleString()} MP. It's held until the game ends, and the winner takes all.</p>
        ) : (
          <p className="sub">Free match. Nothing to lose.</p>
        )}
      </div>
      )}

      <button className="lb-btn main lb-full" onClick={handleChallenge} disabled={!canChallenge}>
        {!roulette && selectedCategory === null
          ? "Pick a category"
          : effectiveWager > 0
          ? `Challenge for ${effectiveWager.toLocaleString()} MP`
          : `Challenge ${player.name}`}
      </button>
    </ChallengeSheet>
  );
};

export default ChallengeModal;
