/** The card's icon, by what the service is about (Figma 11120:179704). */
export function officeServiceIcon(type: string): number {
  if (type.includes('بدل')) {
    return require('@/assets/icons/office-services/exchange.svg');
  }
  if (type.includes('ايجار')) {
    return require('@/assets/icons/office-services/rent.svg');
  }
  return require('@/assets/icons/office-services/buy.svg');
}

/** «1 خدمة نشطة»: how many the office's profile shows. */
export function activeServicesLabel(count: number): string {
  if (count === 0) return 'لا توجد خدمات نشطة';
  if (count === 2) return 'خدمتان نشطتان';
  if (count >= 3 && count <= 10) return `${count} خدمات نشطة`;
  return `${count} خدمة نشطة`;
}
