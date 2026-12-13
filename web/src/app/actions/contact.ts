'use server';

import { headers } from 'next/headers';

import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Resend } from 'resend';

import { PROFILE } from '@/content/portfolio';
import { defaultLocale, locales, type Locale } from '@/i18n/config';

export type ContactValues = {
  name: string;
  email: string;
  message: string;
};

export type ContactState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  values?: ContactValues;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LEN = 120;
const MAX_EMAIL_LEN = 254;
const MAX_MESSAGE_LEN = 5000;

// Sliding-window in-memory per-IP rate limiter (5 attempts / 10 min).
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 5;
const RATE_MAX_KEYS = 10_000;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const cutoff = now - RATE_WINDOW_MS;
  const prev = ipHits.get(ip);
  const recent = prev ? prev.filter((ts) => ts > cutoff) : [];

  if (recent.length >= RATE_MAX_ATTEMPTS) {
    ipHits.set(ip, recent);
    return true;
  }

  recent.push(now);
  ipHits.set(ip, recent);

  if (ipHits.size > RATE_MAX_KEYS) {
    for (const [key, list] of ipHits) {
      const kept = list.filter((ts) => ts > cutoff);
      if (kept.length === 0) ipHits.delete(key);
      else ipHits.set(key, kept);
    }
  }
  return false;
}

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) {
      const first = forwarded.split(',')[0]?.trim();
      if (first) return first;
    }
    const real = h.get('x-real-ip')?.trim();
    if (real) return real;
  } catch {
    // Fallback when headers() is unavailable
  }
  return 'unknown';
}

export async function sendContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const rawLocale = String(formData.get('locale') || '');
  const locale: Locale = hasLocale(locales, rawLocale)
    ? rawLocale
    : defaultLocale;

  const rawName = String(formData.get('name') || '');
  const rawEmail = String(formData.get('email') || '');
  const rawMessage = String(formData.get('message') || '');
  const values: ContactValues = {
    name: rawName,
    email: rawEmail,
    message: rawMessage,
  };

  // Honeypot — bots fill hidden fields; humans don't.
  const company = String(formData.get('company') || '').trim();
  if (company) return { status: 'success' };

  const t = await getTranslations({
    locale,
    namespace: 'contact.form.errors',
  });

  // Rate limit per IP before validation/email work.
  const ip = await getClientIp();
  if (isRateLimited(ip, Date.now())) {
    return { status: 'error', message: t('rateLimited'), values };
  }

  const name = rawName.trim();
  const email = rawEmail.trim();
  const message = rawMessage.trim();

  if (!name || !email || !message) {
    return { status: 'error', message: t('required'), values };
  }
  if (
    name.length > MAX_NAME_LEN ||
    email.length > MAX_EMAIL_LEN ||
    message.length > MAX_MESSAGE_LEN
  ) {
    return { status: 'error', message: t('tooLong'), values };
  }

  // Strip CR/LF to neutralize email header injection attempts.
  const safeName = name.replace(/[\r\n]+/g, ' ').trim();
  const safeEmail = email.replace(/[\r\n]+/g, '').trim();

  if (!safeName || !EMAIL_RE.test(safeEmail)) {
    return { status: 'error', message: t('invalidEmail'), values };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { status: 'error', message: t('unconfigured'), values };
  }

  try {
    const resend = new Resend(apiKey);
    const from =
      process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>';
    const { error } = await resend.emails.send({
      from,
      to: [PROFILE.email],
      replyTo: safeEmail,
      subject: `Portfolio contact from ${safeName}`,
      text: `Name: ${safeName}\nEmail: ${safeEmail}\n\n${message}`,
    });
    if (error) throw new Error(error.message);
    return { status: 'success' };
  } catch {
    return { status: 'error', message: t('failed'), values };
  }
}
