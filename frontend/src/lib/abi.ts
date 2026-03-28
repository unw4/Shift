export const SHIFT_AMM_HOOK_ABI = [
  // ── Events ─────────────────────────────────────────────────────────────────
  {
    type:   'event',
    name:   'FeeUpdated',
    inputs: [
      { name: 'oldFee',          type: 'uint256', indexed: true  },
      { name: 'newFee',          type: 'uint256', indexed: true  },
      { name: 'volatilityLabel', type: 'string',  indexed: false },
      { name: 'timestamp',       type: 'uint256', indexed: false },
    ],
  },
  {
    type:   'event',
    name:   'PoolRegistered',
    inputs: [
      { name: 'pool',    type: 'address', indexed: true },
      { name: 'factory', type: 'address', indexed: true },
    ],
  },
  {
    type:   'event',
    name:   'AIAgentUpdated',
    inputs: [
      { name: 'oldAgent', type: 'address', indexed: true },
      { name: 'newAgent', type: 'address', indexed: true },
    ],
  },
  {
    type:   'event',
    name:   'HookPaused',
    inputs: [{ name: 'isPaused', type: 'bool', indexed: false }],
  },
  // ── Read functions ──────────────────────────────────────────────────────────
  {
    type: 'function', name: 'currentFee',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'MIN_FEE',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'MAX_FEE',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function', name: 'aiAgent',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'owner',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function', name: 'paused',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function', name: 'totalUpdates',
    stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'uint256' }],
  },
] as const;
