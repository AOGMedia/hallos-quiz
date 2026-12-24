import { useState } from "react";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import CategoryPicker from "@/features/lobby/CategoryPicker";
import { useCategories } from "@/hooks/useChallenge";
import type { QuizCategory } from "@/lib/api/lobby";

interface ChallengeModalProps {
  /** Morgan clubs, shown on the two pictures. */
  meClub?: import("@/features/clubs/model").ClubId | null;
  opponentClub?: import("@/features/clubs/model").ClubId | null;
  player: {
    name: string;
    avatar: string;
  };
  me?: { name: string; avatar: string };
  onClose: () => void;
  onChallenge: (payload: {
    categoryId: string;
    categoryName: string;
    wagerAmount: number;
  }) => void;
}

const WAGER_PRESETS = [0, 50, 100, 200, 500];

const ChallengeModal = ({ player, me, meClub, opponentClub, onClose, onChallenge }: ChallengeModalProps) => {
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory | null>(null);
  const [wagerAmount, setWagerAmount] = useState(0);
  const [customWager, setCustomWager] = useState("");

  const { data: categoriesData, isLoading: loadingCategories } = useCategories();
  const allCategories = categoriesData?.categories ?? [];

  const toggleCategory = (cat: QuizCategory) => {
    setSelectedCategory((prev) => prev?.id === cat.id ? null : cat);
  };

  const effectiveWager = customWager !== "" ? parseInt(customWager) || 0 : wagerAmount;

  // 0 wager is valid (free match), negative is not
  const isWagerValid = effectiveWager >= 0 && (customWager === "" || !isNaN(parseInt(customWager)));
  const canChallenge = selectedCategory !== null && isWagerValid;

  const handleChallenge = () => {
    if (!canChallenge || !selectedCategory) return;
    onChallenge({ categoryId: selectedCategory.id, categoryName: selectedCategory.name, wagerAmount: effectiveWager });
  };

  return (
    <ChallengeSheet label={`Challenge ${player.name}`} me={me} opponent={player} meClub={meClub} opponentClub={opponentClub} onClose={onClose}>
      <CategoryPicker categories={allCategories} loading={loadingCategories} selected={selectedCategory?.id ?? null} onPick={toggleCategory} />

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

      <button className="lb-btn main lb-full" onClick={handleChallenge} disabled={!canChallenge}>
        {selectedCategory === null
          ? "Pick a category"
          : effectiveWager > 0
          ? `Challenge for ${effectiveWager.toLocaleString()} MP`
          : `Challenge ${player.name}`}
      </button>
    </ChallengeSheet>
  );
};

export default ChallengeModal;
