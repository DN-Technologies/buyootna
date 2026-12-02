/**
 * Who an invoice is for (Figma 11057-13559 / 11064-14357): someone in
 * «قائمة العملاء», an app user the company dealt with (not in the list),
 * or a client outside the app typed in «اضافة عميل خارجي».
 */
export type InvoiceClient =
  | {
      kind: 'list';
      clientId: string;
      identityId: string | null;
      name: string;
      avatarUrl: string | null;
      isExternal: boolean;
      phone: string | null;
      email: string | null;
      lastInvoiceAt: string | null;
    }
  | {
      kind: 'user';
      // Unknown only while an accepted request's client is looked up
      identityId: string | null;
      name: string;
      avatarUrl: string | null;
      lastInvoiceAt: string | null;
    }
  | {
      kind: 'external';
      name: string;
      phone?: string;
      email?: string;
      saveToClients: boolean;
    };

/** A client outside the app (typed, or saved as one): gets email / SMS. */
export const isOutsideClient = (c: InvoiceClient | null) =>
  !!c && (c.kind === 'external' || (c.kind === 'list' && c.isExternal));

export const contactOf = (c: InvoiceClient | null) =>
  !c || c.kind === 'user'
    ? { phone: null, email: null }
    : { phone: c.phone ?? null, email: c.email ?? null };
