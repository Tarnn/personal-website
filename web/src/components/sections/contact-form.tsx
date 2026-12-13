'use client';

import { useActionState, useState } from 'react';

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';

import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

import { sendContact, type ContactState } from '@/app/actions/contact';
import type { Locale } from '@/i18n/config';

export type ContactFormLabels = {
  name: string;
  email: string;
  message: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  messagePlaceholder: string;
  send: string;
  sending: string;
  successTitle: string;
  success: string;
  sendAnother: string;
};

const initial: ContactState = { status: 'idle' };

function ContactFormInner({
  locale,
  labels,
  onReset,
}: {
  locale: Locale;
  labels: ContactFormLabels;
  onReset: () => void;
}) {
  const [state, formAction, pending] = useActionState(sendContact, initial);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  if (state.status === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-border bg-card flex flex-col items-center justify-center gap-3 rounded-2xl border p-10 text-center"
      >
        <CheckCircle2 className="size-10 text-emerald-500" aria-hidden="true" />
        <h3 className="text-lg font-semibold">{labels.successTitle}</h3>
        <p className="text-muted-foreground text-sm">{labels.success}</p>
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="mt-2 rounded-full"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {labels.sendAnother}
        </Button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-6 text-left md:p-8"
    >
      <input type="hidden" name="locale" value={locale} />

      {/* Honeypot (hidden from users and assistive tech) */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">{labels.name}</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            autoComplete="name"
            enterKeyHint="next"
            required
            placeholder={labels.namePlaceholder}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{labels.email}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            required
            placeholder={labels.emailPlaceholder}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="message">{labels.message}</Label>
        <Textarea
          id="message"
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={5000}
          required
          rows={5}
          enterKeyHint="send"
          placeholder={labels.messagePlaceholder}
        />
      </div>

      {state.status === 'error' && state.message && (
        <p
          role="alert"
          aria-live="polite"
          className="text-destructive flex items-center gap-2 text-sm"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{state.message}</span>
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="rounded-full"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {labels.sending}
          </>
        ) : (
          <>
            <Send className="size-4" aria-hidden="true" />
            {labels.send}
          </>
        )}
      </Button>
    </form>
  );
}

export function ContactForm({
  locale,
  labels,
}: {
  locale: Locale;
  labels: ContactFormLabels;
}) {
  const [resetKey, setResetKey] = useState(0);
  return (
    <ContactFormInner
      key={resetKey}
      locale={locale}
      labels={labels}
      onReset={() => setResetKey((k) => k + 1)}
    />
  );
}
