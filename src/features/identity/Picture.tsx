import { useEffect, useState } from "react";

const TRIES = 5;

/**
 * One picture on offer. The picture service turns requests away when many come
 * at once (a shared connection, say), so a failed one is asked for again after
 * a moment. Until it arrives its tile stays plain, never a broken icon.
 */
const Picture = ({ src }: { src: string }) => {
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    if (state !== "failed" || tries >= TRIES) return;
    // Spread out, so they don't all come back together.
    const timer = setTimeout(() => {
      setTries((n) => n + 1);
      setState("loading");
    }, 900 * (tries + 1) + Math.random() * 900);
    return () => clearTimeout(timer);
  }, [state, tries]);

  return (
    <img key={tries} src={src} alt="" loading="lazy" decoding="async" style={{ opacity: state === "ready" ? 1 : 0 }}
      onLoad={() => setState("ready")} onError={() => setState("failed")} />
  );
};

export default Picture;
