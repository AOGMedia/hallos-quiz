import type { LucideIcon } from "lucide-react";

/**
 * A friendly AI player face for empty and error screens: inline SVG in the
 * brand colours (no image download, no blur), with an optional badge icon
 * that says what happened (a clock for a break, a cloud for offline...).
 */
interface AiIllustrationProps {
  badge?: LucideIcon;
  /** "warn" tints the badge amber; "calm" uses the brand accent. */
  tone?: "calm" | "warn";
  size?: number;
  className?: string;
}

const AiIllustration = ({ badge: Badge, tone = "calm", size = 112, className = "" }: AiIllustrationProps) => (
  <div className={`relative inline-block ${className}`} style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 120 120" width={size} height={size} fill="none">
      <circle cx="60" cy="62" r="54" fill="hsl(var(--primary) / 0.08)" />
      <line x1="60" y1="22" x2="60" y2="32" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="18" r="5" fill="hsl(var(--accent))" />
      <rect x="28" y="32" width="64" height="54" rx="16" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="3" />
      <rect x="20" y="50" width="8" height="18" rx="4" fill="hsl(var(--primary) / 0.5)" />
      <rect x="92" y="50" width="8" height="18" rx="4" fill="hsl(var(--primary) / 0.5)" />
      <circle cx="47" cy="56" r="6" fill="hsl(var(--accent))" />
      <circle cx="73" cy="56" r="6" fill="hsl(var(--accent))" />
      <circle cx="49" cy="54" r="2" fill="hsl(var(--card))" />
      <circle cx="75" cy="54" r="2" fill="hsl(var(--card))" />
      <path d="M48 72c3.5 4 20.5 4 24 0" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinecap="round" />
      <rect x="44" y="90" width="32" height="10" rx="5" fill="hsl(var(--primary) / 0.25)" />
    </svg>
    {Badge && (
      <span
        className={`absolute -bottom-1 -right-1 w-10 h-10 rounded-full border-4 border-background flex items-center justify-center ${
          tone === "warn" ? "bg-warning text-warning-foreground" : "bg-accent text-accent-foreground"
        }`}
      >
        <Badge className="w-4 h-4" strokeWidth={2.5} />
      </span>
    )}
  </div>
);

export default AiIllustration;
