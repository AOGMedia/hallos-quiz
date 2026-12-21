import Sheet from "@/features/shared/Sheet";
import { KindArt } from "./art";

const HowItWorks = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="How it works" lead="Your entry goes into the pool, and the best three share it." onClose={onClose}>
    <ul className="tr-steps">
      <li><KindArt kind="classic" /><div><h3>Join before it closes</h3><p>Change your mind before then and you get your MP back.</p></div></li>
      <li><KindArt kind="speed_run" /><div><h3>We take you in when it starts</h3><p>Keep using the app until then. Each round is 10 questions, 10 seconds each.</p></div></li>
      <li><KindArt kind="battle_royale" /><div><h3>Finish in the top three</h3><p>Your winnings land in your Morgan Wallet by themselves.</p></div></li>
    </ul>
    <p className="sh-hint">Not enough players? It is cancelled and everyone is paid back.</p>
    <button type="button" className="lb-btn main lb-full" onClick={onClose}>Got it</button>
  </Sheet>
);

export default HowItWorks;
