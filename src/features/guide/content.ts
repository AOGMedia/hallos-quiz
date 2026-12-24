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
  { id: "new", label: "What's new" },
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

/**
 * What's new, newest first. Add an entry when an update goes live, never
 * before: the guide only describes what people can use today.
 */
export const UPDATES: { id: string; when: string; title: string; lead: string; facts: string[] }[] = [
  {
    id: "play",
    when: "December 2026",
    title: "Boss of the week, new ways to play and quick reactions",
    lead: "Each week one AI player is the boss. Beat them for their Legendary card. In the lobby you will also find four new ways to play against AI players, and in any 1v1 game you can now send a quick word to the other player.",
    facts: [
      "You get 3 tries at the boss each day. The boss plays 5 seconds a question, only hard questions, and wins every tie.",
      "Category roulette, Survival ladder, Speed round and Sudden death open as you climb the season road.",
      "Ways to play are free AI games. They never count toward your record or touch Morgan Points.",
      "Reactions are set words like GG. More words open on the season road. No typing, so nothing rude gets through.",
    ],
  },
  {
    id: "album",
    when: "December 2026",
    title: "Cards, the season road and leagues",
    lead: "Beat an AI player to win their card for your album. Every level on the season road opens something new, like a title, a frame for your picture or a new game board. And each week you race 11 other players in your league.",
    facts: [
      "Chests now hold a card too. Three copies of a card make a Gold edition.",
      "Finish a set of cards to win a title or a frame.",
      "Pick what you wear in Missions, under Your look. Everyone you play sees your title and frame.",
      "The top 3 in your league move up every Sunday night.",
      "Cards, looks and leagues never change questions, scores or Morgan Points.",
    ],
  },
  {
    id: "missions",
    when: "December 2026",
    title: "Missions, streaks and chests",
    lead: "Every day brings 3 new missions. Finish all 3 to open the daily chest. Play one game a day to keep your streak going, and every game earns XP toward your next level.",
    facts: [
      "Every finished game counts, against people or AI players, even a loss.",
      "Every 7 days in a row you get a streak shield, which saves one missed day, and a streak chest.",
      "This week's goals pay extra XP. They start again every Monday.",
      "XP is for your level only. It never changes questions, scores or Morgan Points.",
    ],
  },
  {
    id: "clubs",
    when: "December 2026",
    title: "Morgan clubs: your MP shows on your picture",
    lead: "Hold 1,000 MP and you're in the Insider club, then Elite at 5,000, Royal at 10,000 and Icon at 50,000. Each club gives your picture and name plate its own look, for everyone in the game to see.",
    facts: [
      "Your club follows the MP you hold. Buy MP to reach the next one; the Buy window shows exactly how much.",
      "Drop below your club and you have 3 days to get back before you move down. We let you know.",
      "Clubs only change your look. Questions, scores and prizes are the same for everyone, and AI games stay free.",
    ],
  },
  {
    id: "notifications",
    when: "December 2026",
    title: "The bell now tells you what you missed",
    lead: "Tap the bell at the top to see challenges you missed, games you won and tournament news. Something new slides in at the top while you're on any page, but never during a game.",
    facts: [
      "The number on the bell is how many you haven't read. Tap one to go straight to it.",
      "Choose what reaches you, in the app and by email, under Settings in the bell.",
      "Money news is emailed to you unless you turn it off. Everything else stays in the app.",
      "Games against AI players never send notifications.",
    ],
  },
];

/** The sample list in the guide: the same pieces as the real bell. */
export const SAMPLE_NOTES = [
  { id: "s1", kind: "quiz.match_won", title: "You beat Tunde, +200 MP", body: "8 pts to 5. The MP is in your wallet.", url: "/wallet", read: false },
  { id: "s2", kind: "quiz.challenge_missed", title: "You missed a challenge from Sade", body: "100 MP each. It ran out before you answered.", url: "/lobby", read: false },
  { id: "s3", kind: "quiz.tournament_started", title: "Friday cup has started", body: "Your first game is ready.", url: "/tournament", read: true },
];
