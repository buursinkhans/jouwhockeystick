/**
 * Rules for the decorative hero video (see HeroMedia). Kept apart from the
 * component so they can be tested without a browser.
 */

/** Same breakpoint as the two-column hero (Tailwind `md`). */
export const DESKTOP_QUERY = '(min-width: 768px)';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export const REDUCED_DATA_QUERY = '(prefers-reduced-data: reduce)';

/** Both files hold the same approved montage (15.9 s, no sound). */
export const HERO_VIDEO = {
  desktop: '/video/homepage-hockey-640-compact.mp4',
  mobile: '/video/homepage-hockey-480-compact.mp4',
} as const;

export function heroVideoSrc(isDesktop: boolean): string {
  return isDesktop ? HERO_VIDEO.desktop : HERO_VIDEO.mobile;
}

/** Network Information API; not available in Safari and Firefox. */
export interface ConnectionInfo {
  saveData?: boolean;
  effectiveType?: string;
}

const SLOW_CONNECTIONS = ['slow-2g', '2g', '3g'];

/** False means: the photo stays and not one byte of video is requested. */
export function mayLoadHeroVideo(env: {
  reducedMotion: boolean;
  reducedData: boolean;
  connection?: ConnectionInfo;
}): boolean {
  if (env.reducedMotion || env.reducedData || env.connection?.saveData) return false;
  return !SLOW_CONNECTIONS.includes(env.connection?.effectiveType ?? '');
}

/** Whether the video should be running right now. It plays once: after the end it stays put. */
export function shouldPlayHeroVideo(state: {
  inView: boolean;
  tabHidden: boolean;
  pausedByUser: boolean;
  ended: boolean;
}): boolean {
  return state.inView && !state.tabHidden && !state.pausedByUser && !state.ended;
}
