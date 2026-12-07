/** Icone in linea (tratto 1.8, 20×20). */
const Svg = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const IconUndo = () => <Svg><path d="M7.5 5 4 8.5 7.5 12" /><path d="M4.5 8.5h7a4.5 4.5 0 0 1 0 9H9" /></Svg>;
export const IconRedo = () => <Svg><path d="M12.5 5 16 8.5 12.5 12" /><path d="M15.5 8.5h-7a4.5 4.5 0 0 0 0 9H11" /></Svg>;
export const IconCopy = () => <Svg><rect x="7" y="7" width="9" height="9" rx="2" /><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7" /></Svg>;
export const IconUp = () => <Svg><path d="m6 12 4-4 4 4" /></Svg>;
export const IconDown = () => <Svg><path d="m6 8 4 4 4-4" /></Svg>;
export const IconClose = () => <Svg><path d="m5.5 5.5 9 9M14.5 5.5l-9 9" /></Svg>;
export const IconPlus = () => <Svg><path d="M10 4.5v11M4.5 10h11" /></Svg>;
export const IconList = () => <Svg><path d="M8 6h8M8 10h8M8 14h8" /><circle cx="4.5" cy="6" r=".6" /><circle cx="4.5" cy="10" r=".6" /><circle cx="4.5" cy="14" r=".6" /></Svg>;
export const IconLink = () => <Svg><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9" /><path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" /></Svg>;
export const IconMore = () => <Svg><circle cx="5" cy="10" r=".8" /><circle cx="10" cy="10" r=".8" /><circle cx="15" cy="10" r=".8" /></Svg>;
export const IconCheck = () => <Svg><path d="m5 10.5 3 3 7-7" /></Svg>;
export const IconImage = () => <Svg size={28}><rect x="3" y="4" width="14" height="12" rx="2" /><circle cx="8" cy="8.5" r="1.5" /><path d="m4 15 4.5-4.5L12 14l2-2 3 3" /></Svg>;
export const Grip = () => (
  <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true">
    {[2, 8].map((x) => [3, 8, 13].map((y) => <circle cx={x} cy={y} r="1.3" fill="currentColor" />))}
  </svg>
);
