export const ACTIVE_ORDER_STORAGE_KEY = 'orteca_active_order_v1';
export const BAG_ITEMS_STORAGE_KEY = 'orteca_bag_v1';
export const CHECKOUT_DRAFT_STORAGE_KEY = 'orteca_checkout_draft_v1';
export const DIRECT_PREORDER_STORAGE_KEY = 'orteca_direct_preorder_v1';

export interface SavedDirectPreOrder {
  productId: string;
  sizeLabel: string;
  teeType?: string;
  quantity: number;
}

export interface SavedActiveOrderRef {
  orderCode: string;
  contact: string;
  savedAt: string;
}

export interface SavedBagEntry {
  productId: string;
  sizeLabel: string;
  orderType: 'PURCHASE' | 'PRE-ORDER';
  quantity: number;
}

export interface CheckoutFormDraft {
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
  shippingProvince: string;
  shippingCity: string;
  selectedZoneId: string;
  customerNote: string;
}

function canUseLocalStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

export function readSavedActiveOrder(): SavedActiveOrderRef | null {
  if (!canUseLocalStorage()) return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedActiveOrderRef> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const orderCode =
      typeof parsed.orderCode === 'string'
        ? parsed.orderCode.trim().toUpperCase()
        : '';
    const contact =
      typeof parsed.contact === 'string' ? parsed.contact.trim() : '';
    const savedAt =
      typeof parsed.savedAt === 'string' ? parsed.savedAt : '';

    if (!orderCode || !contact) return null;
    return { orderCode, contact, savedAt };
  } catch {
    return null;
  }
}

export function writeSavedActiveOrder(
  orderCode: string,
  contact: string
): void {
  if (!canUseLocalStorage()) return;
  const cleanCode = orderCode.trim().toUpperCase();
  const cleanContact = contact.trim();
  if (!cleanCode || !cleanContact) {
    clearSavedActiveOrder();
    return;
  }

  try {
    const payload: SavedActiveOrderRef = {
      orderCode: cleanCode,
      contact: cleanContact,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      ACTIVE_ORDER_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private browsing write failures
  }
}

export function clearSavedActiveOrder(): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readSavedBagEntries(): SavedBagEntry[] {
  if (!canUseLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(BAG_ITEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const validEntries: SavedBagEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<SavedBagEntry>;
      const productId =
        typeof candidate.productId === 'string'
          ? candidate.productId.trim()
          : '';
      const sizeLabel =
        typeof candidate.sizeLabel === 'string'
          ? candidate.sizeLabel.trim()
          : '';
      const orderType =
        candidate.orderType === 'PURCHASE' ? 'PURCHASE' : 'PRE-ORDER';
      const quantity = Math.floor(Number(candidate.quantity));

      if (
        !productId ||
        !sizeLabel ||
        !Number.isFinite(quantity) ||
        quantity < 1
      ) {
        continue;
      }

      validEntries.push({
        productId,
        sizeLabel,
        orderType,
        quantity: Math.min(99, quantity),
      });
    }

    return validEntries;
  } catch {
    return [];
  }
}

export function writeSavedBagEntries(entries: SavedBagEntry[]): void {
  if (!canUseLocalStorage()) return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(BAG_ITEMS_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BAG_ITEMS_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedBagEntries(): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(BAG_ITEMS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readCheckoutDraft(): CheckoutFormDraft | null {
  if (!canUseLocalStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CHECKOUT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutFormDraft> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      customerName:
        typeof parsed.customerName === 'string' ? parsed.customerName : '',
      customerEmail:
        typeof parsed.customerEmail === 'string' ? parsed.customerEmail : '',
      customerWhatsapp:
        typeof parsed.customerWhatsapp === 'string'
          ? parsed.customerWhatsapp
          : '',
      shippingAddress:
        typeof parsed.shippingAddress === 'string'
          ? parsed.shippingAddress
          : '',
      shippingProvince:
        typeof parsed.shippingProvince === 'string'
          ? parsed.shippingProvince
          : '',
      shippingCity:
        typeof parsed.shippingCity === 'string' ? parsed.shippingCity : '',
      selectedZoneId:
        typeof parsed.selectedZoneId === 'string' ? parsed.selectedZoneId : '',
      customerNote:
        typeof parsed.customerNote === 'string' ? parsed.customerNote : '',
    };
  } catch {
    return null;
  }
}

export function writeCheckoutDraft(draft: CheckoutFormDraft): void {
  if (!canUseLocalStorage()) return;
  const hasAnyValue =
    Boolean(draft.customerName) ||
    Boolean(draft.customerEmail) ||
    Boolean(draft.customerWhatsapp) ||
    Boolean(draft.shippingAddress) ||
    Boolean(draft.shippingProvince) ||
    Boolean(draft.shippingCity) ||
    Boolean(draft.customerNote) ||
    Boolean(draft.selectedZoneId);

  try {
    if (!hasAnyValue) {
      window.localStorage.removeItem(CHECKOUT_DRAFT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      CHECKOUT_DRAFT_STORAGE_KEY,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearCheckoutDraft(): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(CHECKOUT_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readDirectPreOrder(): SavedDirectPreOrder | null {
  if (!canUseLocalStorage()) return null;
  try {
    const raw = window.localStorage.getItem(DIRECT_PREORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDirectPreOrder> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const productId =
      typeof parsed.productId === 'string' ? parsed.productId.trim() : '';
    const sizeLabel =
      typeof parsed.sizeLabel === 'string' ? parsed.sizeLabel.trim() : '';
    const teeType =
      typeof parsed.teeType === 'string' && parsed.teeType.trim()
        ? parsed.teeType.trim()
        : undefined;
    const qtyRaw = Number(parsed.quantity);
    const quantity = Number.isInteger(qtyRaw)
      ? Math.min(20, Math.max(1, qtyRaw))
      : 1;

    if (!productId || !sizeLabel) return null;
    return { productId, sizeLabel, ...(teeType ? { teeType } : {}), quantity };
  } catch {
    return null;
  }
}

export function writeDirectPreOrder(entry: SavedDirectPreOrder | null): void {
  if (!canUseLocalStorage()) return;
  try {
    if (!entry || !entry.productId.trim() || !entry.sizeLabel.trim()) {
      window.localStorage.removeItem(DIRECT_PREORDER_STORAGE_KEY);
      return;
    }
    const cleanTeeType = entry.teeType?.trim();
    window.localStorage.setItem(
      DIRECT_PREORDER_STORAGE_KEY,
      JSON.stringify({
        productId: entry.productId.trim(),
        sizeLabel: entry.sizeLabel.trim(),
        ...(cleanTeeType ? { teeType: cleanTeeType } : {}),
        quantity: Math.min(20, Math.max(1, Math.round(entry.quantity || 1))),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearDirectPreOrder(): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(DIRECT_PREORDER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readOrderCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const param = new URLSearchParams(window.location.search).get('order');
    if (!param) return null;
    const clean = param.trim().toUpperCase();
    if (!/^ORT-[A-Z0-9-]{4,40}$/.test(clean)) return null;
    return clean;
  } catch {
    return null;
  }
}

export function syncOrderCodeInUrl(orderCode: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    const current = url.searchParams.get('order');
    const next = orderCode ? orderCode.trim().toUpperCase() : null;

    if ((current ?? null) === next) return;

    if (next) {
      url.searchParams.set('order', next);
    } else {
      url.searchParams.delete('order');
    }

    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    // Ignore URL history errors
  }
}
