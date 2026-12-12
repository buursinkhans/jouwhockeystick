'use client';

import { useEffect, useRef, useState } from 'react';
import { countFittingAction, getAdviceAction } from '@/app/stickwijzer/actions';
import {
  QUESTION_IDS,
  QUESTION_META,
  adviceAnswersSchema,
  isAnswered,
  routeFromSelfSelect,
  type AdviceAnswers,
  type AdviceRoute,
  type QuestionId,
} from '@/advice-engine/answers';
import { suggestRoute } from '@/advice-engine/route';
import type { StickUse } from '@/content/stickwijzer/stickUse';
import { StickUseChoice, StickUseExit } from './StickUseChoice';
import { AdviceModeChoice } from './AdviceModeChoice';
import type { AdviceResult } from '@/advice-engine/types';
import type { AdviceOffers } from '@/catalog/offers/sort';
import {
  FIRST_SCREEN,
  QUICK_SCREENS,
  QUESTIONS,
  ROUTE_LABELS,
  SCREENS,
  type ScreenDef,
} from '@/content/stickwijzer/questions';
import type { AdviceEventName } from '@/lib/analytics/events';
import { trackEvent } from '@/lib/analytics/track';
import { shareHref } from '@/lib/shareAdvice';
import { remainingTimeText, routeStepRange } from '@/content/stickwijzer/progress';
import { nextOpenQuestion } from '@/content/stickwijzer/flow';
import { answersFromSearch } from '@/content/stickwijzer/prefill';
import { EXTRA_QUESTIONS_HEADING } from '@/content/stickwijzer/quick';
import { Button } from '@/components/ui/Button';
import { clearStickwijzerFromSearch, stickwijzerFromSearch } from '@/lib/analytics/searchContext';
import { QuestionField, type AnswerValue } from './QuestionField';
import { QuizResult } from './QuizResult';
import { ROUTE_OPTION_ICONS, SCREEN_ICONS } from './stickwijzerIcons';
import { QuestionIcon } from '@/components/ui/icons';

type Answers = Partial<AdviceAnswers>;
type StoredProgress = {
  answers: Answers;
  stepIndex: number;
  sessionId: string;
};

/** Progress lives in sessionStorage only: gone when the tab closes, never sent anywhere. */
const STORAGE_KEY = 'stickwijzer:v1.1';

const SELF_SELECT_BY_ROUTE: Record<
  AdviceRoute,
  AdviceAnswers['route_self_select']
> = {
  START: 'first_stick',
  ONTWIKKEL: 'next_stick',
  PRESTATIE: 'advanced_compare',
};

/** "6 stappen" etc. per route card, derived from the screens so it can't drift. */
const ROUTE_STEP_COUNTS: Record<string, string> = {
  ...Object.fromEntries(
    (Object.keys(SELF_SELECT_BY_ROUTE) as AdviceRoute[]).map((route) => [
      SELF_SELECT_BY_ROUTE[route],
      `${SCREENS[route].length} stappen`,
    ]),
  ),
  // "Weet ik nog niet" ends up on one of the routes.
  unsure: `${Math.min(...Object.values(SCREENS).map((s) => s.length))}–${Math.max(...Object.values(SCREENS).map((s) => s.length))} stappen`,
};

/**
 * Random id for one wizard session. crypto.randomUUID only exists in secure
 * contexts (https or localhost), so plain http falls back to random bytes.
 */
function newSessionId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function readProgress(): StoredProgress {
  const empty: StoredProgress = { answers: {}, stepIndex: 0, sessionId: '' };
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return empty;
    }
    const stored = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      answers:
        stored.answers && typeof stored.answers === 'object'
          ? stored.answers
          : {},
      stepIndex: typeof stored.stepIndex === 'number' ? stored.stepIndex : 0,
      sessionId: typeof stored.sessionId === 'string' ? stored.sessionId : '',
    };
  } catch {
    return empty;
  }
}

function writeProgress(progress: StoredProgress | null): void {
  try {
    if (progress) {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode, quota); the wizard works without it.
  }
}

function isVisible(id: QuestionId, answers: Answers): boolean {
  return QUESTIONS[id].showWhen?.(answers) ?? true;
}

function heightError(answers: Answers): string | undefined {
  const height = answers.height_cm;
  if (height === undefined) {
    return undefined;
  }
  const input = QUESTIONS.height_cm.input;
  if (
    input.kind === 'number' &&
    (!Number.isInteger(height) || height < input.min || height > input.max)
  ) {
    return `Vul een hele lengte in tussen ${input.min} en ${input.max} cm.`;
  }
  return undefined;
}

function canProceed(screen: ScreenDef, answers: Answers): boolean {
  return (
    screen.questions.every(
      (id) => !isVisible(id, answers) || isAnswered(answers[id]),
    ) && heightError(answers) === undefined
  );
}

/** Required questions on this screen that are still open, in screen order. */
function missingQuestions(screen: ScreenDef, answers: Answers): QuestionId[] {
  return screen.questions.filter(
    (id) => isVisible(id, answers) && !isAnswered(answers[id]),
  );
}

/**
 * Moves the visitor to an open question instead of a disabled button that
 * does nothing (PostHog counted those clicks as dead clicks).
 */
function focusQuestion(id: QuestionId) {
  const wrapper = document.getElementById(`vraag-${id}`);
  wrapper?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  wrapper
    ?.querySelector<HTMLElement>('input:not([disabled]), select, textarea')
    ?.focus({ preventScroll: true });
}

/**
 * Spec §1.3: one question per screen on mobile. The screens stay as they
 * are (steps, stored progress and analytics are per screen); on a phone a
 * single-choice answer brings the next open question into view, or the
 * buttons when the screen is done, so the visitor sees one question at a time.
 */
function guideToNext(next: QuestionId | undefined) {
  if (!window.matchMedia('(max-width: 767px)').matches) return;
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Wait a frame so follow-up questions that the answer opens are rendered.
  window.setTimeout(() => {
    const target = next ? document.getElementById(`vraag-${next}`) : document.getElementById('wizard-acties');
    target?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: next ? 'start' : 'center' });
  }, 120);
}

/** Drops answers to questions that don't belong to the final route or are hidden. */
function answersForRoute(answers: Answers, route: AdviceRoute): Answers {
  const cleaned: Record<string, unknown> = {};
  for (const id of QUESTION_IDS) {
    if (
      QUESTION_META[id].routes.includes(route) &&
      isVisible(id, answers) &&
      isAnswered(answers[id])
    ) {
      cleaned[id] = answers[id];
    }
  }
  return cleaned as Answers;
}

function answerKey(id: QuestionId, value: AnswerValue): string | undefined {
  // The exact height is not needed for funnel analysis, so it is not sent.
  if (id === 'height_cm' || value === undefined) {
    return undefined;
  }
  return Array.isArray(value) ? value.join('+') : String(value);
}

export function QuizForm() {
  const [initial] = useState(readProgress);
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [stepIndex, setStepIndex] = useState(initial.stepIndex);
  const [sessionId, setSessionId] = useState(initial.sessionId);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [advice, setAdvice] = useState<AdviceResult | null>(null);
  const [adviceOffers, setAdviceOffers] = useState<AdviceOffers>({});
  const [adviceShareHref, setAdviceShareHref] = useState<string | undefined>();
  // "Nog X veldsticks passen" (UX phase 2): counted on the server, with the engine's rules.
  const [liveCount, setLiveCount] = useState<number | null>(null);
  // Not an answer: the stickwijzer only runs for a field stick (2026-11-08).
  const [stickUse, setStickUse] = useState<StickUse>('veld');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  const route = answers.route_self_select
    ? routeFromSelfSelect(answers.route_self_select, answers)
    : null;
  const quick = answers.route_self_select === 'quick';
  const screens = quick ? QUICK_SCREENS : SCREENS[route ?? 'START'];
  const currentStep = Math.min(stepIndex, screens.length - 1);
  const screen = screens[currentStep] ?? FIRST_SCREEN;
  const isLastStep = currentStep === screens.length - 1;
  // Required questions from this screen on that are still unanswered.
  const questionsLeft = screens
    .slice(currentStep)
    .flatMap((s) => s.questions)
    .filter((id) => isVisible(id, answers) && !isAnswered(answers[id])).length;

  useEffect(() => {
    writeProgress(
      sessionId ? { answers, stepIndex: currentStep, sessionId } : null,
    );
  }, [answers, currentStep, sessionId]);

  // Recount when an answer the count uses changes; a short delay avoids a request per keystroke.
  const { height_cm, height_uncertain, age_band, experience_seasons, first_touch_confidence, core_skills_stage, budget_band } = answers;
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void countFittingAction({ height_cm, height_uncertain, age_band, experience_seasons, first_touch_confidence, core_skills_stage, budget_band })
        .then((count) => {
          if (!cancelled) setLiveCount(count);
        })
        .catch(() => undefined);
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [height_cm, height_uncertain, age_band, experience_seasons, first_touch_confidence, core_skills_stage, budget_band]);

  // "/stickwijzer?snel" (the link for parents in the articles) opens with quick advice chosen;
  // "&voor=kind" (the gift article) also answers "voor wie" with a child. Answers the
  // visitor already gave stay as they are.
  useEffect(() => {
    const prefill = answersFromSearch(window.location.search);
    if (Object.keys(prefill).length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only known in the browser.
      setAnswers((current) => ({ ...prefill, ...current }));
    }
  }, []);

  // Move focus to the new screen's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [currentStep, advice]);

  function track(
    name: AdviceEventName,
    id: string,
    extra: {
      questionId?: string;
      answerKey?: string;
      productId?: string;
      route?: AdviceRoute;
    } = {},
  ) {
    trackEvent({
      name,
      adviceSessionId: id,
      route: extra.route ?? route ?? undefined,
      questionId: extra.questionId,
      answerKey: extra.answerKey,
      productId: extra.productId,
      timestamp: new Date().toISOString(),
    });
  }

  function handleChange(id: QuestionId, value: AnswerValue) {
    let activeSessionId = sessionId;
    if (!activeSessionId) {
      activeSessionId = newSessionId();
      setSessionId(activeSessionId);
      trackEvent({ name: 'quiz_start', quiz: 'stick', ...(stickwijzerFromSearch() && { source: 'search' as const }) });
      track('advice_started', activeSessionId);
    }
    if (
      id === 'route_self_select' &&
      typeof value === 'string' &&
      value !== answers.route_self_select
    ) {
      // "Weet ik nog niet" has no route yet: it follows from the next screen.
      // "Weet ik nog niet" and quick advice have no route yet: it follows from the answers.
      if (value !== 'unsure' && value !== 'quick') {
        const selected = routeFromSelfSelect(
          value as AdviceAnswers['route_self_select'],
        );
        track('route_selected', activeSessionId, { route: selected });
      }
    }
    setErrorMessage(null);
    const nextAnswers = { ...answers, [id]: value } as Answers;
    setAnswers(nextAnswers);
    // The route cards on the first screen carry their own Start button.
    const guided = QUESTIONS[id].input.kind === 'single' && id !== 'route_self_select';
    if (guided && screen.questions.includes(id)) {
      guideToNext(nextOpenQuestion(screen, nextAnswers, id));
    }
  }

  function trackScreenAnswers() {
    for (const id of [...screen.questions, ...(screen.optional ?? [])]) {
      if (isVisible(id, answers) && isAnswered(answers[id])) {
        track('question_answered', sessionId, {
          questionId: id,
          answerKey: answerKey(id, answers[id]),
        });
      }
    }
  }

  async function handleSubmit() {
    if (!route) {
      return;
    }
    trackScreenAnswers();

    const parsed = adviceAnswersSchema.safeParse(
      answersForRoute(answers, route),
    );
    if (!parsed.success) {
      setErrorMessage(
        'Niet alle verplichte vragen zijn ingevuld. Ga terug en controleer je antwoorden.',
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    const result = await getAdviceAction(parsed.data, sessionId);
    setSubmitting(false);

    if (result.status === 'error') {
      setErrorMessage(result.message);
      return;
    }

    setAdviceOffers(result.offers);
    setAdvice(result.advice);
    setAdviceShareHref(
      shareHref(
        parsed.data,
        result.advice.results.map((item) => item.product.slug),
      ),
    );
    const fromSearch = stickwijzerFromSearch();
    clearStickwijzerFromSearch();
    trackEvent({
      name: 'quiz_complete',
      quiz: 'stick',
      ...(fromSearch && { source: 'search' as const }),
      ruleSetVersion: result.advice.ruleSetVersion,
      hasRecommendation: result.advice.results.length > 0,
      isUncertain: result.advice.isUncertain,
      route: result.advice.route,
      ...(parsed.data.budget_band && { budgetBand: parsed.data.budget_band }),
      ...(parsed.data.replacement_reason && { replacementReason: parsed.data.replacement_reason }),
    });
    track('advice_completed', sessionId, {
      answerKey: result.advice.noMatchReason ?? 'match',
    });
    for (const item of [
      ...result.advice.results,
      ...result.advice.otherSizeOptions,
    ]) {
      track('advice_product_viewed', sessionId, {
        productId: item.product.slug,
        answerKey: item.role,
      });
    }
  }

  function handleRestart() {
    setAdvice(null);
    setAnswers({});
    setStepIndex(0);
    setSessionId('');
    setErrorMessage(null);
  }

  if (advice) {
    return (
      <div className="max-w-3xl">
        <QuizResult
          advice={advice}
          offers={adviceOffers}
          adviceGoal={answers.advice_goal}
          quick={quick}
          trackingAnswers={{ budgetBand: answers.budget_band, replacementReason: answers.replacement_reason }}
          headingRef={headingRef}
          onEdit={() => setAdvice(null)}
          onRestart={handleRestart}
          shareHref={adviceShareHref}
          onFeedback={(helpful) =>
            track('advice_feedback_submitted', sessionId, {
              answerKey: helpful ? 'helpful' : 'not_helpful',
            })
          }
        />
      </div>
    );
  }

  // With "Weet ik nog niet" the route already is the suggestion: no banner.
  const suggested =
    screen.id === 'age_experience' &&
    route &&
    answers.route_self_select !== 'unsure' &&
    answers.age_band &&
    answers.experience_seasons
      ? suggestRoute({
          age_band: answers.age_band,
          experience_seasons: answers.experience_seasons,
        })
      : null;
  const ScreenIcon = SCREEN_ICONS[screen.id] ?? QuestionIcon;
  const optionalSet = new Set(screen.optional ?? []);
  const displayIds = (
    screen.order ?? [...screen.questions, ...(screen.optional ?? [])]
  ).filter((id) => isVisible(id, answers) && !(quick && id === 'route_self_select'));
  const requiredIds = displayIds.filter((id) => !optionalSet.has(id));
  const optionalIds = displayIds.filter((id) => optionalSet.has(id));
  const renderField = (id: QuestionId, optional: boolean) => (
    <div key={id} id={`vraag-${id}`} className="scroll-mt-24">
      <QuestionField
        def={QUESTIONS[id]}
        value={answers[id]}
        onChange={(value) => handleChange(id, value)}
        optional={optional}
        errorMessage={id === 'height_cm' ? heightError(answers) : undefined}
        optionMeta={id === 'route_self_select' ? ROUTE_STEP_COUNTS : undefined}
        optionIcons={
          id === 'route_self_select' ? ROUTE_OPTION_ICONS : undefined
        }
        selectedAction={
          // On mobile the three cards stack, which pushes the Start
          // button far down; the chosen card gets its own Start button.
          currentStep === 0 && id === 'route_self_select' ? (
            <div className="mt-3 md:hidden">
              <Button type="submit" className="w-full">
                Start met deze route
              </Button>
              {!canProceed(screen, answers) && (
                <p className="mt-2 text-xs text-lijngrijs">
                  Kies eerst hierboven voor wie je een stick zoekt.
                </p>
              )}
            </div>
          ) : undefined
        }
      />
    </div>
  );

  if (currentStep === 0 && stickUse !== 'veld') {
    return (
      <div>
        <StickUseChoice value={stickUse} onChange={setStickUse} />
        <StickUseExit use={stickUse} />
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!canProceed(screen, answers)) {
          const [first] = missingQuestions(screen, answers);
          setErrorMessage(
            first
              ? `Beantwoord eerst: ${QUESTIONS[first].question}`
              : (heightError(answers) ?? null),
          );
          focusQuestion(first ?? 'height_cm');
          return;
        }
        setErrorMessage(null);
        if (isLastStep) {
          void handleSubmit();
        } else {
          trackScreenAnswers();
          setStepIndex(currentStep + 1);
        }
      }}
    >
      {currentStep === 0 && (
        <div className="mb-8 space-y-8">
          <StickUseChoice value={stickUse} onChange={setStickUse} />
          <AdviceModeChoice
            value={quick ? 'quick' : 'full'}
            onChange={(mode) => {
              if (mode === 'quick') handleChange('route_self_select', 'quick');
              else if (quick) {
                // Back to the full stickwijzer: the route is chosen there.
                const rest = { ...answers };
                delete rest.route_self_select;
                setAnswers(rest);
              }
            }}
          />
        </div>
      )}
      <p className="text-sm text-lijngrijs">
        Stap {currentStep + 1}
        {route ? ` van ${screens.length}` : ` · ${routeStepRange()}, afhankelijk van de route`}
        {quick ? ' · Snel advies' : route ? ` · ${ROUTE_LABELS[route]}` : ''}
        {route ? ` · ${remainingTimeText(questionsLeft, isLastStep)}` : ''}
      </p>
      {route && (
        // Thin line with an orange ball that moves along, echoing the logo
        // without repeating it (merkinstructie §7).
        <div
          role="progressbar"
          aria-label="Voortgang van de keuzehulp"
          aria-valuemin={1}
          aria-valuemax={screens.length}
          aria-valuenow={currentStep + 1}
          aria-valuetext={`Stap ${currentStep + 1} van ${screens.length}`}
          className="relative mt-3 h-3"
        >
          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-rand" />
          <span
            className="absolute top-1/2 left-0 h-0.5 -translate-y-1/2 rounded-full bg-veld transition-[width] duration-300"
            style={{
              width: `${(currentStep / Math.max(1, screens.length - 1)) * 100}%`,
            }}
          />
          <span
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bal transition-[left] duration-300"
            style={{
              left: `${(currentStep / Math.max(1, screens.length - 1)) * 100}%`,
            }}
          />
        </div>
      )}
      {liveCount !== null && (
        <p className="mt-2 text-sm text-inkt/80" aria-live="polite">
          {liveCount === 0
            ? 'Met deze antwoorden past nog geen veldstick. Het advies zegt straks waarom.'
            : `Nog ${liveCount} ${liveCount === 1 ? 'veldstick past' : 'veldsticks passen'} bij je antwoorden tot nu toe.`}
        </p>
      )}

      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 flex items-center gap-3 text-2xl font-extrabold focus:outline-none"
      >
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-veld text-white"
        >
          <ScreenIcon size={22} />
        </span>
        {screen.title}
      </h2>

      {/* Keyed on the screen, so each new screen plays the short slide-in (UX phase 3). */}
      <div key={screen.id} className="screen-in mt-4 space-y-8">
        {requiredIds.map((id) => renderField(id, false))}

        {optionalIds.length > 0 && (
          // Optional questions start folded so a screen shows only what is
          // needed; they open again when one of them already has an answer.
          <details
            key={screen.id}
            open={
              optionalIds.some((id) => isAnswered(answers[id])) || undefined
            }
            onToggle={(event) => {
              if (event.currentTarget.open) {
                trackEvent({
                  name: 'optional_questions_open',
                  screen: screen.id,
                });
              }
            }}
            className="group rounded-2xl border border-rand bg-white"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block font-semibold text-veld">
                  {EXTRA_QUESTIONS_HEADING}
                </span>
                <span className="block text-sm text-lijngrijs">
                  {optionalIds.length === 1
                    ? '1 extra vraag'
                    : `${optionalIds.length} extra vragen`}
                  :{' '}
                  {optionalIds.map((id) => QUESTIONS[id].shortLabel).join(', ')}
                </span>
              </span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0 text-veld transition-transform group-open:rotate-180"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div className="space-y-8 border-t border-rand px-4 py-5">
              {optionalIds.map((id) => renderField(id, false))}
            </div>
          </details>
        )}

        {suggested && route && suggested !== route && (
          <div
            className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900"
            role="status"
          >
            <p>
              Op basis van leeftijd en ervaring past de{' '}
              {ROUTE_LABELS[suggested].toLowerCase()} waarschijnlijk beter dan
              de {ROUTE_LABELS[route].toLowerCase()}. Je kunt wisselen of je
              eigen keuze houden.
            </p>
            <Button
              variant="secondary"
              className="mt-3"
              onClick={() =>
                handleChange(
                  'route_self_select',
                  SELF_SELECT_BY_ROUTE[suggested],
                )
              }
            >
              Wissel naar de {ROUTE_LABELS[suggested].toLowerCase()}
            </Button>
          </div>
        )}
      </div>

      <p className="mt-3 text-sm text-red-700 empty:mt-0" aria-live="polite">
        {errorMessage}
      </p>

      {/*
        On a phone the buttons stay at the bottom of the screen (fase 9), so
        "Volgende" is always one tap away; from md they sit under the questions.
      */}
      <div
        id="wizard-acties"
        className="sticky bottom-0 z-20 -mx-4 mt-5 flex flex-wrap gap-3 border-t border-rand bg-white/95 px-4 py-3 scroll-mt-24 backdrop-blur-sm sm:-mx-6 sm:px-6 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none"
      >
        {currentStep > 0 && (
          <Button
            variant="secondary"
            onClick={() => setStepIndex(currentStep - 1)}
          >
            Vorige
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {isLastStep
            ? submitting
              ? 'Bezig met adviseren…'
              : 'Bekijk advies'
            : currentStep === 0
              ? 'Start'
              : 'Volgende'}
        </Button>
      </div>

      <p className="mt-6 text-xs text-lijngrijs">
        We slaan je antwoorden niet op bij een naam of account. In je browser
        blijven ze staan tot je het tabblad sluit.
      </p>
    </form>
  );
}
