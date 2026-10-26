import { Badge } from '@/app/components/Badge';
import type { InventoryAction } from '../api/inventory.api';

const actions = {
  IMPORT: { label: 'Import', variant: 'success' },
  EXPORT: { label: 'Export', variant: 'pending' },
  ADJUST: { label: 'Adjust', variant: 'warning' },
  DAMAGE: { label: 'Damage', variant: 'error' },
  RETURN: { label: 'Return', variant: 'accent' },
} as const;

export function InventoryActionBadge({ action }: { action: InventoryAction }) {
  const style = actions[action];
  return <Badge variant={style?.variant ?? 'secondary'}>{style?.label ?? action}</Badge>;
}
