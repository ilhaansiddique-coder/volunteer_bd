'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 300);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!visible) return null;

  return (
    <button
      onClick={scrollTop}
      aria-label="Scroll to top"
      className="fixed bottom-20 md:bottom-20 right-5 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-[#062b1a]/85 text-white shadow-lg backdrop-blur-sm hover:bg-[#008e48] transition-colors"
    >
      <ArrowUp size={20} />
    </button>
  );
}
