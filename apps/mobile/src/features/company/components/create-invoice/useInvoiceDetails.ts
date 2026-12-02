import { useState } from 'react';

import { generateProvisionalInvoiceNo } from './invoiceSuccess';

/**
 * Step 1's other fields: عنوان الفاتورة, كفالة, تاريخ الاصدار and the
 * design's optional «المشروع», «الموقع» and «تاريخ الاستحقاق».
 */
export function useInvoiceDetails() {
  const [invoiceNo] = useState(generateProvisionalInvoiceNo);
  const [title, setTitle] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [issueDate, setIssueDateRaw] = useState(new Date());
  const [project, setProject] = useState('');
  const [clientLocation, setClientLocation] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);

  // A due date before the new issue date is dropped
  const setIssueDate = (date: Date) => {
    setIssueDateRaw(date);
    setDueDate((due) => (due && due < date ? null : due));
  };

  /** The fields as the API takes them (blanks left out). */
  const payload = () => ({
    title: title.trim(),
    warrantyMonths: warrantyMonths.trim() || undefined,
    issueDate: issueDate.toISOString(),
    project: project.trim() || undefined,
    clientLocation: clientLocation.trim() || undefined,
    dueDate: dueDate ? dueDate.toISOString() : undefined,
  });

  const reset = () => {
    setTitle('');
    setWarrantyMonths('');
    setIssueDateRaw(new Date());
    setProject('');
    setClientLocation('');
    setDueDate(null);
  };

  return {
    isValid: title.trim().length > 0 && issueDate instanceof Date,
    invoiceNo,
    title,
    setTitle,
    warrantyMonths,
    setWarrantyMonths,
    issueDate,
    setIssueDate,
    project,
    setProject,
    clientLocation,
    setClientLocation,
    dueDate,
    setDueDate,
    payload,
    reset,
  };
}
