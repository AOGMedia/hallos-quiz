/** Someone who has no player yet, or whom we don't know yet. */
export const Someone = ({ colour }: { colour: string }) => (
  <svg className="iv-someone" viewBox="0 0 120 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path d="M60 14c17 0 27 12 27 29S76 76 60 76 33 60 33 43s10-29 27-29zM8 124c3-28 24-40 52-40s49 12 52 40z" fill={colour} />
  </svg>
);

/** Two halves that don't meet: a link that doesn't work. */
export const BrokenLink = () => (
  <svg className="art" viewBox="0 0 300 170" aria-hidden="true">
    <g transform="skewX(-8) translate(16 0)">
      <rect x="14" y="44" width="122" height="82" rx="8" fill="#7c3aed" />
      <rect x="164" y="44" width="122" height="82" rx="8" fill="#ff8c42" />
      <path d="M52 85h44M204 85h44" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
      <path d="M150 26v24M130 34l10 16M170 34l-10 16M150 144v-24M130 136l10-16M170 136l-10-16" stroke="#ffc53d" strokeWidth="6" strokeLinecap="round" />
    </g>
  </svg>
);

export const PaperPlane = () => (
  <svg className="art" viewBox="0 0 200 120" aria-hidden="true">
    <path d="M20 62 176 14l-44 92-38-30z" fill="#7c3aed" />
    <path d="M176 14 94 76l-6 34 18-24z" fill="#b794ff" />
    <path d="M12 88h42M4 104h34" stroke="#ff8c42" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

export const WhatsApp = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.35A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.8.82-3-.2-.31A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.25-.13-1.47-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.44.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29z" />
  </svg>
);
