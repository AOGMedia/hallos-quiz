import { useState } from "react";
import { useCategories } from "@/hooks/useChallenge";
import { useMyInvites, useRevokeInvite } from "@/hooks/useInvite";
import EmptyState from "@/features/lobby/EmptyState";
import type { SentInvite } from "@/lib/api/invite";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { BrokenLink, PaperPlane } from "./art";
import { sentOn } from "./sentOn";

const PER_PAGE = 10;
const opened = (n: number) => (n === 0 ? "Not opened" : n === 1 ? "Opened once" : `Opened ${n} times`);

interface SentInvitesProps {
  onInvite: () => void;
  onCancelled: () => void;
}

/** The invites you've sent: who opened them, who joined, and cancelling. */
const SentInvites = ({ onInvite, onCancelled }: SentInvitesProps) => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useMyInvites({ page, limit: PER_PAGE });
  const { data: categories } = useCategories();
  const { mutate: cancel, isPending, variables: cancelling, isError: notCancelled } = useRevokeInvite();

  const what = ({ categoryId, wagerAmount }: SentInvite) => {
    if (!categoryId) return "Just an invite";
    const name = categories?.categories.find((c) => c.id === categoryId)?.name ?? "A game";
    return `${name}, ${toAmount(wagerAmount) > 0 ? `${formatMP(wagerAmount)} MP each` : "free game"}`;
  };

  if (isLoading) return <div className="iv-wait" role="status" aria-label="Loading your invites">{[0, 1, 2].map((i) => <i key={i} />)}</div>;
  if (isError) {
    return (
      <EmptyState art={<BrokenLink />} title="We couldn't load your invites" action={<button className="lb-btn" onClick={() => refetch()}>Try again</button>}>
        They're safe. Check your internet and try again.
      </EmptyState>
    );
  }
  const invites = data?.invites ?? [];
  const pages = data?.totalPages ?? 1;
  if (invites.length === 0) {
    return (
      <EmptyState art={<PaperPlane />} title="No invites sent yet" action={<button className="lb-btn" onClick={onInvite}>Invite a friend</button>}>
        Send one and you can see here who opened it and who joined.
      </EmptyState>
    );
  }
  return (
    <>
      {notCancelled && <p className="lb-oops iv-gap" role="alert">That invite wasn't cancelled. Please try again.</p>}
      <ul className="iv-list">
        {invites.map((inv) => {
          const busy = isPending && cancelling === inv.id;
          return (
            <li key={inv.id}>
              <b>{what(inv)}</b>
              <small>{opened(inv.clicksCount)}. Sent {sentOn(inv.createdAt)}</small>
              <span>
                {inv.claimsCount > 0 && <em>{inv.claimsCount} joined</em>}
                {inv.status === "active" ? (
                  <button onClick={() => cancel(inv.id, { onSuccess: onCancelled })} disabled={busy} aria-label={`Cancel invite: ${what(inv)}`}>
                    {busy ? "Cancelling" : "Cancel"}
                  </button>
                ) : (
                  <i>{inv.status === "revoked" ? "Cancelled" : "Ended"}</i>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <div className="lb-pages iv-pages">
          <button className="lb-btn" onClick={() => setPage(page - 1)} disabled={page === 1}>Back</button>
          <span>Page {page} of {pages}</span>
          <button className="lb-btn" onClick={() => setPage(page + 1)} disabled={page >= pages}>Next</button>
        </div>
      )}
    </>
  );
};

export default SentInvites;
