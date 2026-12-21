import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';

import { companyRequestsService } from '@/shared/api/companyRequests.service';
import { useGovArea } from '@/shared/components/forms/GovAreaFields';
import {
  OTHER_TYPE,
  requestTypeOptions,
  SPECIALTY_OPTIONS,
  specialtyOfType,
} from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export interface ServiceItem {
  id: string;
  title: string;
}

const MAX_ATTACHMENTS = 10;

export interface QuotePreselect {
  serviceId: string;
  at: number;
}

interface Options {
  companyName: string;
  // The company's / office's own services (their request types)
  services: ServiceItem[];
  // A company with no services yet: pick from the services catalogue
  // (مجال التخصص, then نوع الطلب) as in طلب عرض سعر
  catalogFallback?: boolean;
  // The company's «التخصص» (sign-up): shown fixed, its types offered
  // when it has no services, and the request's category
  companySpecialty?: string | null;
  targetIdentityId?: string;
  // A service tapped on the profile: «نوع الطلب» starts on it (a new `at`
  // picks it again after the sheet was closed and reset)
  preselect?: QuotePreselect | null;
  // Called after a successful send (the sheet closes itself)
  onSent: () => void;
}

/**
 * The quote popup's form: service, price range, the governorate and area,
 * description and photos, then sending the request to this company.
 */
export function useQuoteRequestForm({
  companyName,
  services,
  catalogFallback = false,
  companySpecialty,
  targetIdentityId,
  preselect,
  onSent,
}: Options) {
  const fixedSpecialty = companySpecialty?.trim() || '';
  // A company asks from the catalogue: the file's types of a specialty,
  // never just its own few services (QA: «التشطيب» offered one type, the
  // company's «تنظيف المنازل»). An office keeps its own services.
  const usesCatalog = catalogFallback;
  // Its specialties: the registered one and those of its services
  const companySpecialties = [
    ...new Set(
      [fixedSpecialty, ...services.map((svc) => specialtyOfType(svc.title))]
        .filter((s): s is string => !!s),
    ),
  ];
  const specialtyOptions = companySpecialties.length
    ? companySpecialties.map((s) => ({ id: s, label: s }))
    : SPECIALTY_OPTIONS;
  // Its own services named outside the catalogue (an «اخرى» title)
  const ownTypes = services
    .filter((svc) => !specialtyOfType(svc.title))
    .map((svc) => svc.title);
  const [serviceId, setServiceId] = useState('');
  const [pickedSpecialty, setSpecialtyIdState] = useState('');
  const specialtyId =
    pickedSpecialty || fixedSpecialty || (companySpecialties[0] ?? '');
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  // Where: the governorate and an area of it (no map pin)
  const govArea = useGovArea();
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Blocks a quick second tap before isSubmitting has re-rendered
  const submittingRef = useRef(false);

  // A company: the specialty's types from the catalogue, its own
  // differently named services before «اخرى»; an office: its own services,
  // or «اخرى» when it has none
  const catalogTypes = (specialty: string) => {
    const types = requestTypeOptions(specialty);
    const extra = ownTypes
      .filter((t) => !types.some((o) => o.id === t))
      .map((t) => ({ id: t, label: t }));
    return types.length ? [...types.slice(0, -1), ...extra, types[types.length - 1]] : extra;
  };
  const serviceOptions = usesCatalog
    ? catalogTypes(specialtyId)
    : services.length
      ? services.map((svc) => ({ id: svc.id, label: svc.title }))
      : [{ id: OTHER_TYPE, label: OTHER_TYPE }];

  // Opened from a service card: that service is the request type (for a
  // company, under its specialty in the catalogue)
  useEffect(() => {
    const svc = preselect && services.find((s) => s.id === preselect.serviceId);
    if (!svc) return;
    if (!catalogFallback) {
      setServiceId(svc.id);
      return;
    }
    setSpecialtyIdState(specialtyOfType(svc.title) ?? '');
    setServiceId(svc.title);
  }, [preselect, services, catalogFallback]);

  // Another specialty has another list of request types; a company picks
  // only among its own specialties
  const setSpecialtyId = (id: string) => {
    if (!usesCatalog) return;
    if (companySpecialties.length && !companySpecialties.includes(id)) return;
    setSpecialtyIdState(id);
    setServiceId('');
  };

  const reset = () => {
    setServiceId('');
    setSpecialtyIdState('');
    setPriceFrom('');
    setPriceTo('');
    govArea.reset();
    setDescription('');
    setAttachments([]);
  };

  const pickAttachments = async () => {
    try {
      // The system photo picker needs no permission (iOS 11+, Android):
      // asking for one left a denied user stuck with no way on (QA)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: MAX_ATTACHMENTS - attachments.length,
      });
      if (!result.canceled && result.assets) {
        setAttachments((prev) => [
          ...prev,
          ...result.assets.map((asset) => asset.uri),
        ]);
      }
    } catch (error) {
      console.error('Attachment picker error:', error);
      showAlert(t('common.error'), t('quoteRequest.photosFailed'), [
        { text: t('common.ok') },
      ]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const submit = async () => {
    if (submittingRef.current) return;
    if (usesCatalog ? !specialtyId : !serviceId) {
      showAlert(
        t('common.notice'),
        usesCatalog ? t('quoteRequest.errors.specialty') : t('quoteRequest.errors.requestType'),
      );
      return;
    }
    if (!govArea.isComplete) {
      showAlert(t('common.notice'), t('quoteRequest.errors.place'));
      return;
    }
    if (!description.trim()) {
      showAlert(t('common.notice'), t('quoteRequest.errors.description'));
      return;
    }

    // Sent like طلب عرض سعر: the request type names it, the specialty is
    // its category (looked up in the catalogue for the company's own types)
    const type = usesCatalog
      ? serviceId
      : services.find((svc) => svc.id === serviceId)?.title || serviceId;
    const specialty = usesCatalog
      ? specialtyId
      : fixedSpecialty || specialtyOfType(type);
    const title = type || specialty || '';
    const category = specialty || title;

    try {
      submittingRef.current = true;
      setIsSubmitting(true);
      await companyRequestsService.create({
        title,
        category,
        priceRange:
          priceFrom || priceTo
            ? `${priceFrom || 0} - ${priceTo || 0} د.ك` // i18n-ok: sent and stored as it is
            : undefined,
        offerType: 'عرض مخصص', // i18n-ok: sent and stored as it is
        location: govArea.locationLabel,
        description,
        images: attachments,
        targetIdentityId,
      });
      showAlert(t('common.success'), t('quoteRequest.sent', { companyName }));
      reset();
      onSent();
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage)
        ? backendMessage.join('\n')
        : backendMessage || t('quoteRequest.sendFailed');
      showAlert(t('common.error'), message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    usesCatalog,
    fixedSpecialty,
    // One specialty to show: fixed, not picked
    specialtyLocked: companySpecialties.length === 1,
    specialtyOptions,
    specialtyId,
    setSpecialtyId,
    serviceOptions,
    serviceId,
    setServiceId,
    priceFrom,
    setPriceFrom,
    priceTo,
    setPriceTo,
    govArea,
    description,
    setDescription,
    attachments,
    pickAttachments,
    removeAttachment,
    isSubmitting,
    submit,
    reset,
  };
}
