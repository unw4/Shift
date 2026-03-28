// ══════════════════════════════════════════════════════════════════════════════
//  whatsapp.ts — Meta WhatsApp Cloud API notification helper
//
//  Required env vars:
//    WHATSAPP_PHONE_NUMBER_ID — from Meta Developer dashboard (WhatsApp → API Setup)
//    WA_ACCESS_TOKEN          — permanent System User token or temporary token
//    WA_RECIPIENT_PHONE       — E.164 format, e.g. 905321234567 (no + prefix)
// ══════════════════════════════════════════════════════════════════════════════

const WA_API_VERSION = 'v19.0';

interface SendResult {
  ok:      boolean;
  messageId?: string;
  error?:  string;
}

/**
 * Sends a plain-text WhatsApp message via Meta Cloud API.
 * Silently skips (returns ok:true) if env vars are not configured,
 * so the agent keeps running without notifications enabled.
 */
export async function sendWhatsApp(text: string): Promise<SendResult> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken   = process.env.WA_ACCESS_TOKEN;
  const recipient     = process.env.WA_RECIPIENT_PHONE;

  if (!phoneNumberId || !accessToken || !recipient) {
    return { ok: true }; // notifications not configured — silently skip
  }

  const url = `https://graph.facebook.com/${WA_API_VERSION}/${phoneNumberId}/messages`;

  try {
    const res = await fetch(url, {
      method:  'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to:   recipient,
        type: 'text',
        text: { body: text },
      }),
    });

    const json = await res.json() as { messages?: { id: string }[]; error?: { message: string } };

    if (!res.ok) {
      return { ok: false, error: json.error?.message ?? `HTTP ${res.status}` };
    }

    return { ok: true, messageId: json.messages?.[0]?.id };

  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Builds a nicely formatted fee-update notification message.
 */
export function buildFeeUpdateMessage(params: {
  oldFee:    string;
  newFee:    string;
  label:     string;
  txHash:    string;
  blockNumber: bigint;
}): string {
  const { oldFee, newFee, label, txHash, blockNumber } = params;

  const emoji =
    label === 'LOW'    ? '😴' :
    label === 'MEDIUM' ? '🎵' :
    label === 'HIGH'   ? '🚨' : '📊';

  return [
    `${emoji} *Shift — Fee Updated*`,
    ``,
    `Regime:    *${label}*`,
    `Old fee:   ${oldFee}`,
    `New fee:   *${newFee}*`,
    `Block:     ${blockNumber}`,
    `Tx:        ${txHash.slice(0, 10)}…${txHash.slice(-8)}`,
    ``,
    `https://testnet.monadexplorer.com/tx/${txHash}`,
  ].join('\n');
}
