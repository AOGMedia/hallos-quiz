import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuizProfileQuery } from "@/hooks/useQuizProfile";
import { useGlobalLeaderboard } from "@/hooks/useLeaderboard";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import { getMyUserId } from "@/lib/auth/currentUser";
import { useToast } from "@/hooks/use-toast";
import Face from "@/features/face-off/Face";
import EmptyState from "@/features/lobby/EmptyState";
import StatPanels from "@/features/identity/StatPanels";
import EditSheet from "@/features/identity/EditSheet";
import { timeAgo } from "@/features/identity/identity";
import "@/features/lobby/lobby.css";
import "@/features/leaderboard/board.css";
import "@/features/identity/identity.css";

const Identity = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, isRegistered } = useQuizProfileStore();
  const [editing, setEditing] = useState(false);
  const userId = useMemo(() => getMyUserId() ?? 0, []);
  const { isLoading } = useQuizProfileQuery(userId);
  const board = useGlobalLeaderboard();
  const rank = board.data?.userRank ?? null;

  const l = profile?.lobbyStats;
  const played = (l?.wins ?? 0) + (l?.losses ?? 0);
  const winRate = played > 0 ? ((l?.wins ?? 0) / played) * 100 : l?.winRate ?? 0;
  const last = timeAgo(profile?.lastMatchAt);

  return (
    <main className="lb lb-main lbd idn">
      <div className="lb-in">
        <div className="lbd-title">
          <h1>Game Identity</h1>
          <p>How other players see you</p>
        </div>

        {isLoading && !profile ? (
          <div className="idn-ghost" aria-busy="true" aria-label="Loading your identity" />
        ) : !isRegistered || !profile || !l ? (
          <EmptyState
            title="No game identity yet"
            action={<button className="lb-btn main" onClick={() => navigate("/profile")}>Create my identity</button>}
          >
            Pick a nickname and a picture, and other players will know who they're up against.
          </EmptyState>
        ) : (
          <>
            <section className="idn-hero">
              <div className="idn-por">
                <Face name={profile.nickname} avatar={profile.avatarUrl} side="you" />
                <div className="lb-plate"><h2 className="lb-cut">{profile.nickname}</h2></div>
              </div>
              <div className="idn-side">
                <div className="idn-rec">
                  <div className="w"><b>{l.wins}</b><span>Wins</span></div>
                  <div className="l"><b>{l.losses}</b><span>Losses</span></div>
                  <div><b>{Math.round(winRate)}%</b><span>Win rate</span></div>
                </div>
                <div>
                  <div className={`idn-split ${played ? "" : "none"}`} aria-hidden="true">
                    {played ? (
                      <>
                        {l.wins > 0 && <i className="w" style={{ flex: l.wins }} />}
                        {l.losses > 0 && <i className="l" style={{ flex: l.losses }} />}
                      </>
                    ) : (
                      <i />
                    )}
                  </div>
                  <p className="note">
                    {played
                      ? `${played} ${played === 1 ? "match" : "matches"} against people. AI games stay off your record.`
                      : "No matches against people yet. AI games stay off your record."}
                  </p>
                </div>
                <div className="idn-acts">
                  <button className="lb-btn main" onClick={() => setEditing(true)}>Edit identity</button>
                  <button className="lb-btn" onClick={() => navigate("/leaderboard")}>
                    {rank ? `#${rank.toLocaleString("en")} on the leaderboard` : "See the leaderboard"}
                  </button>
                </div>
              </div>
            </section>

            <StatPanels profile={profile} />
            {last && <p className="idn-last">Last match {last}</p>}
          </>
        )}
      </div>

      {editing && profile && (
        <EditSheet
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            toast({ title: "Saved", description: "Everyone sees the new you." });
          }}
        />
      )}
    </main>
  );
};

export default Identity;
