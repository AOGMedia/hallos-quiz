/** "1 win, 2 losses" */
export const record = (wins = 0, losses = 0) =>
  `${wins.toLocaleString()} ${wins === 1 ? "win" : "wins"}, ${losses.toLocaleString()} ${losses === 1 ? "loss" : "losses"}`;
