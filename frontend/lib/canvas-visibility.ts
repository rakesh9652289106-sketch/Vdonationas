/**
 * Observes whether a 3D canvas container is visible in the viewport AND
 * the browser tab is active. Pauses off-screen/hidden WebGL render loops to
 * prevent GPU contention and UI lag.
 */
export function observeCanvasVisibility(
  element: HTMLElement,
  onVisibilityChange: (visible: boolean) => void
): () => void {
  let isIntersecting = true;
  let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;

  const notify = () => {
    onVisibilityChange(isIntersecting && isTabVisible);
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isIntersecting = entry.isIntersecting;
        }
        notify();
      },
      { rootMargin: '120px' }
    );
    observer.observe(element);
  }

  const handleVisibilityChange = () => {
    isTabVisible = !document.hidden;
    notify();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return () => {
    if (observer) observer.disconnect();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}
