import { ReactNode, createContext, useContext, useEffect } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { useUIStore } from '@/store/uiStore';

const ToastContext = createContext<{ show: (m: string, s?: 'success' | 'info' | 'warning' | 'error') => void } | null>(null);

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToastContext must be used within ToastProvider');
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const toasts = useUIStore((s) => s.toasts);
  const removeToast = useUIStore((s) => s.removeToast);
  const showToast = useUIStore((s) => s.showToast);

  // 监听全局 sanguo-toast 事件，便于非组件代码触发 toast
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ message: string; severity?: 'success' | 'info' | 'warning' | 'error' }>).detail;
      if (detail?.message) {
        showToast(detail.message, detail.severity ?? 'info');
      }
    };
    window.addEventListener('sanguo-toast', handler);
    return () => window.removeEventListener('sanguo-toast', handler);
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ show: showToast }}>
      {children}
      {toasts.map((t, idx) => (
        <Snackbar
          key={t.id}
          open
          autoHideDuration={t.duration ?? 3000}
          onClose={() => removeToast(t.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          sx={{ top: `${16 + idx * 60}px !important` }}
        >
          <Alert severity={t.severity} variant="filled" onClose={() => removeToast(t.id)} sx={{ minWidth: 240 }}>
            {t.message}
          </Alert>
        </Snackbar>
      ))}
    </ToastContext.Provider>
  );
}
