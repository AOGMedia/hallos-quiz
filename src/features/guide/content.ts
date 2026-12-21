import {
  CircleUserRound, House, MessageCircle, Trophy, Wallet, ChartColumn, type LucideIcon,
} from "lucide-react";
import { CP_TO_NGN, MIN_BUY, MIN_WITHDRAW, WITHDRAW_FEE } from "@/data/walletData";
import { formatMP } from "@/lib/helpers/formatMP";

/**
 * Every rule the guide states. They mirror the server: scoring in
 * lobbyService, money in quizWalletService, prizes in tournamentService.
 * If a rule changes there, change it here.
 */
export const POINTS = { easy: 5, medium: 8, hard: 12, fast: 3, fastSeconds: 5 };
export const WELCOME_MP = 100;

/** Just for fun: nothing here is saved or scored. */
export const PRACTICE: { q: string; options: string[]; right: number }[] = [
  { q: "Which planet is closest to the Sun?", options: ["Venus", "Mercury", "Mars", "Earth"], right: 1 },
  { q: "How many minutes are in three hours?", options: ["120", "150", "180", "210"], right: 2 },
  { q: "What is the capital of Kenya?", options: ["Nairobi", "Kampala", "Accra", "Lagos"], right: 0 },
  { q: "Which gas do plants take in from the air?", options: ["Oxygen", "Helium", "Hydrogen", "Carbon dioxide"], right: 3 },
  { q: "What is 15% of 200?", options: ["20", "30", "35", "45"], right: 1 },
];

/** What an answer to an easy question would score. */
export const scoreFor = (right: boolean, seconds: number) =>
  !right ? 0 : POINTS.easy + (seconds <= POINTS.fastSeconds ? POINTS.fast : 0);

export const SECTIONS = [
  { id: "points", label: "Points" },
  { id: "winner", label: "Who takes the MP" },
  { id: "morgan", label: "Morgan Points" },
  { id: "tournaments", label: "Tournaments" },
  { id: "ai", label: "AI players" },
  { id: "around", label: "Find your way" },
];

export const MONEY = [
  { big: `₦${CP_TO_NGN}`, small: "What 1 MP is worth" },
  { big: `${MIN_BUY} MP`, small: "The least you can buy" },
  { big: `${formatMP(MIN_WITHDRAW)} MP`, small: "The least you can withdraw" },
  { big: `${WITHDRAW_FEE * 100}%`, small: "Fee when you withdraw" },
];

export const FORMATS = [
  { id: "classic", name: "Classic", text: "Everyone answers the same questions. The highest score wins." },
  { id: "speed", name: "Speed Run", text: "Same questions for everyone, and quick right answers score extra. The highest score wins, and the faster player wins a tie." },
  { id: "knockout", name: "Knockout", text: "One against one. Lose and you are out. With an odd number of players, someone gets a free pass to the next round." },
  { id: "royale", name: "Battle Royale", text: "Everyone plays each round, and the lowest scorers drop out until one champion is left." },
] as const;
export type FormatId = (typeof FORMATS)[number]["id"];

export const PLACES: { to: string; name: string; text: string; Icon: LucideIcon }[] = [
  { to: "/lobby", name: "Lobby", text: "Find someone and challenge them", Icon: House },
  { to: "/tournament", name: "Tournament", text: "Join a scheduled event", Icon: Trophy },
  { to: "/leaderboard", name: "Leaderboard", text: "See your rank", Icon: ChartColumn },
  { to: "/chat", name: "Chat", text: "Message people you have played", Icon: MessageCircle },
  { to: "/wallet", name: "Morgan Wallet", text: "Buy, withdraw, see every move", Icon: Wallet },
  { to: "/identity", name: "Game Identity", text: "Your name, picture and record", Icon: CircleUserRound },
];
