import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, Send } from "lucide-react";
import Face from "@/features/face-off/Face";
import EmptyState from "@/features/lobby/EmptyState";
import { sounds } from "@/features/face-off/sounds";
import { clock, dayLabel } from "./messages";
import { useThread } from "./useThread";
import { ChatArt } from "./art";

export interface OtherUser {
  nickname: string;
  avatarUrl: string | null;
}

const OPENERS = ["Good game", "Rematch?", "Well played"];

interface ThreadProps {
  conversationId: string;
  /** Unknown for a moment when opened straight from a match. */
  otherUser?: OtherUser;
  onBack: () => void;
}

const Thread = ({ conversationId, otherUser, onBack }: ThreadProps) => {
  const {
    myId, messages, connected, send, resend, isLoading, isError, refetch, hasEarlier, earlier, loadEarlier,
  } = useThread(conversationId);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const seen = useRef({ first: "", last: "", height: 0 });
  const name = otherUser?.nickname ?? "";

  // Follow new messages down; when older ones load above, stay where you were reading.
  const first = messages[0]?.id ?? "";
  const last = messages[messages.length - 1]?.id ?? "";
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (last !== seen.current.last) el.scrollTop = el.scrollHeight;
    else if (first !== seen.current.first) el.scrollTop += el.scrollHeight - seen.current.height;
    seen.current = { first, last, height: el.scrollHeight };
  }, [first, last, messages.length]);

  const say = (text: string) => {
    if (!text.trim()) return;
    send(text);
    sounds.hop();
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    say(draft);
    setDraft("");
  };

  return (
    <section className="cht-talk" aria-label={name ? `Chat with ${name}` : "Chat"}>
      <header>
        <button className="cht-back" onClick={onBack} aria-label="Back to all chats"><ChevronLeft className="w-6 h-6" /></button>
        {otherUser && <span className="f"><Face name={name} avatar={otherUser.avatarUrl ?? undefined} side="you" /></span>}
        <h2 className="lb-cut">{name || "Chat"}</h2>
      </header>

      {!connected && <p className="cht-off" role="status">Reconnecting. You can keep typing.</p>}

      <div className="cht-msgs" ref={list} aria-busy={isLoading}>
        {isLoading ? (
          <div className="cht-wait" aria-label="Loading messages"><i /><i className="me" /><i /></div>
        ) : isError ? (
          <EmptyState
            title="These messages didn't load"
            art={<ChatArt />}
            action={<button className="lb-btn" onClick={() => refetch()}>Try again</button>}
          >
            Check your connection and try again.
          </EmptyState>
        ) : messages.length === 0 ? (
          <EmptyState title={name ? `Say hello to ${name}` : "Say hello"} art={<ChatArt />}>
            Start with one of these, or write your own.
          </EmptyState>
        ) : (
          <>
            {hasEarlier && (
              <button className="lb-btn cht-earlier" disabled={earlier === "loading"} onClick={loadEarlier}>
                {earlier === "loading" ? "Loading..." : earlier === "failed" ? "That didn't load. Try again" : "Show earlier messages"}
              </button>
            )}
            {messages.map((m, i) => {
              const mine = m.senderId === myId;
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const day = dayLabel(m.createdAt);
              const newDay = !prev || dayLabel(prev.createdAt) !== day;
              const ends = !next || next.senderId !== m.senderId || dayLabel(next.createdAt) !== day;
              return (
                <div key={m.id} className={`cht-row ${mine ? "me" : ""} ${!next && (!mine || m.state === "sending") ? "pop" : ""}`}>
                  {newDay && <p className="cht-day">{day}</p>}
                  <p className={`cht-ms ${m.state === "failed" ? "bad" : ""}`}>{m.body}</p>
                  {m.state === "failed" ? (
                    <button className="cht-tm bad" onClick={() => resend(m)}>Didn't send. Try again</button>
                  ) : ends ? (
                    <span className="cht-tm">{m.state === "sending" ? "Sending" : clock(m.createdAt)}</span>
                  ) : null}
                </div>
              );
            })}
          </>
        )}
      </div>

      {!isLoading && !isError && messages.length === 0 && (
        <div className="lb-chips cht-quick">
          {OPENERS.map((t) => <button key={t} className="lb-chip" onClick={() => say(t)}>{t}</button>)}
        </div>
      )}

      <form className="cht-send" onSubmit={submit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={name ? `Message ${name}` : "Write a message"}
          aria-label={name ? `Message ${name}` : "Write a message"}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={!draft.trim()} aria-label="Send"><Send className="w-5 h-5" /></button>
      </form>
    </section>
  );
};

export default Thread;
