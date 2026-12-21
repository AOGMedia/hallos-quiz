import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Frame from "@/features/onboarding/Frame";
import MakePlayer, { type NewPlayer } from "@/features/onboarding/MakePlayer";
import YoureIn from "@/features/onboarding/YoureIn";
import { WELCOME_MP } from "@/features/guide/content";
import { toAmount } from "@/lib/helpers/formatMP";
import { soundEngine } from "@/lib/soundEngine";

/** Making your player, then the moment you're in. */
const ProfileSetup = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [made, setMade] = useState<NewPlayer | null>(null);

  const onMade = (player: NewPlayer) => {
    soundEngine.play("registered");
    // The lobby reads this per-tab copy first. useRegisterQuiz has filled the store.
    sessionStorage.setItem("userProfile", JSON.stringify({ nickname: player.name, avatar: player.avatar }));
    setMade(player);
  };

  if (made) {
    return <YoureIn name={made.name} avatar={made.avatar} mp={toAmount(made.mp) || WELCOME_MP} onLobby={() => navigate("/lobby")} />;
  }
  return (
    <Frame step={3} onBack={() => navigate("/", { state: { step: 2 } })}>
      <MakePlayer notice={state?.notice} onMade={onMade} onFound={() => navigate("/lobby")} />
    </Frame>
  );
};

export default ProfileSetup;
