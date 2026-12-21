import { Cast } from "./Cast";

interface WelcomeProps {
  onStart: () => void;
  onExisting: () => void;
  looking: boolean;
}

const Welcome = ({ onStart, onExisting, looking }: WelcomeProps) => (
  <>
    <Cast />
    <div className="ob-hi">
      <div>
        <h1>Play. Learn. Win.</h1>
        <p>Take on real players, or our AI ones, in quick quiz games on the topics you love.</p>
      </div>
      <div className="do">
        <button type="button" className="lb-btn main" onClick={onStart}>Get started</button>
        <button type="button" className="ob-link" onClick={onExisting} disabled={looking}>
          {looking ? "Looking for your player..." : "I already have a player"}
        </button>
      </div>
    </div>
  </>
);

export default Welcome;
