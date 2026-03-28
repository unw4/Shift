'use client';

import { WagmiProvider }       from 'wagmi';
import { QueryClient,
         QueryClientProvider } from '@tanstack/react-query';
import { wagmiConfig }         from '@/lib/wagmiConfig';
import { useRef }              from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClientRef = useRef<QueryClient>();
  if (!queryClientRef.current) {
    queryClientRef.current = new QueryClient({
      defaultOptions: {
        queries: { staleTime: 4_000, retry: 1 },
      },
    });
  }

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClientRef.current}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
