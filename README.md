# Shift

AI-powered dynamic fee hook for Balancer V3 on Monad Testnet.

Every 5 minutes the agent pulls live market data, classifies volatility, and updates the on-chain swap fee to protect LPs from impermanent loss — while also trading its own portfolio autonomously.

---

## How it works

```
CoinGecko → Volatility Analysis → Fee Decision → On-chain Update → WhatsApp Alert
                                                        ↓
                                               Portfolio Trade (Uniswap V3)
```

**Fee regimes**

| Regime | Fee | Condition |
|--------|-----|-----------|
| LOW | 0.01% | Low volume, stable price |
| MEDIUM | 1.00% | Normal market conditions |
| HIGH | 3.00% | High volatility, large price swings |

**Trading logic**

- HIGH vol → close position (reduce exposure)
- Dip + positive momentum → BUY
- Above MA + momentum fading → SELL
- Stop loss: -3% / Take profit: +2.5%

---

## Stack

| Layer | Tech |
|-------|------|
| Smart Contract | Solidity, Balancer V3 Hook |
| Agent | TypeScript, Viem, Claude AI |
| Chain | Monad Testnet |
| DEX | Uniswap V3 (SwapRouter02) |
| Market Data | CoinGecko API |
| Notifications | WhatsApp Cloud API |
| Frontend | Next.js 14, Wagmi, TailwindCSS |

---

## Project structure

```
Shift/
├── contracts/          # Solidity — Shift_Hook.sol (Balancer V3 Hook)
├── agent/              # TypeScript agent
│   └── src/
│       ├── agent.ts        # Main loop
│       ├── marketData.ts   # CoinGecko + volatility analysis
│       ├── trader.ts       # Trading signals + position management
│       ├── dex.ts          # Uniswap V3 swap execution
│       ├── whatsapp.ts     # Notification helper
│       └── config.ts       # Fee + trading config
└── frontend/           # Next.js dashboard
```

---

## Getting started

### 1. Contracts

```bash
cd contracts
forge install
forge build
forge test
forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast
```

### 2. Agent

```bash
cd agent
cp .env.example .env
# Fill in .env (see below)
npm install
npm run dev
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
# Set NEXT_PUBLIC_HOOK_ADDRESS
npm install
npm run dev
```

---

## Environment variables

```env
# Agent
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
HOOK_ADDRESS=0x...
AI_AGENT_PRIVATE_KEY=0x...
ANTHROPIC_API_KEY=sk-ant-...
POLL_INTERVAL_MS=300000

# WhatsApp (optional)
WHATSAPP_PHONE_NUMBER_ID=...
WA_ACCESS_TOKEN=...
WA_RECIPIENT_PHONE=...

# Trading (optional)
DEX_ROUTER_ADDRESS=0x...
WMON_ADDRESS=0x...
USDC_ADDRESS=0x...

# Frontend
NEXT_PUBLIC_HOOK_ADDRESS=0x...
```

---

## Deployed contracts

| Contract | Address |
|----------|---------|
| Shift_Hook | `0x01C607EeB6883448CfDb580c96b2a5A83470571b` |

Network: Monad Testnet (Chain ID: 10143)
Explorer: https://testnet.monadexplorer.com

---

Built with [Balancer V3](https://balancer.fi) · [Monad](https://monad.xyz) · [Claude AI](https://anthropic.com)
