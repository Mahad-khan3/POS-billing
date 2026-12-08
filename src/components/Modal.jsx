import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Box, X } from 'lucide-react';
import gsap from 'gsap';

const ModalCloseContext = createContext(null);

export function useModalClose() {
  return useContext(ModalCloseContext);
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Modal({ title, subtitle, icon: Icon, onClose, children, wide = false, size, hideSubtitle = false, noPadding = false }) {
  const overlayRef = useRef(null);
  const panelRef = useRef(null);
  const headerRef = useRef(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const reduced = prefersReducedMotion();

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    if (reduced || !panelRef.current || !overlayRef.current) {
      onCloseRef.current?.();
      return;
    }

    gsap.to(panelRef.current, {
      opacity: 0,
      scale: 0.96,
      duration: 0.18,
      ease: 'power2.in',
    });
    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.18,
      ease: 'power1.in',
      onComplete: () => onCloseRef.current?.(),
    });
  }, [reduced]);

  useLayoutEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);

    let ctx;

    if (!reduced) {
      ctx = gsap.context(() => {
        gsap.fromTo(
          overlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: 'power1.out' }
        );
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' }
        );
      });
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      ctx?.revert();
    };
  }, [reduced, requestClose]);

  const contextValue = useMemo(() => ({ requestClose }), [requestClose]);
  const maxWidth =
    size === 'xl'
      ? 'max-w-[860px]'
      : size === 'lg'
        ? 'max-w-3xl'
        : wide
          ? 'max-w-3xl'
          : 'max-w-xl';
  const HeaderIcon = Icon || Box;

  return (
    <ModalCloseContext.Provider value={contextValue}>
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
        <div
          ref={overlayRef}
          aria-hidden="true"
          className="fixed inset-0 bg-[rgba(0,0,0,0.55)] backdrop-blur-[3px]"
          onClick={requestClose}
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          className={`relative my-auto flex max-h-[calc(100vh-2rem)] w-full ${maxWidth} flex-col overflow-hidden rounded-[16px] border-2 border-[#7F1230] bg-white shadow-[0_24px_70px_rgba(26,26,26,0.28)]`}
          style={{ maxWidth: size === 'xl' ? 'min(860px, 95vw)' : undefined }}
        >
          <div
            ref={headerRef}
            className="flex h-[48px] shrink-0 items-center justify-between gap-4 bg-gradient-to-r from-[#5E0B1F] to-[#7F1230] px-4"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <HeaderIcon size={22} strokeWidth={2.2} className="shrink-0 text-white" />
              <div className="min-w-0">
                <h2 className="truncate text-[18px] font-bold leading-tight text-white">{title}</h2>
                {!hideSubtitle && subtitle && <p className="mt-0.5 truncate text-[11px] text-white/75">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/15"
              onClick={requestClose}
            >
              <X size={20} strokeWidth={2.2} />
            </button>
          </div>
          <div className={`min-h-0 flex-1 overflow-y-auto ${noPadding ? '' : 'p-4'}`}>{children}</div>
        </div>
      </div>
    </ModalCloseContext.Provider>
  );
}
