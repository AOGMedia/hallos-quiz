import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ExitConfirmModal from "@/components/modals/ExitConfirmModal";
import Frame from "@/features/onboarding/Frame";
import TryAGame from "@/features/onboarding/TryAGame";
import Welcome from "@/features/onboarding/Welcome";
import WinnerTakesAll from "@/features/onboarding/WinnerTakesAll";
import { useExistingPlayer } from "@/features/onboarding/useExistingPlayer";
import { goSignIn } from "@/lib/auth/signIn";

const DASHBOARD = "https://www.hallos.net/dashboard";
const LAST = 2;

/** The first three steps for someone new. The fourth, making their player, is /profile. */
const Onboarding = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  // Coming back from /profile lands on the step before it.
  const [step, setStep] = useState<number>(state?.step === LAST ? LAST : 0);
  const [leaving, setLeaving] = useState(false);
  const { find, looking } = useExistingPlayer();

  const makePlayer = () => navigate("/profile");
  const existing = async () => {
    const result = await find();
    if (result === "found") navigate("/lobby");
    else if (result === "signedOut") goSignIn("/lobby");
    else navigate("/profile", { state: { notice: result } });
  };

  return (
    <Frame step={step} onBack={() => (step ? setStep(step - 1) : setLeaving(true))} onSkip={step ? makePlayer : undefined}>
      {step === 0 && <Welcome onStart={() => setStep(1)} onExisting={existing} looking={looking} />}
      {step === 1 && <TryAGame onNext={() => setStep(2)} />}
      {step === LAST && <WinnerTakesAll onNext={makePlayer} />}
      {leaving && <ExitConfirmModal onClose={() => setLeaving(false)} onConfirm={() => { window.location.href = DASHBOARD; }} />}
    </Frame>
  );
};

export default Onboarding;
