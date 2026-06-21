import { useUIStore } from '@/store/uiStore';

export function useToast() {
  const showToast = useUIStore((s) => s.showToast);
  return {
    success: (msg: string) => showToast(msg, 'success'),
    info: (msg: string) => showToast(msg, 'info'),
    warning: (msg: string) => showToast(msg, 'warning'),
    error: (msg: string) => showToast(msg, 'error'),
  };
}
