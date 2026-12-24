import { Home, Trophy, BarChart3, Wallet, User, ArrowLeft, Menu, X, HelpCircle, MessageCircle, Target } from "lucide-react";
import AahbibiLogo from "@/components/icons/AahbibiLogo";
import { useState } from "react";

export type NavItem = "lobby" | "missions" | "tournament" | "leaderboard" | "cashout" | "identity" | "guide" | "chat";

interface SidebarProps {
  activeItem: NavItem;
  onNavigate: (item: NavItem) => void;
  onExit: () => void;
  /** Unread chat count shown as a badge on the Chat nav item. Omit/0 renders no badge. */
  unreadCount?: number;
  /** Shows a small dot on the Tournament nav item when the user has an active match/round waiting. */
  hasActivePlay?: boolean;
  /** Missions left today plus chests waiting, on the Missions item. Omit/0 renders no badge. */
  missionsCount?: number;
}

const Sidebar = ({ activeItem, onNavigate, onExit, unreadCount, hasActivePlay, missionsCount }: SidebarProps) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navItems: { id: NavItem; label: string; icon: typeof Home }[] = [
    { id: "lobby", label: "Lobby", icon: Home },
    { id: "missions", label: "Missions", icon: Target },
    { id: "tournament", label: "Tournament", icon: Trophy },
    { id: "leaderboard", label: "Leaderboard", icon: BarChart3 },
    { id: "chat", label: "Chat", icon: MessageCircle },
    { id: "cashout", label: "Morgan Wallet", icon: Wallet },
    { id: "identity", label: "Game Identity", icon: User },
    { id: "guide", label: "Guide", icon: HelpCircle },
  ];

  const handleNavigate = (item: NavItem) => {
    onNavigate(item);
    setIsMobileOpen(false);
  };

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        aria-label="Open menu"
        className="shell-burger"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50
        w-56 h-full bg-sidebar flex flex-col flex-none
        transform transition-transform duration-300 ease-in-out
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Mobile close button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          aria-label="Close menu"
          className="md:hidden absolute top-3 right-3 w-11 h-11 grid place-items-center text-muted-foreground hover:text-foreground"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Logo */}
        <div className="p-6">
          <AahbibiLogo className="h-8" />
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto">
          <ul>
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => handleNavigate(item.id)}
                  className={`shell-link ${activeItem === item.id ? "on" : ""}`}
                  aria-current={activeItem === item.id ? "page" : undefined}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                  {item.id === "chat" && !!unreadCount && unreadCount > 0 && (
                    <span className="ml-auto flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#ff8c42] text-[#1c0d02] text-[12px] font-bold">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                  {item.id === "missions" && !!missionsCount && missionsCount > 0 && (
                    <span className="ml-auto flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#ff8c42] text-[#1c0d02] text-[12px] font-bold" aria-label={`${missionsCount} to do`}>
                      {missionsCount}
                    </span>
                  )}
                  {item.id === "tournament" && hasActivePlay && (
                    <span className="ml-auto w-2.5 h-2.5 rounded-full bg-[#ff8c42] animate-pulse" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Exit */}
        <div className="py-3">
          <button onClick={onExit} className="shell-link">
            <ArrowLeft className="w-5 h-5" />
            Exit
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
