'use client';

import { useId, useMemo, useRef, useState } from 'react';

interface MetadataField {
  id: string;
  key: string;
  value: string;
}

type MetadataFieldKey = 'key' | 'value';

function createMetadataField(id: string): MetadataField {
  return {
    id,
    key: '',
    value: '',
  };
}

export function useNotificationMetadataFields() {
  const baseId = useId();
  const nextId = useRef(1);
  const [fields, setFields] = useState<MetadataField[]>([createMetadataField(`${baseId}-0`)]);

  const getNextField = () => {
    const field = createMetadataField(`${baseId}-${nextId.current}`);
    nextId.current += 1;

    return field;
  };

  const activeFields = useMemo(
    () => fields.filter((field) => field.key.trim() || field.value.trim()),
    [fields],
  );

  const duplicateKeys = useMemo(() => {
    const seenKeys = new Set<string>();
    const duplicates = new Set<string>();

    activeFields.forEach((field) => {
      const key = field.key.trim();

      if (!key) {
        return;
      }

      if (seenKeys.has(key)) {
        duplicates.add(key);
        return;
      }

      seenKeys.add(key);
    });

    return duplicates;
  }, [activeFields]);

  const errors = useMemo(() => {
    const nextErrors: Record<string, string> = {};

    activeFields.forEach((field) => {
      const key = field.key.trim();
      const value = field.value.trim();

      if (!key) {
        nextErrors[field.id] = 'Key is required';
        return;
      }

      if (!value) {
        nextErrors[field.id] = 'Value is required';
        return;
      }

      if (duplicateKeys.has(key)) {
        nextErrors[field.id] = 'Key must be unique';
      }
    });

    return nextErrors;
  }, [activeFields, duplicateKeys]);

  const addField = () => {
    setFields((currentFields) => [...currentFields, getNextField()]);
  };

  const removeField = (id: string) => {
    setFields((currentFields) => {
      if (currentFields.length === 1) {
        return [getNextField()];
      }

      return currentFields.filter((field) => field.id !== id);
    });
  };

  const updateField = (id: string, key: MetadataFieldKey, value: string) => {
    setFields((currentFields) =>
      currentFields.map((field) => (field.id === id ? { ...field, [key]: value } : field)),
    );
  };

  const reset = () => {
    setFields([getNextField()]);
  };

  const getMetadata = () => {
    if (Object.keys(errors).length > 0) {
      return null;
    }

    const entries = activeFields.map((field) => [field.key.trim(), field.value.trim()]);

    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  };

  return {
    fields,
    errors,
    addField,
    removeField,
    updateField,
    reset,
    isDirty: fields.length !== 1 || fields.some((field) => field.key !== '' || field.value !== ''),
    getMetadata,
    hasErrors: Object.keys(errors).length > 0,
  };
}
