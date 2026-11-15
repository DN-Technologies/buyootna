import { BottomSheetModal } from '@gorhom/bottom-sheet';

import { CompanyServiceItemData } from '@/shared/components/company/CompanyServicesTab';
import type { QuotePreselect } from '@/shared/components/company/quote-request/useQuoteRequestForm';
import QuoteRequestModal from '@/shared/components/company/QuoteRequestModal';
import AddReviewSheet from '@/shared/components/profile/AddReviewSheet';
import { SortBottomSheet } from '@/shared/components/profile/ProfileFilterSheet';
import ReportReasonSheet from '@/shared/components/report/ReportReasonSheet';

interface CompanyModalsProps {
  addReviewSheetRef: React.RefObject<BottomSheetModal | null>;
  sortSheetRef: React.RefObject<BottomSheetModal | null>;
  quoteModalRef: React.RefObject<BottomSheetModal | null>;
  reportSheetRef: React.RefObject<BottomSheetModal | null>;
  companyName: string;
  companySubtitle?: string;
  companyLogoUrl?: string;
  services?: CompanyServiceItemData[];
  // The company is still loading: so are its services
  servicesLoading?: boolean;
  // The company's «التخصص», shown fixed on the quote sheet
  companySpecialty?: string | null;
  targetIdentityId?: string;
  // A service tapped in «الخدمات»: the quote sheet starts on it
  quotePreselect?: QuotePreselect | null;
  reviewSort: string;
  onSelectSort: (value: string) => void;
  onAddReview: (comment: string, rating: number) => Promise<void>;
  onSubmitReport: (reason: string, description?: string) => Promise<void>;
  onRequestSubmitted?: () => void;
}

export default function CompanyModals({
  addReviewSheetRef,
  sortSheetRef,
  quoteModalRef,
  reportSheetRef,
  companyName,
  companySubtitle,
  companyLogoUrl,
  services,
  servicesLoading,
  companySpecialty,
  targetIdentityId,
  quotePreselect,
  reviewSort,
  onSelectSort,
  onAddReview,
  onSubmitReport,
  onRequestSubmitted,
}: CompanyModalsProps) {
  return (
    <>
      <AddReviewSheet ref={addReviewSheetRef} onSubmit={onAddReview} />
      <SortBottomSheet
        ref={sortSheetRef}
        selectedValue={reviewSort}
        onSelect={onSelectSort}
      />
      <QuoteRequestModal
        ref={quoteModalRef}
        companyName={companyName}
        companySubtitle={companySubtitle}
        companyLogoUrl={companyLogoUrl}
        services={services}
        servicesLoading={servicesLoading}
        // No services yet: the client picks from the services catalogue
        catalogFallback
        companySpecialty={companySpecialty}
        targetIdentityId={targetIdentityId}
        preselect={quotePreselect}
        onRequestSubmitted={onRequestSubmitted ?? (() => {})}
      />
      <ReportReasonSheet ref={reportSheetRef} onSubmit={onSubmitReport} />
    </>
  );
}
