import { useEffect } from "react";
import { useLookStore } from "@/store/lookStore";
import { useClimb } from "./useClimb";

/** Copies the ringtone and sound pack you wear into the look store. Draws nothing. Without the album, the sounds stay as they always were. */
const LookSync = () => {
  const { data } = useClimb();
  const setSounds = useLookStore((s) => s.setSounds);
  const look = data?.collection?.look;
  const ring = look?.ringtone ?? "Arena bell";
  const pack = look?.sound ?? "Standard";
  useEffect(() => {
    if (data) setSounds(ring, pack);
  }, [data, ring, pack, setSounds]);
  return null;
};

export default LookSync;
