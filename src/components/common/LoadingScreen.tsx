import { CircularProgress } from '@mui/material';

export function LoadingScreen({ message = '加载中...' }: { message?: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-sk-bg text-sk-text">
      <CircularProgress color="secondary" />
      <p className="mt-4 text-sk-muted">{message}</p>
    </div>
  );
}
