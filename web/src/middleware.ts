import { type NextRequest, NextResponse } from 'next/server';

import { defaultLocale, LOCALE_COOKIE, locales } from '@/i18n/config';
import { AI_BOT_PATTERN } from '@/lib/ai-bots';

const EXACT_LOCALE_RE = new RegExp(`^\\/(${locales.join('|')})$`);
const LOCALE_PREFIX_RE = new RegExp(`^\\/(${locales.join('|')})(?:\\/|$)`);

// Refuse AI crawlers and assistants at the edge, rewrite `/` internally to
// `/<locale>` for static SSG delivery, pass through exact `/<locale>` home
// routes, and forward every other document path to Next.js's native 404
// handler (`app/not-found.tsx`) with `x-locale` set and zero `NoFallbackError`.
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ua = request.headers.get('user-agent') ?? '';

  if (
    AI_BOT_PATTERN.test(ua) &&
    pathname !== '/robots.txt' &&
    !pathname.startsWith('/.well-known/')
  ) {
    return new NextResponse(
      'AI crawlers and assistants are not permitted on this site. See /robots.txt.\n',
      {
        status: 403,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'x-robots-tag': 'noindex, noai, noimageai',
        },
      },
    );
  }

  // Pass through exact static SSG locale home routes (`/en`, `/es`, `/fr`, `/hi`, `/pa`).
  if (EXACT_LOCALE_RE.test(pathname)) {
    return NextResponse.next();
  }

  // Validate NEXT_LOCALE cookie without pulling next-intl into Edge bundle.
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const preferredLocale =
    cookieLocale && (locales as readonly string[]).includes(cookieLocale)
      ? cookieLocale
      : defaultLocale;

  // Rewrite `/` internally to `/<locale>` (preserves query params like `?meadow=force`
  // and Server Action POST bodies while keeping browser URL cleanly at `/`).
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = `/${preferredLocale}`;
    return NextResponse.rewrite(url);
  }

  // Every other matched document path is a 404 (this is a single-page portfolio).
  // Resolve locale (explicit `/<locale>/...` prefix wins over cookie), attach
  // `x-locale` for `app/not-found.tsx`, and rewrite single-segment paths to a
  // 2-segment unmatched path so `[locale]/page.tsx` (`dynamicParams = false`)
  // never throws `NoFallbackError`.
  const prefixMatch = pathname.match(LOCALE_PREFIX_RE);
  const resolvedLocale = prefixMatch ? prefixMatch[1] : preferredLocale;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', resolvedLocale);

  if (pathname.indexOf('/', 1) === -1) {
    const url = request.nextUrl.clone();
    url.pathname = `/${resolvedLocale}/__not-found__`;
    return NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  // Match document routes only — zero Edge Middleware hits on Next internals,
  // Vercel analytics endpoints, `.well-known/*`, anchored metadata routes, or
  // static file extensions (which cover all 9 public media directories).
  matcher: [
    '/((?!_next/|_vercel/|\\.well-known/|robots\\.txt$|sitemap\\.xml$|opengraph-image\\.jpg$|twitter-image\\.jpg$|.*\\.(?:webp|avif|png|jpe?g|gif|svg|ico|woff2?|ttf|eot|css|js|mjs|map|json|txt|xml|webmanifest)$).*)',
  ],
};
