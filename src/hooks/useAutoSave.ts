import { useEffect, useRef } from 'react';
import { useDocStore } from '../store/useDocStore';

export function useAutoSave(activeDocId: string | null, content: string | undefined) {
  const saveStatus = useDocStore((s) => s.saveStatus);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeDocId || saveStatus !== 'unsaved') return;

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      void saveDocumentNow(activeDocId);
    }, 2000);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [activeDocId, content, saveStatus, saveDocumentNow]);
}
