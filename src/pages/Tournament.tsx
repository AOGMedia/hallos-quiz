import HostForm from "@/features/tournament/HostForm";
import List from "@/features/tournament/List";
import MyTournaments from "@/features/tournament/MyTournaments";
import OnePage from "@/features/tournament/OnePage";
import Standings from "@/features/tournament/Standings";
import type { Tournament as TournamentInfo } from "@/lib/api/tournament";
import { useTournamentStore } from "@/store/tournamentStore";
import "@/features/lobby/lobby.css";
import "@/features/shared/shared.css";
import "@/features/tournament/tournament.css";

const Tournament = () => {
  const { view, selectedId, selectedName, setView, selectTournament } = useTournamentStore();

  const list = () => setView("arena");
  /** Before it starts, its own page. Once it has, who is winning. */
  const open = (t: TournamentInfo) => {
    selectTournament(t.id, t.name);
    if (t.status === "in_progress" || t.status === "completed") setView("leaderboard");
  };

  const screen = () => {
    switch (view) {
      case "history":
        return <MyTournaments onBack={list} onOpen={open} />;
      case "host":
        return <HostForm onBack={list} onMine={() => setView("history")} />;
      case "detail":
        return <OnePage id={selectedId} onBack={list} onStandings={() => setView("leaderboard")} />;
      case "leaderboard":
        return <Standings id={selectedId} name={selectedName} onBack={list} />;
      default:
        return <List onOpen={open} onMine={() => setView("history")} onHost={() => setView("host")} />;
    }
  };

  return <main key={`${view}${selectedId}`} className="lb lb-main tr"><div className="lb-in">{screen()}</div></main>;
};

export default Tournament;
