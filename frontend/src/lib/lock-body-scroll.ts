export function lockBodyScroll() {
  const { body } = document;
  const previousOverflow = body.style.overflow;
  const previousPadding = body.style.paddingRight;
  const marker = document.querySelector('header') ?? body;
  const rightBefore = marker.getBoundingClientRect().right;

  body.style.overflow = 'hidden';

  const shift = marker.getBoundingClientRect().right - rightBefore;
  if (Math.abs(shift) > 0.5) {
    const currentPadding = Number.parseFloat(getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${Math.max(0, currentPadding + shift)}px`;
  }

  return () => {
    body.style.overflow = previousOverflow;
    body.style.paddingRight = previousPadding;
  };
}
