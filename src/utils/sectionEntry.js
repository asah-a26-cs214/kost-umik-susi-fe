// Satu IntersectionObserver per halaman untuk animasi masuk bagian di bawah lipatan layar.
// Elemen yang sudah terlihat, dituju jangkar (:target), atau difokus (:focus-within) langsung diam.
export function watchSectionEntries() {
  if (typeof IntersectionObserver === 'undefined' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const motion = window.matchMedia('screen and (prefers-reduced-motion: no-preference)');
  if (!motion.matches) return () => {};

  const sections = document.querySelectorAll('[data-motion-section=""]');
  if (!sections.length) return () => {};

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
      if (!isIntersecting && boundingClientRect.top >= (rootBounds?.bottom ?? window.innerHeight)) {
        target.dataset.motionSection = 'below';
        continue;
      }
      observer.unobserve(target);
      const enter =
        isIntersecting &&
        motion.matches &&
        target.dataset.motionSection === 'below' &&
        !target.matches(':target, :focus-within');
      target.dataset.motionSection = enter ? 'entered' : 'seen';
    }
  });

  function stop() {
    observer.disconnect();
    motion.removeEventListener('change', stop);
    for (const section of sections) {
      if (section.dataset.motionSection === 'entered') section.dataset.motionSection = 'seen';
      if (section.dataset.motionSection === 'below') section.dataset.motionSection = '';
    }
  }

  for (const section of sections) observer.observe(section);
  motion.addEventListener('change', stop);
  return stop;
}
