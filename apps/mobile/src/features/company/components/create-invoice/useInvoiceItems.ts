import { useMemo, useState } from 'react';

import type { InvoiceItem } from '@/features/company/components/invoice/InvoiceItemsStep';

/** Step 2, «بنود الفاتورة»: the items, the discount and the totals. */
export function useInvoiceItems() {
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [discount, setDiscount] = useState(0);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items],
  );
  // Never more than the items
  const appliedDiscount = Math.min(discount, subtotal);

  return {
    items,
    addItem: (item: InvoiceItem) => setItems((prev) => [...prev, item]),
    removeItem: (index: number) => setItems((prev) => prev.filter((_, i) => i !== index)),
    applyDiscount: setDiscount,
    subtotal,
    appliedDiscount,
    total: subtotal - appliedDiscount,
    reset: () => {
      setItems([]);
      setDiscount(0);
    },
  };
}
