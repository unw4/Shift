'use client';

import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from 'wagmi';
import { monadTestnet } from '@/lib/wagmiConfig';
import { useState }     from 'react';
export function Header() {
  const { address, isConnected }  = useAccount();
  const { connectors, connect }   = useConnect();
  const { disconnect }            = useDisconnect();
  const chainId                   = useChainId();
  const { switchChain }           = useSwitchChain();
  const [showDrop, setShowDrop]   = useState(false);

  const isWrongNetwork = isConnected && chainId !== monadTestnet.id;
  const shortAddr = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;

  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between">

        {/* Branding */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="sword-shimmer text-lg font-semibold tracking-wide">
              Shift
            </h1>
            <p className="text-[11px] text-text-muted tracking-[0.06em] mt-0.5">
              Dynamic Fee Hook · Monad
            </p>
          </div>
        </div>

        {/* Wallet controls */}
        <div className="flex items-center gap-3">

          {isWrongNetwork && (
            <button
              className="badge border-status-down text-status-down hover:bg-status-down/10 cursor-pointer transition-colors"
              onClick={() => switchChain({ chainId: monadTestnet.id })}
            >
              Wrong Network
            </button>
          )}

          {isConnected ? (
            <div className="flex items-center gap-2">
              <span className="badge border-status-up/40 text-status-up">
                <span className="inline-block w-1.5 h-1.5 bg-status-up mr-1.5 animate-blink" />
                {shortAddr(address!)}
              </span>
              <button className="btn" onClick={() => disconnect()}>
                Disconnect
              </button>
            </div>
          ) : (
            <div className="relative">
              <button className="btn-accent" onClick={() => setShowDrop(!showDrop)}>
                Connect Wallet
              </button>

              {showDrop && (
                <div className="absolute right-0 top-full mt-1 border border-border-mid bg-surface-raised z-50 min-w-[180px] animate-fade-in">
                  {connectors.map((c) => (
                    <button
                      key={c.uid}
                      className="block w-full text-left px-4 py-3 text-[11px] font-medium tracking-[0.04em]
                                 text-text-secondary border-b border-border-subtle last:border-b-0
                                 hover:bg-surface-hover hover:text-text-primary transition-colors"
                      onClick={() => { connect({ connector: c }); setShowDrop(false); }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
