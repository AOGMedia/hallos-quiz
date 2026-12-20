import Poster from "@/features/lobby/Poster";
import { record } from "@/features/lobby/record";
import { useIsContact } from "@/hooks/useChat";

interface LobbyPlayerCardProps {
  name: string;
  avatar: string;
  points: number;
  wins: number;
  losses: number;
  onChallenge: () => void;
  onPeek?: () => void;
  /** Real platform userId — only needed to power the optional Message button below. */
  userId?: number;
  /** Omit to leave out the Message button. */
  onMessage?: () => void;
}

const LobbyPlayerCard = ({ name, avatar, points, wins, losses, onChallenge, onPeek, userId, onMessage }: LobbyPlayerCardProps) => {
  // Chat is scoped to prior contact (a match or invite together) — only
  // render the button once we know messaging them won't just 403.
  const { data: contactData } = useIsContact(onMessage ? userId : undefined);
  const canMessage = !!onMessage && !!contactData?.isContact;

  return (
    <Poster name={name} avatar={avatar} label={name} onChallenge={onChallenge} onPeek={onPeek} onMessage={canMessage ? onMessage : undefined}>
      <p>{record(wins, losses)}</p>
      <p className="mp">{points.toLocaleString()} MP</p>
    </Poster>
  );
};

export default LobbyPlayerCard;
