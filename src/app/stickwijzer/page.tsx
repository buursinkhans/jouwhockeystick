import { partnerText } from '@/content/partnerLinks';
import { absoluteUrl, pageMetadata } from '@/lib/site';
import { FaqSection } from '@/components/article/FaqSection';
import { stickwijzerFaq } from '@/content/landingFaqs';
import Link from 'next/link';
import { ADVICE_VERSION } from '@/advice-engine/ruleSetVersion';
import { StickwijzerLoader } from '@/components/stickwijzer/StickwijzerLoader';
import { QUESTIONS } from '@/content/stickwijzer/questions';
import { CheckIcon } from '@/components/ui/icons';
import { METHODE } from '@/content/methode';

// The sentence with the method name, split so the name can be a link (it occurs exactly once; methodiek.test.ts).
const [METHODE_BEFORE = '', METHODE_AFTER = ''] = METHODE.stickwijzer.split(METHODE.name);

// The three routes; "Weet ik nog niet" is a choice on the first screen, not a route.
const ROUTE_OPTIONS =
  QUESTIONS.route_self_select.input.kind === 'single'
    ? QUESTIONS.route_self_select.input.options.filter((option) => option.value !== 'unsure')
    : [];

export const metadata = pageMetadata({
  title: 'Stickwijzer: welke hockeystick past bij jou?',
  description:
    'Vind een passende hockeystick op basis van je lengte, ervaring, speelstijl en budget. Je krijgt maximaal drie suggesties met uitleg per stick.',
  path: '/stickwijzer',
});

export default function StickwijzerPage() {
  return (
    // Once the result shows (QuizResult sets data-advice-result), the intro
    // about answering questions is hidden with CSS only, so it stays in the
    // server-rendered HTML for search engines (2026-10-22).
    <div className="group/stickwijzer mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold">Stickwijzer</h1>
      <p className="lead mt-2 group-has-[[data-advice-result]]/stickwijzer:hidden">
        {METHODE_BEFORE}
        <Link
          href="/methodiek#methode"
          className="font-semibold text-veld hover:underline"
        >
          {METHODE.name}
        </Link>
        {METHODE_AFTER}
      </p>
      <p className="mt-2 text-inkt/80 group-has-[[data-advice-result]]/stickwijzer:hidden">
        Beantwoord een paar vragen over lengte, ervaring, speelwensen en budget.
        Je krijgt maximaal drie sticks met per stick de redenen, de afweging en
        de bronnen. Het advies is een hulpmiddel, geen garantie, en positie is
        nooit de beslissende factor.
      </p>
      {/* What a visitor may worry about before starting (redesign fase 4); each item is a rule the wizard keeps. */}
      <ul className="mt-4 flex flex-wrap gap-2 text-sm group-has-[[data-advice-result]]/stickwijzer:hidden">
        {/* The number of steps is in the step counter right below. */}
        {[
          'Geen account, naam of e-mailadres',
          'Antwoorden niet opgeslagen bij een naam of account',
          partnerText('Vergoedingen tellen niet mee', 'Geen vergoeding van winkels'),
        ].map((item) => (
          <li key={item} className="inline-flex items-center gap-1.5 rounded-full border border-rand bg-white px-3 py-1.5 text-inkt/80">
            <CheckIcon size={14} className="shrink-0 text-veld" />
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm group-has-[[data-advice-result]]/stickwijzer:hidden">
        <Link
          href="/methodiek"
          className="font-semibold text-veld hover:underline"
        >
          Hoe komt ons advies tot stand?
        </Link>
      </p>
      <div className="mt-8">
        <StickwijzerLoader />
      </div>

      {/*
        The wizard itself renders in the browser, so the routes are also
        described here in server-rendered HTML for search engines and AI
        systems — the same text the route cards show.
      */}
      <section className="mt-16 border-t border-rand pt-10">
        <h2 className="text-2xl font-bold">Drie routes in de stickwijzer</h2>
        <p className="mt-2 text-inkt/80">
          Een eerste stick vraagt om andere vragen dan een stick voor een
          gevorderde speler. Kies je voor uitgebreid advies, dan kies je eerst een
          route en volgen alleen de vragen die daarvoor nodig zijn. Snel advies
          slaat die keuze over en vraagt alleen naar de speler en het budget.
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {ROUTE_OPTIONS.map((option) => (
            <div key={option.value}>
              <h3 className="text-lg font-bold">{option.label}</h3>
              <dl className="mt-2 space-y-2 text-sm text-inkt/80">
                {option.details?.map((detail) => (
                  <div key={detail.term}>
                    <dt className="font-semibold text-inkt">{detail.term}</dt>
                    <dd>{detail.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-inkt/80">
          Lees in de{' '}
          <Link
            href="/methodiek"
            className="font-semibold text-veld hover:underline"
          >
            methodiek
          </Link>{' '}
          welke sticks we nooit adviseren, hoe we de rest wegen en welke bronnen
          we gebruiken.
        </p>
        <p className="mt-2 text-sm text-inkt/80">
          Liever eerst zelf begrijpen hoe je kiest? Lees{' '}
          <Link
            href="/kennis/hoe-kies-je-de-juiste-hockeystick"
            className="font-semibold text-veld hover:underline"
          >
            welke hockeystick kopen?
          </Link>
        </p>
      </section>

      <FaqSection
        id="stickwijzer-faq-heading"
        heading="Veelgestelde vragen over de stickwijzer"
        items={stickwijzerFaq()}
        url={absoluteUrl('/stickwijzer')}
      />

      <p className="mt-8 text-xs text-lijngrijs">{ADVICE_VERSION}</p>
    </div>
  );
}
