import { IdentityType, Prisma, PropertyCategory } from '@prisma/client';
import {
  adContactWithOwnerPrefs,
  type OfficeContactPrefs,
} from '../../properties/services/ad-contact.rules';

// --- Map a property's DB category to the Arabic label shown in the app ---
const PROPERTY_CATEGORY_LABELS: Record<PropertyCategory, string> = {
  APARTMENT: 'سكني',
  HOUSE: 'سكني',
  VILLA: 'سكني',
  RESIDENTIAL: 'سكني',
  CHALET: 'سكني',
  COMMERCIAL: 'تجاري',
  OFFICE: 'تجاري',
  INVESTMENT: 'استثماري',
  INDUSTRIAL: 'استثماري',
  COASTAL: 'استثماري',
  PRIVATE: 'استثماري',
  BUILDING: 'استثماري',
  LAND: 'استثماري',
  FARM: 'استثماري',
  JAKHOUR: 'استثماري',
};

export function mapPropertyCategoryToType(category: PropertyCategory): string {
  return PROPERTY_CATEGORY_LABELS[category];
}

// --- Full-granularity Arabic label for a property's category (e.g. 'عمارة', 'شقة') ---
const PROPERTY_CATEGORY_FULL_LABELS: Record<PropertyCategory, string> = {
  COMMERCIAL: 'تجاري',
  INVESTMENT: 'استثماري',
  INDUSTRIAL: 'صناعي',
  COASTAL: 'ساحلي',
  OFFICE: 'مكتب',
  PRIVATE: 'خاص',
  HOUSE: 'بيت',
  APARTMENT: 'شقة',
  VILLA: 'فيلا',
  BUILDING: 'عمارة',
  LAND: 'أرض',
  CHALET: 'شاليه',
  RESIDENTIAL: 'سكني',
  FARM: 'مزرعة',
  JAKHOUR: 'جاخور',
};

export function mapPropertyCategoryToLabel(category: PropertyCategory): string {
  return PROPERTY_CATEGORY_FULL_LABELS[category] || category;
}

// --- Split a free-text services string into individual service cards ---
/**
 * A company's services text as the public sees it: none while the company
 * hid its service («اخفاء الخدمة»).
 */
export function visibleServices(data: {
  services: string | null;
  servicesHidden?: boolean;
}): string | null {
  return data.servicesHidden ? null : data.services;
}

export function formatServiceList(raw: string | null, ownerName: string) {
  const rawServices = raw
    ? raw
        .split(/[,،\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return rawServices.map((svc, idx) => ({
    id: String(idx + 1),
    title: svc,
    description: `خدمات ${svc} المقدمة من ${ownerName}`,
  }));
}

const officeListingProperty = Prisma.validator<Prisma.PropertyDefaultArgs>()({
  select: {
    id: true,
    images: true,
    price: true,
    isFeatured: true,
    category: true,
    location: true,
    areaSize: true,
    beds: true,
    baths: true,
    createdAt: true,
    publishedAt: true,
    phoneNumber: true,
    showPhone: true,
    showWhatsapp: true,
    propertyIncome: true,
    // The profile's الاعلانات tab groups by governorate, then by deal type
    type: true,
    governorateId: true,
    requestYear: true,
    requiredYear: true,
  },
});
export type OfficeListingProperty = Prisma.PropertyGetPayload<
  typeof officeListingProperty
>;
export const OFFICE_LISTING_PROPERTY_SELECT = officeListingProperty.select;

// «طرق التواصل» of the ad, under the office's «السماح بالاتصال المباشر»
function listingContact(
  p: OfficeListingProperty,
  office?: OfficeContactPrefs | null,
) {
  const { showPhone, showWhatsapp, phoneNumber } = adContactWithOwnerPrefs(
    p,
    IdentityType.OFFICE,
    null,
    office,
  );
  return { showPhone, showWhatsapp, phoneNumber, phone: phoneNumber };
}

// --- Format an office's raw listings into the mobile app's PropertyDto shape ---
export function formatOfficeListings(
  properties: OfficeListingProperty[],
  companyName: string,
  office?: OfficeContactPrefs | null,
) {
  return properties.map((p) => ({
    id: p.id,
    images: p.images,
    price: p.price,
    companyName,
    isFeatured: p.isFeatured,
    type: mapPropertyCategoryToType(p.category),
    categoryLabel: mapPropertyCategoryToLabel(p.category),
    category: p.category,
    area: p.areaSize,
    beds: p.beds,
    baths: p.baths,
    location: p.location,
    createdAt: p.createdAt,
    publishedAt: p.publishedAt,
    ...listingContact(p, office),
    propertyIncome: p.propertyIncome,
    // `type` above is the category group; this is SALE / RENT / EXCHANGE
    listingType: p.type,
    governorateId: p.governorateId,
    requestYear: p.requestYear,
    requiredYear: p.requiredYear,
  }));
}
