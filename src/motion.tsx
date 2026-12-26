import { useLayoutEffect, useRef, type RefObject } from 'react';

const EASE = 'cubic-bezier(.2,.7,.2,1)';

/** Плавное исчезновение: при удалении элемента на его месте на миг остаётся копия. */
export function useExit(ref: RefObject<HTMLElement>, shift = 'translateY(24px)', onlyFixedParent = false) {
  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      const source = onlyFixedParent ? node?.parentElement : node;
      if (!node || !source || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (onlyFixedParent && getComputedStyle(source).position !== 'fixed') return;
      const box = source.getBoundingClientRect();
      const scrolls = Array.from(source.querySelectorAll('*'), (el) => el.scrollTop);
      const ghost = source.cloneNode(true) as HTMLElement;
      const parent = source.parentElement;
      queueMicrotask(() => {
        if (node.isConnected || !parent) return;
        // карточки закрепляем на прежнем месте, окна уже имеют fixed
        if (!ghost.classList.contains('fixed') && !onlyFixedParent) {
          Object.assign(ghost.style, { position: 'fixed', margin: '0', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        }
        if (onlyFixedParent) Object.assign(ghost.style, { position: 'fixed', left: '0', right: '0', top: `${box.top}px`, height: `${box.height}px`, zIndex: '40' });
        ghost.style.pointerEvents = 'none';
        ghost.setAttribute('aria-hidden', 'true');
        document.body.appendChild(ghost);
        ghost.querySelectorAll('*').forEach((el, i) => { el.scrollTop = scrolls[i] ?? 0; });
        const opts: KeyframeAnimationOptions = { duration: 260, easing: EASE, fill: 'forwards' };
        const panel = ghost.getAttribute('role') === 'dialog' ? (ghost.lastElementChild as HTMLElement) : null;
        panel?.animate([{ transform: 'none' }, { transform: shift }], opts);
        ghost.animate(
          [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: panel ? 'none' : shift }], opts,
        ).onfinish = () => ghost.remove();
      });
    };
  }, [ref, shift, onlyFixedParent]);
}

export function useExitRef<T extends HTMLElement>(shift?: string) {
  const ref = useRef<T>(null);
  useExit(ref, shift);
  return ref;
}
