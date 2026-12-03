import { useEffect, useRef } from 'react';
import { useDocStore } from '../store/useDocStore';

export function useAutoSave(activeDocId: string | null, content: string | undefined) {
  const saveStatus = useDocStore((s) => s.saveStatus);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const autosaveIntervalSec = useDocStore((s) => s.settings.autosaveIntervalSec);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeDocId || saveStatus !== 'unsaved') return;

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    const delayMs = Math.max(1000, (autosaveIntervalSec || 2) * 1000);
    timerRef.current = window.setTimeout(() => {
      void saveDocumentNow(activeDocId);
    }, delayMs);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [activeDocId, content, saveStatus, saveDocumentNow, autosaveIntervalSec]);
}
