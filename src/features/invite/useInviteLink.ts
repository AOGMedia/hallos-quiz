import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateInvite } from "@/hooks/useInvite";
import type { CreateInviteResponse } from "@/lib/api/invite";

export interface Terms {
  categoryId?: string;
  wagerAmount: number;
}

function explain({ message }: Error): string {
  if (/too many active/i.test(message)) return "You have too many invites waiting. Cancel some in My invites, then try again.";
  if (/insufficient/i.test(message)) return "You don't have enough MP for that game.";
  return "We couldn't make your link just now. Please try again.";
}

/**
 * Makes the link when it's first needed and keeps it, so sending the same
 * invite twice (WhatsApp, then copy) uses one link and not two.
 */
export function useInviteLink({ categoryId, wagerAmount }: Terms) {
  const qc = useQueryClient();
  const made = useRef(new Map<string, CreateInviteResponse>());
  const { mutateAsync, isPending, error, reset } = useCreateInvite();
  const key = `${categoryId ?? ""}:${wagerAmount}`;

  const get = async () => {
    const ready = made.current.get(key);
    if (ready) return ready;
    const invite = await mutateAsync(categoryId ? { channel: "link", categoryId, wagerAmount } : { channel: "link" });
    made.current.set(key, invite);
    qc.invalidateQueries({ queryKey: ["invite", "mine"] });
    return invite;
  };

  /** Cancelled links no longer work, so none of the kept ones can be trusted. */
  const forget = () => made.current.clear();

  return { get, ready: () => made.current.get(key), forget, making: isPending, error: error ? explain(error as Error) : null, reset };
}
