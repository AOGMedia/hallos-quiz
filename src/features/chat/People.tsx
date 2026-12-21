import Face from "@/features/face-off/Face";
import type { Conversation } from "@/lib/api/chat";
import { listTime } from "./messages";

interface PeopleProps {
  conversations: Conversation[];
  openId?: string;
  page: number;
  totalPages: number;
  onOpen: (c: Conversation) => void;
  onPage: (page: number) => void;
}

/** Everyone you have a chat with, the latest first. */
const People = ({ conversations, openId, page, totalPages, onOpen, onPage }: PeopleProps) => (
  <nav className="cht-people" aria-label="Your chats">
    {conversations.map((c) => {
      // The chat on screen is being read, whatever the last count said.
      const unread = c.id === openId ? 0 : c.unreadCount;
      return (
        <button key={c.id} className={`cht-p ${unread ? "new" : ""}`} aria-current={c.id === openId || undefined} onClick={() => onOpen(c)}>
          <span className="f"><Face name={c.otherUser.nickname} avatar={c.otherUser.avatarUrl ?? undefined} side="you" lazy /></span>
          <span>
            <b className="lb-cut">{c.otherUser.nickname}</b>
            <small className="lb-cut">{c.lastMessagePreview ?? "Say good game"}</small>
          </span>
          <span className="m">
            {listTime(c.lastMessageAt)}
            {unread > 0 && <i className="lb-num" aria-label={`${unread} new`}>{unread > 99 ? "99+" : unread}</i>}
          </span>
        </button>
      );
    })}
    {totalPages > 1 && (
      <div className="lb-pages">
        <button className="lb-btn" disabled={page === 1} onClick={() => onPage(page - 1)}>Newer</button>
        <span>{page} of {totalPages}</span>
        <button className="lb-btn" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Older</button>
      </div>
    )}
  </nav>
);

export default People;
