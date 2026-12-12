'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { AdviceAnswers } from '@/advice-engine/answers';
import type { AdviceResult } from '@/advice-engine/types';
import type { AdviceOffers } from '@/catalog/offers/sort';
import { trackEvent } from '@/lib/analytics/track';
import { QuizResult } from './QuizResult';

/** The result of a shared advice link, with a way to do the stickwijzer yourself. */
export function SharedAdvice({
  advice,
  offers,
  adviceGoal,
  changed,
  shareHref,
}: {
  advice: AdviceResult;
  offers: AdviceOffers;
  adviceGoal: AdviceAnswers['advice_goal'];
  changed: boolean;
  shareHref: string;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    trackEvent({ name: 'shared_advice_opened', changed });
  }, [changed]);

  return (
    <QuizResult
      advice={advice}
      offers={offers}
      adviceGoal={adviceGoal}
      headingRef={headingRef}
      shared
      shareHref={shareHref}
      onEdit={() => router.push('/stickwijzer')}
      onRestart={() => router.push('/stickwijzer')}
      onFeedback={() => {}}
    />
  );
}
