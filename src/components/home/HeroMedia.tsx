'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import photo from '@/assets/home/hero-speelster.jpg';
import { HomeBlockLink } from './HomeBlockLink';
import {
  DESKTOP_QUERY,
  REDUCED_DATA_QUERY,
  REDUCED_MOTION_QUERY,
  heroVideoSrc,
  mayLoadHeroVideo,
  shouldPlayHeroVideo,
  type ConnectionInfo,
} from './heroVideo';

/** How much of the visual must be on screen before the video loads or keeps playing. */
const VISIBLE_RATIO = 0.5;

type Playback = 'off' | 'playing' | 'paused' | 'ended';

const BUTTON_LABEL: Record<Exclude<Playback, 'off'>, string> = {
  playing: 'Pauzeer video',
  paused: 'Speel video af',
  ended: 'Speel video opnieuw af',
};

const ICON_PATH: Record<Exclude<Playback, 'off'>, string> = {
  playing: 'M7 5h3v14H7zM14 5h3v14h-3z',
  paused: 'M8 5v14l11-7z',
  ended: 'M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
};

/**
 * The hero visual: a photo of a youth player (the owner's daughter, published
 * with consent) that fades into a short silent montage of her. Illustrative
 * only: no product, size or price.
 *
 * The photo is the page's first paint. The video is requested only after the
 * window has loaded and the visual is on screen, in one size only, and never
 * with reduced motion, data saving or a slow connection. It plays once and
 * keeps its last frame (decision log 2026-12-29). The visual leads to the
 * stickwijzer; the play button sits next to that link, never inside it.
 */
export function HeroMedia() {
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const sync = useRef<() => void>(() => {});
  const [playback, setPlayback] = useState<Playback>('off');
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    const video = videoRef.current;
    if (!box || !video || !('IntersectionObserver' in window)) return;

    const motion = window.matchMedia(REDUCED_MOTION_QUERY);
    const allowed = () =>
      mayLoadHeroVideo({
        reducedMotion: motion.matches,
        reducedData: window.matchMedia(REDUCED_DATA_QUERY).matches,
        connection: (navigator as Navigator & { connection?: ConnectionInfo }).connection,
      });

    let inView = false;
    let pageReady = false;
    let timer: number | undefined;

    const update = () => {
      if (!allowed()) {
        video.pause();
        setRevealed(false);
        setPlayback('off');
        return;
      }
      const play = shouldPlayHeroVideo({
        inView,
        tabHidden: document.hidden,
        pausedByUser: pausedByUser.current,
        ended: video.ended,
      });
      if (!play) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) {
        if (!pageReady) return;
        // The attribute is not set by React for server rendered markup; iOS needs it to autoplay.
        video.muted = true;
        video.src = heroVideoSrc(window.matchMedia(DESKTOP_QUERY).matches);
      }
      // Refused autoplay (for example iOS low power mode): the photo stays, with a play button.
      video.play().catch(() => {
        // A file that failed to load has already put the photo back, without a button.
        if (!video.error) setPlayback(video.ended ? 'ended' : 'paused');
      });
    };
    sync.current = update;

    const observer = new IntersectionObserver(
      (entries) => {
        // The newest entry counts when several changes arrive at once.
        const entry = entries[entries.length - 1];
        if (!entry) return;
        inView = entry.intersectionRatio >= VISIBLE_RATIO;
        update();
      },
      { threshold: [0, VISIBLE_RATIO] },
    );

    // After the load event, plus a short breath so the video never competes with the page itself.
    const ready = () => {
      timer = window.setTimeout(() => {
        pageReady = true;
        update();
      }, 300);
    };
    if (document.readyState === 'complete') ready();
    else window.addEventListener('load', ready, { once: true });

    observer.observe(box);
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', ready);
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      motion.removeEventListener('change', update);
      video.pause();
    };
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (playback === 'playing') {
      pausedByUser.current = true;
      video.pause();
      return;
    }
    pausedByUser.current = false;
    if (video.ended) video.currentTime = 0;
    sync.current();
  };

  return (
    <div className="relative mx-auto w-full max-w-sm md:mt-2.5">
      {/* The link repeats the stickwijzer link next to it, so screen readers and the keyboard skip it. */}
      <HomeBlockLink block="hero" href="/stickwijzer" aria-hidden="true" tabIndex={-1} className="block">
        <div
          ref={boxRef}
          className="relative isolate aspect-square w-full overflow-hidden rounded-[1.75rem] shadow-card-hover ring-1 ring-inkt/5"
        >
          <Image
            src={photo}
            alt="Jeugdspeelster dribbelt met de bal op een kunstgrasveld"
            priority
            placeholder="blur"
            sizes="(min-width: 768px) 480px, 420px"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <video
            ref={videoRef}
            muted
            playsInline
            preload="none"
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            aria-hidden="true"
            onPlaying={() => {
              setRevealed(true);
              setPlayback('playing');
            }}
            // A video that reaches its end also fires "pause".
            onPause={(e) => {
              const { ended } = e.currentTarget;
              setPlayback((now) => (now === 'off' ? now : ended ? 'ended' : 'paused'));
            }}
            onEnded={() => setPlayback('ended')}
            onError={() => {
              setRevealed(false);
              setPlayback('off');
            }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
              revealed ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </HomeBlockLink>
      {playback !== 'off' && (
        <button
          type="button"
          onClick={toggle}
          aria-label={BUTTON_LABEL[playback]}
          className="absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-full bg-inkt/60 text-white hover:bg-inkt/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-veld"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
            <path d={ICON_PATH[playback]} />
          </svg>
        </button>
      )}
    </div>
  );
}
