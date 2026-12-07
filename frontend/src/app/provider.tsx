import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { Toaster } from 'sonner';
import { ApiError, hasSession } from '@/shared/api/client';
import { TooltipProvider } from '@/shared/ui/tooltip';

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      // Обновить токен не удалось — сессия закончилась.
      if (error instanceof ApiError && error.status === 401 && !hasSession()) window.location.assign('/login');
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Повтор имеет смысл только при сбое сети или сервера, а не при 403/404.
      retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});

export function AppProvider({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>
    <TooltipProvider>{children}</TooltipProvider>
    <Toaster position="bottom-right" toastOptions={{
      style: { background: 'var(--popover)', color: 'var(--popover-foreground)', borderColor: 'var(--border)' },
    }} />
  </QueryClientProvider>;
}
