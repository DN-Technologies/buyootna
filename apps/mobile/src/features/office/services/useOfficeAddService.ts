import { useState } from 'react';

// «يجب أن لا يتخطى الوصف 100 حرف» (the API refuses more)
export const OFFICE_SERVICE_DESCRIPTION_MAX = 100;
export const OFFICE_SERVICE_TITLE_MAX = 60;

/** The «إضافة خدمة» form: a type, a title and a description, all required. */
export function useOfficeAddService() {
  const [type, setType] = useState('');
  const [typeOpen, setTypeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const pickType = (value: string) => {
    setType(value);
    setTypeOpen(false);
  };

  const canSubmit =
    !!type &&
    title.trim().length > 0 &&
    description.trim().length > 0 &&
    description.trim().length <= OFFICE_SERVICE_DESCRIPTION_MAX;

  return {
    type,
    typeOpen,
    toggleType: () => setTypeOpen((open) => !open),
    pickType,
    title,
    setTitle: (value: string) => setTitle(value.slice(0, OFFICE_SERVICE_TITLE_MAX)),
    description,
    setDescription: (value: string) =>
      setDescription(value.slice(0, OFFICE_SERVICE_DESCRIPTION_MAX)),
    canSubmit,
    draft: { type, title: title.trim(), description: description.trim() },
  };
}
