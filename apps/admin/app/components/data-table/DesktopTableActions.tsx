'use client';

import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';

type TableAction = {
  label: string;
  icon?: ReactNode;
  href?: string;
  onSelect?: () => unknown;
  disabled?: boolean;
  destructive?: boolean;
  confirm?: { title: string; description: ReactNode; confirmText?: string };
};

export function DesktopTableActions({ label, actions }: { label: string; actions: TableAction[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<TableAction | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  if (!actions.length) return null;

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 cursor-pointer"
            aria-label={label}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-52 p-1"
          aria-label={label}
          onCloseAutoFocus={(event) => {
            if (selectedAction) event.preventDefault();
          }}
        >
          {actions.map((action, index) => (
            <Button
              key={`${action.label}-${index}`}
              type="button"
              variant="ghost"
              className={`h-auto min-h-9 w-full justify-start gap-2 whitespace-normal px-2 py-2 text-left text-sm font-normal ${action.destructive ? 'text-destructive hover:text-destructive' : ''}`}
              disabled={action.disabled}
              asChild={Boolean(action.href) && !action.disabled}
              onClick={() => {
                setIsOpen(false);
                if (action.confirm) setSelectedAction(action);
                else if (!action.href) void action.onSelect?.();
              }}
            >
              {action.href && !action.disabled ? (
                <Link href={action.href}>
                  {action.icon}
                  {action.label}
                </Link>
              ) : (
                <>
                  {action.icon}
                  {action.label}
                </>
              )}
            </Button>
          ))}
        </PopoverContent>
      </Popover>
      <ConfirmDialog
        open={Boolean(selectedAction)}
        onOpenChange={(open) => {
          if (!open && !isConfirming) {
            setSelectedAction(null);
            triggerRef.current?.focus();
          }
        }}
        title={selectedAction?.confirm?.title ?? ''}
        description={selectedAction?.confirm?.description ?? ''}
        confirmText={selectedAction?.confirm?.confirmText}
        isConfirming={isConfirming}
        onConfirm={async () => {
          if (isConfirming || !selectedAction) return;
          setIsConfirming(true);
          try {
            await selectedAction.onSelect?.();
          } finally {
            setIsConfirming(false);
          }
        }}
      />
    </>
  );
}
