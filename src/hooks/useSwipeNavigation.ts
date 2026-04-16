import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const NAV_PAGES = ['/budget', '/savings', '/transactions', '/incoming', '/outgoing'];

export function useSwipeNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const EDGE_THRESHOLD = 40; // px from edge
  const SWIPE_MIN = 80;

  useEffect(() => {
    const currentIdx = NAV_PAGES.indexOf(location.pathname);
    if (currentIdx === -1) return;

    const handleTouchStart = (e: TouchEvent) => {
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const w = window.innerWidth;
      if (x < EDGE_THRESHOLD || x > w - EDGE_THRESHOLD) {
        touchStart.current = { x, y };
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStart.current) return;
      const dx = e.changedTouches[0].clientX - touchStart.current.x;
      const dy = Math.abs(e.changedTouches[0].clientY - touchStart.current.y);
      touchStart.current = null;

      if (Math.abs(dx) < SWIPE_MIN || dy > Math.abs(dx)) return;

      if (dx > 0 && currentIdx > 0) {
        navigate(NAV_PAGES[currentIdx - 1]);
      } else if (dx < 0 && currentIdx < NAV_PAGES.length - 1) {
        navigate(NAV_PAGES[currentIdx + 1]);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [location.pathname, navigate]);
}
