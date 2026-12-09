'use client';

import { useEffect, useState } from 'react';

import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';

export function ScrollToTop() {
  const t = useTranslations('nav');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href="#top"
          aria-label={t('backToTop')}
          title={t('backToTop')}
          initial={{ opacity: 0, scale: 0.6, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 12 }}
          transition={{ duration: 0.2 }}
          whileHover={{ y: -2 }}
          className="bg-brand text-brand-foreground focus-visible:ring-ring focus-visible:ring-offset-background fixed right-5 bottom-5 z-40 grid size-11 place-items-center rounded-full shadow-lg shadow-black/20 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 md:right-7 md:bottom-6"
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </motion.a>
      )}
    </AnimatePresence>
  );
}
