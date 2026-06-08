import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ManualOrderNumberField } from './ManualOrderFields';

export function ManualOrderItemEditorDialog({
  controller,
}: {
  controller: ManualOrderFormController;
}) {
  const {
    editingItem,
    isItemEditorOpen,
    isVoid,
    taxCategories,
    closeItemEditor,
    updateEditingItem,
    saveEditingItem,
  } = controller;

  return (
    <Dialog open={isItemEditorOpen} onOpenChange={(open) => !open && closeItemEditor()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit product line</DialogTitle>
          <DialogDescription>
            Adjust quantity, price, and VAT for this manual order.
          </DialogDescription>
        </DialogHeader>
        {editingItem ? (
          <div className="grid gap-4">
            <ManualOrderNumberField
              label="Quantity"
              value={editingItem.quantity}
              disabled={isVoid}
              placeholder="1"
              onChange={(value) => updateEditingItem({ quantity: Math.max(value, 1) })}
            />
            <ManualOrderNumberField
              label="Unit price"
              value={editingItem.unit_price}
              disabled={isVoid}
              placeholder="0.00"
              onChange={(value) => updateEditingItem({ unit_price: value })}
            />
            <div>
              <Label>VAT</Label>
              <Select
                value={editingItem.tax_category_id || 'none'}
                disabled={isVoid}
                onValueChange={(value) => {
                  const taxCategory = taxCategories.find((category) => category.id === value);
                  updateEditingItem({
                    tax_category_id: value === 'none' ? '' : value,
                    tax_amount: taxCategory
                      ? Number(editingItem.total_price || 0) * (Number(taxCategory.rate || 0) / 100)
                      : 0,
                  });
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No VAT</SelectItem>
                  {taxCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name} ({Number(category.rate || 0)}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ManualOrderNumberField
              label="Tax amount"
              value={editingItem.tax_amount}
              disabled={isVoid}
              placeholder="0.00"
              onChange={(value) => updateEditingItem({ tax_amount: value })}
            />
            <ManualOrderNumberField
              label="Line total"
              value={editingItem.total_price}
              disabled={isVoid}
              placeholder="0.00"
              onChange={(value) => updateEditingItem({ total_price: value })}
            />
          </div>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={closeItemEditor}>
            Cancel
          </Button>
          <Button type="button" disabled={isVoid} onClick={saveEditingItem}>
            Save item
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
