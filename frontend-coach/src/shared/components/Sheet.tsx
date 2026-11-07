import { useEffect, useId, useRef, type PropsWithChildren } from 'react';
import { X } from 'lucide-react';

export function Sheet({ title, onClose, children, full = false }: PropsWithChildren<{ title: string; onClose: () => void; full?: boolean }>) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} className={`mobile-sheet ${full ? 'mobile-sheet-full' : ''}`} aria-labelledby={headingId} onCancel={e => { e.preventDefault(); onClose(); }}>
    <header className="sheet-heading"><h2 id={headingId}>{title}</h2><button type="button" className="icon-button" aria-label="Close" title="Close" onClick={onClose}><X size={22} aria-hidden="true" /></button></header>
    <div className="sheet-content">{children}</div>
  </dialog>;
}
