import { useEffect, useState } from "react";

const QUERY = "(min-width: 900px)";

/** Whether the list and the open chat fit side by side. The same width as chat.css. */
export function useWideScreen() {
  const [wide, setWide] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return wide;
}
