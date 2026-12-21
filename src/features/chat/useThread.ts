import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useChatMessages, useMarkConversationRead, useSendChatMessage } from "@/hooks/useChat";
import {
  onChatErrorScoped, onChatMessageScoped, onChatMessageSentScoped, sendChatMessage,
} from "@/lib/socket/chatEvents";
import { onConnectionChange } from "@/lib/socket/socket";
import { getMyUserId } from "@/lib/auth/currentUser";
import { getMessages } from "@/lib/api/chat";
import { confirmOldest, failOldest, isLocal, mergeMessages, type ThreadMessage } from "./messages";

const PAGE_LIMIT = 20;
let localCount = 0;

/**
 * One open chat: its messages, live updates, sending, and reading further back.
 * Use one per chat (key it by conversation id), so nothing leaks between chats.
 *
 * Sending goes over the socket while it's connected and over HTTP when it
 * isn't, exactly as before; the message shows at once either way.
 */
export function useThread(conversationId: string) {
  const myId = useMemo(getMyUserId, []);
  const qc = useQueryClient();
  const latest = useChatMessages(conversationId, 1, PAGE_LIMIT);
  const { mutate: sendOverHttp } = useSendChatMessage();
  const { mutate: markRead } = useMarkConversationRead();

  // History seen so far. Kept, because a refetch only returns the newest page
  // and would otherwise drop older ones off the end.
  const [history, setHistory] = useState<ThreadMessage[]>([]);
  // Sent or received since the chat was opened.
  const [live, setLive] = useState<ThreadMessage[]>([]);
  const [connected, setConnected] = useState(true);

  const [page, setPage] = useState(1);
  const [earlier, setEarlier] = useState<"idle" | "loading" | "failed">("idle");

  const newest = latest.data?.messages;
  useEffect(() => {
    if (newest) setHistory((h) => mergeMessages(h, newest));
  }, [newest]);

  // The server's copy wins over the local one of the same message.
  const messages = useMemo(() => mergeMessages(live, history, newest ?? []), [live, history, newest]);
  const totalPages = latest.data?.totalPages ?? 1;

  useEffect(() => { markRead(conversationId); }, [conversationId, markRead]);
  useEffect(() => onConnectionChange(setConnected), []);

  useEffect(() => onChatMessageScoped((data) => {
    if (data.conversationId !== conversationId) return;
    setLive((l) => [...l, { ...data.message, readAt: null }]);
    if (data.message.senderId !== myId) markRead(conversationId);
    else qc.invalidateQueries({ queryKey: ["chat", "conversations"] });
  }), [conversationId, myId, markRead, qc]);

  useEffect(() => onChatMessageSentScoped((ack) => {
    if (ack.conversationId !== conversationId) return;
    setLive((l) => confirmOldest(l, ack.messageId, ack.createdAt));
    qc.invalidateQueries({ queryKey: ["chat", "conversations"] });
  }), [conversationId, qc]);

  useEffect(() => onChatErrorScoped(() => setLive(failOldest)), []);

  const send = useCallback((text: string) => {
    const body = text.trim();
    if (!body) return;
    const id = `local-${Date.now()}-${++localCount}`;
    const mine: ThreadMessage = {
      id, senderId: myId ?? -1, body, createdAt: new Date().toISOString(), readAt: null, state: "sending",
    };
    setLive((l) => [...l, mine]);
    if (connected) {
      sendChatMessage(conversationId, body);
      return;
    }
    const settle = (change: Partial<ThreadMessage>) =>
      setLive((l) => l.map((m) => (m.id === id ? { ...m, ...change } : m)));
    sendOverHttp({ conversationId, body }, {
      onSuccess: (res) => settle({ id: res.message.id, createdAt: res.message.createdAt, state: undefined }),
      onError: () => settle({ state: "failed" }),
    });
  }, [connected, conversationId, myId, sendOverHttp]);

  /** Send a message that didn't go through again. */
  const resend = useCallback((m: ThreadMessage) => {
    setLive((l) => l.filter((x) => x.id !== m.id));
    send(m.body);
  }, [send]);

  const loadEarlier = useCallback(async () => {
    if (earlier === "loading") return;
    setEarlier("loading");
    try {
      const res = await getMessages(conversationId, { page: page + 1, limit: PAGE_LIMIT });
      setHistory((h) => mergeMessages(res.messages, h));
      setPage(page + 1);
      setEarlier("idle");
    } catch {
      setEarlier("failed");
    }
  }, [conversationId, earlier, page]);

  return {
    myId, messages, connected, send, resend,
    isLoading: latest.isLoading,
    isError: latest.isError && !messages.some((m) => !isLocal(m.id)),
    refetch: latest.refetch,
    hasEarlier: page < totalPages, earlier, loadEarlier,
  };
}
