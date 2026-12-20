import { useEffect, useRef } from 'react';

/** A lime cursor that copies the real one, reflected across the middle of the window. Mouse only. */
export function MirrorCursor() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const arrow = ref.current!;
    const hide = () => {
      arrow.style.opacity = '0';
    };
    // Styles are set directly because re-rendering React on every mouse move would lag.
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return hide();
      arrow.style.opacity = '1';
      arrow.style.transform = `translate(${window.innerWidth - event.clientX}px, ${event.clientY}px) scaleX(-1)`;
    };
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', hide);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', hide);
    };
  }, []);
  return (
    <svg
      ref={ref}
      data-testid="mirror-cursor"
      aria-hidden="true"
      width="20"
      height="26"
      viewBox="0 0 20 26"
      className="pointer-events-none fixed top-0 left-0 z-50 origin-top-left overflow-visible opacity-0 drop-shadow-[0_0_10px_rgb(182_242_61/0.55)] transition-opacity duration-200"
    >
      <path d="M0 0v18.5l4.6-4.3 3 7 3.4-1.5-3-6.8h6.3z" fill="#B6F23D" stroke="#0B0D0C" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
