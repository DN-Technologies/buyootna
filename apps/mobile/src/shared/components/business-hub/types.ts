// A figure in «اليوم»: never a made-up one. Loading or failed, it says so
export interface HubNumber {
  key: string;
  label: string;
  status: 'loading' | 'error' | 'ready';
  // Ready without one: `emptyLabel` says why (no live story)
  value?: number;
  emptyLabel?: string;
  retry?: () => void;
}
