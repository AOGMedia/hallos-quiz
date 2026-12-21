import { Search, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface TopBarProps {
  onlineCount: number;
  zetaPoints: number;
  wins: number;
  totalGames: number;
  userAvatar: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const TopBar = ({ onlineCount, zetaPoints, wins, totalGames, userAvatar, searchQuery = "", onSearchChange }: TopBarProps) => {
  const navigate = useNavigate();

  // These render on every screen in the app shell, so a bad value here takes
  // the entire UI down. Coerce rather than trusting the caller — an undefined
  // balance written by a mutation once blanked the whole app via
  // `zetaPoints.toLocaleString()`.
  const safePoints = Number.isFinite(Number(zetaPoints)) ? Number(zetaPoints) : 0;
  const safeOnline = Number.isFinite(Number(onlineCount)) ? Number(onlineCount) : 0;

  // Keeps big balances from pushing the bar off a phone: "12.3k".
  const short = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : n.toLocaleString());

  return (
    <header className="shell-top">
      <label className="shell-find">
        <Search className="w-5 h-5 flex-none" />
        <input
          type="search"
          placeholder="Search players"
          aria-label="Search players"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
        />
      </label>

      <p className="shell-stat"><b>{short(safeOnline)}</b> online</p>
      <p className="shell-stat mp" title={`${safePoints.toLocaleString()} Morgan Points`}><b>{short(safePoints)}</b> MP</p>
      <p className="shell-stat wins"><b>{wins}/{totalGames}</b> wins</p>

      <button className="shell-me" onClick={() => navigate("/identity")} aria-label="Your game identity">
        <img src={userAvatar} alt="" />
      </button>
      <button className="shell-bell" aria-label="Notifications"><Bell className="w-5 h-5" /></button>
    </header>
  );
};

export default TopBar;
