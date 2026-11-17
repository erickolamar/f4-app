import React, { useEffect, useRef } from 'react';
export default function JyoFrame({ children }: { children: React.ReactNode }) {
 const ref = useRef<HTMLDivElement>(null);
 useEffect(() => {
  const viewport = window.visualViewport;
  const resize = () => { if (ref.current && (!viewport || viewport.scale === 1)) {
   ref.current.style.height = viewport ? viewport.height + 'px' : '100dvh';
   ref.current.style.top = viewport ? viewport.offsetTop + 'px' : '0';
   document.documentElement.style.setProperty('--f4-visual-height', viewport ? viewport.height + 'px' : '100dvh');
   document.documentElement.style.setProperty('--f4-visual-top', viewport ? viewport.offsetTop + 'px' : '0px');
  }};
  resize(); viewport?.addEventListener('resize', resize); viewport?.addEventListener('scroll', resize);
  window.addEventListener('resize', resize);
  return () => { viewport?.removeEventListener('resize', resize); viewport?.removeEventListener('scroll', resize); window.removeEventListener('resize', resize); };
 }, []);
 return <div ref={ref} className="jyo book-reader f4-immersive" data-f4-shell>{children}</div>;
}
