'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog';
import { Button } from './button';
import { cn } from './lib/utils';

interface ConfirmDialogProps {
  title: string;
  description: string | React.ReactNode;
  onConfirm: () => void | Promise<void>;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  contentClassName?: string;
  titleClassName?: string;
  cancelClassName?: string;
  confirmClassName?: string;
  secondaryActionText?: string;
  onSecondaryAction?: () => void | Promise<void>;
  secondaryActionClassName?: string;
  // Controlled mode
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Uncontrolled mode (trigger-based)
  trigger?: React.ReactNode;
}

export function ConfirmDialog({
  title,
  description,
  trigger,
  onConfirm,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'destructive',
  contentClassName,
  titleClassName,
  cancelClassName,
  confirmClassName,
  secondaryActionText,
  onSecondaryAction,
  secondaryActionClassName,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: ConfirmDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (controlledOnOpenChange ?? setInternalOpen) : setInternalOpen;

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    await onConfirm();
    setOpen(false);
  };

  const handleSecondaryAction = async (e: React.MouseEvent) => {
    e.preventDefault();
    await onSecondaryAction?.();
    setOpen(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger && (
        <AlertDialogTrigger asChild>
          <div
            className="contents"
            data-confirm-dialog-trigger="true"
            role="presentation"
            tabIndex={-1}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {trigger}
          </div>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent
        className={contentClassName}
        data-confirm-dialog-content="true"
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className={titleClassName}>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button className={cn('cursor-pointer', cancelClassName)} variant="outline">
              {cancelText}
            </Button>
          </AlertDialogCancel>
          {secondaryActionText && onSecondaryAction && (
            <AlertDialogAction asChild>
              <Button
                className={cn('cursor-pointer', secondaryActionClassName)}
                variant="outline"
                onClick={handleSecondaryAction}
              >
                {secondaryActionText}
              </Button>
            </AlertDialogAction>
          )}
          <AlertDialogAction asChild>
            <Button
              className={cn('cursor-pointer', confirmClassName)}
              variant={variant}
              onClick={handleConfirm}
            >
              {confirmText}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
