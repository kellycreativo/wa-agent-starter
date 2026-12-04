import type { NormalizedMessage } from '../types.js';

/**
 * Traduce el webhook de WhatsApp Cloud API a mensajes normalizados. Módulo puro
 * (sin env ni red) para poder testearlo con payloads reales.
 *
 * Los stickers llegan sin texto. Para incluirlos en el mismo turno que los
 * mensajes que los acompañan, indicamos al agente que el cliente envió un sticker.
 */
export function parseInbound(payload: unknown): NormalizedMessage[] {
  const out: NormalizedMessage[] = [];
  const body = payload as { entry?: Array<{ changes?: Array<{ value?: CloudValue }> }> };

  for (const entry of body?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value;
      if (!value) continue;

      const nameByWaId = new Map<string, string | null>();
      for (const c of value.contacts ?? []) {
        if (c?.wa_id) nameByWaId.set(c.wa_id, c?.profile?.name ?? null);
      }

      for (const msg of value.messages ?? []) {
        if (!msg?.from) continue;
        let text = '';
        if (msg.type === 'text') {
          text = msg.text?.body ?? '';
        } else if (msg.type === 'sticker') {
          text = '[El cliente envió un sticker de WhatsApp sin texto.]';
        }
        out.push({
          externalContactId: msg.from,
          externalMessageId: msg.id ?? null,
          text,
          phone: msg.from,
          name: nameByWaId.get(msg.from) ?? null,
          isInbound: true,
          metadata: { type: msg.type },
        });
      }
    }
  }

  return out;
}

interface CloudValue {
  contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
  messages?: Array<{ from?: string; id?: string; type?: string; text?: { body?: string } }>;
}
