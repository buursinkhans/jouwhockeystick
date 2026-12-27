'use client';

import { useState, type FormEvent } from 'react';
import Link from '@/components/ui/Link';
import { submitInterestAction } from '@/app/interesse/actions';
import { sendInterestToNetlify } from '@/interest/netlifyForm';
import type { InterestSource } from '@/interest/types';
import { CONTACT_EMAIL } from '@/lib/site';
import { trackEvent } from '@/lib/analytics/track';
import { Button } from '@/components/ui/Button';

type Props = {
  initialProductSlug?: string;
  source: InterestSource;
};

export function InterestForm({ initialProductSlug, source }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error' | 'send-failed'
  >('idle');
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');

    const result = await submitInterestAction({
      name: name || undefined,
      email: email || undefined,
      phone: phone || undefined,
      productSlug: initialProductSlug,
      message: message || undefined,
      consentGiven,
      source,
    });

    if (result.status === 'error') {
      setStatus('error');
      setFieldErrors(result.fieldErrors);
      return;
    }

    setFieldErrors({});
    if (!(await sendInterestToNetlify(result.submission))) {
      setStatus('send-failed');
      return;
    }

    setStatus('success');
    trackEvent({
      name: 'interest_submit',
      source,
      hasProductSlug: Boolean(initialProductSlug),
    });
  }

  if (status === 'success') {
    return (
      <p role="status" className="rounded-lg bg-krijt px-4 py-3 text-veld">
        Bedankt voor je interesse. We nemen zo snel mogelijk contact met je op.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium">
          Naam (optioneel)
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-lijngrijs px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          E-mailadres
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          className="mt-1 min-h-11 w-full rounded-lg border border-lijngrijs px-3 py-2"
        />
        {fieldErrors.email && (
          <p id="email-error" className="mt-1 text-sm text-red-700">
            {fieldErrors.email[0]}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium">
          Telefoonnummer (optioneel als je een e-mailadres invult)
        </label>
        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-lijngrijs px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium">
          Bericht (optioneel)
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          className="mt-1 min-h-11 w-full rounded-lg border border-lijngrijs px-3 py-2"
        />
      </div>

      <div className="flex items-start gap-3">
        <input
          id="consent"
          type="checkbox"
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          aria-describedby={
            fieldErrors.consentGiven ? 'consent-error' : undefined
          }
          className="mt-0.5 h-6 w-6 shrink-0 accent-veld"
        />
        <label htmlFor="consent" className="text-sm text-inkt/80">
          Ik geef toestemming om benaderd te worden over mijn aanvraag.
        </label>
      </div>
      <p className="-mt-2 pl-8 text-xs text-lijngrijs">
        We gebruiken je gegevens alleen voor deze aanvraag en bewaren ze
        maximaal 12 maanden. Lees de{' '}
        <Link href="/privacy" className="underline">
          privacyverklaring
        </Link>
        .
      </p>
      {fieldErrors.consentGiven && (
        <p id="consent-error" className="text-sm text-red-700">
          {fieldErrors.consentGiven[0]}
        </p>
      )}

      {status === 'send-failed' && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Het versturen is niet gelukt. Probeer het opnieuw, of mail ons op{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-semibold underline"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}

      <Button type="submit" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Versturen…' : 'Verstuur interesse'}
      </Button>
    </form>
  );
}
