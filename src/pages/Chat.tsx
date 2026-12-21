import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import EmptyState from "@/features/lobby/EmptyState";
import People from "@/features/chat/People";
import Thread, { type OtherUser } from "@/features/chat/Thread";
import { ChatArt } from "@/features/chat/art";
import { useWideScreen } from "@/features/chat/useWideScreen";
import { useConversations } from "@/hooks/useChat";
import { onChatMessageScoped } from "@/lib/socket/chatEvents";
import "@/features/lobby/lobby.css";
import "@/features/shared/shared.css";
import "@/features/chat/chat.css";

const PAGE_LIMIT = 20;

/** Computers: your chats beside the open one. Phones: one at a time, with a way back. */
const Chat = () => {
  const location = useLocation() as { state?: { openConversationId?: string } };
  const navigate = useNavigate();
  const qc = useQueryClient();
  const wide = useWideScreen();
  const wanted = location.state?.openConversationId;

  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<{ id: string; otherUser?: OtherUser } | null>(wanted ? { id: wanted } : null);
  const { data, isLoading, isError, refetch } = useConversations(page, PAGE_LIMIT);
  const conversations = data?.conversations ?? [];

  // With room for both, open the latest chat instead of leaving half the page empty.
  const latest = conversations[0];
  useEffect(() => {
    if (wide && !picked && latest) setPicked({ id: latest.id, otherUser: latest.otherUser });
  }, [wide, picked, latest]);

  // Opened straight from a match, only the chat's id is known: the list has the name.
  const listed = conversations.find((c) => c.id === picked?.id)?.otherUser;
  const otherUser = listed ?? picked?.otherUser;
  const missing = !!wanted && picked?.id === wanted && !!data && !listed && page === 1;
  useEffect(() => {
    if (missing) qc.invalidateQueries({ queryKey: ["chat", "conversations"] });
  }, [missing, qc]);

  // A message in any chat moves it up the list.
  useEffect(() => onChatMessageScoped(() => {
    qc.invalidateQueries({ queryKey: ["chat", "conversations"] });
  }), [qc]);

  const empty = !picked && !isLoading && !isError && conversations.length === 0;
  const showList = wide || !picked;

  return (
    <main className={`lb lb-main cht ${picked && !wide ? "one" : ""}`}>
      <div className="lb-in">
        {showList && <div className="pg-title"><h1>Chat</h1><p>People you have played or invited</p></div>}

        {empty ? (
          <EmptyState
            title="No chats yet"
            art={<ChatArt />}
            action={<button className="lb-btn main" onClick={() => navigate("/lobby")}>Find a player</button>}
          >
            Play someone or invite them, and you can message each other here.
          </EmptyState>
        ) : (
          <div className="cht-panes">
            {showList && (
              isLoading ? (
                <div className="cht-people" aria-busy="true" aria-label="Loading your chats">
                  {Array.from({ length: 5 }, (_, i) => <div key={i} className="cht-ghost" />)}
                </div>
              ) : isError ? (
                <EmptyState
                  title="Your chats didn't load"
                  art={<ChatArt />}
                  action={<button className="lb-btn" onClick={() => refetch()}>Try again</button>}
                >
                  Check your connection and try again.
                </EmptyState>
              ) : (
                <People
                  conversations={conversations}
                  openId={picked?.id}
                  page={page}
                  totalPages={data?.totalPages ?? 1}
                  onPage={setPage}
                  onOpen={(c) => setPicked({ id: c.id, otherUser: c.otherUser })}
                />
              )
            )}
            {picked && <Thread key={picked.id} conversationId={picked.id} otherUser={otherUser} onBack={() => setPicked(null)} />}
          </div>
        )}
      </div>
    </main>
  );
};

export default Chat;
