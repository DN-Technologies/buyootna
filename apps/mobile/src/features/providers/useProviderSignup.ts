import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { requireTermsAccepted } from '@/features/auth/terms';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import type { PickedImage } from '@/shared/utils/pickImage';
import { readWeek, type WorkingDay } from '@/shared/utils/workingHours';

import {
  BIO_MAX,
  EXTRA_TRADES_MAX,
  PORTFOLIO_MAX,
  type ProviderProfile,
  providersApi,
  type ProviderTrade,
} from './api';
import {
  birthDateProblem,
  civilIdExpiryProblem,
  civilIdProblem,
  experienceProblem,
  fromDateOnly,
  identityCheckReady,
  nameProblem,
  normalizeCivilId,
  PROVIDER_STEPS,
  type ProviderStep,
  resumeStep,
  toDateOnly,
} from './steps';

export const providerTradesKey = ['providers', 'trades'] as const;

export type FieldErrors = Partial<Record<string, string>>;

/** The typed fields, shown with the app's FormInput. */
export interface ProviderTextFields {
  name: string;
  experience: string;
  bio: string;
  civilId: string;
}

/** A 404 from /providers: the `individual-providers` flag is off here. */
const isUnavailable = (error: unknown) =>
  (error as { response?: { status?: number } })?.response?.status === 404;

const UNAVAILABLE = t('providers.unavailableService');

/**
 * «مقدم خدمة فردي»: the sign-up's state and its calls. The profile is made
 * on the trades step (POST /providers/me needs the name and main trade),
 * the account then switches to it, and each later step saves as it goes,
 * so a sign-up left half way opens where it stopped (GET /providers/me).
 */
export function useProviderSignup() {
  const activeIdentity = useAuthStore((s) => s.activeIdentity);
  const identities = useAuthStore((s) => s.identities);
  const switchIdentity = useAuthStore((s) => s.switchIdentity);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [step, setStep] = useState<ProviderStep>('personal');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const form = useForm<ProviderTextFields>({
    defaultValues: { name: '', experience: '', bio: '', civilId: '' },
  });
  const { getValues, setValue, setError, clearErrors } = form;

  // Step 1
  const [avatar, setAvatar] = useState<PickedImage | null>(null);
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  // Steps 2 and 3
  const [mainTrade, setMainTrade] = useState<string | null>(null);
  const [extraTrades, setExtraTrades] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  // Step 4
  const [areas, setAreas] = useState<string[]>([]);
  const [hours, setHours] = useState<WorkingDay[] | null>(null);
  const [accepting, setAccepting] = useState(true);
  // Step 6
  const [front, setFront] = useState<PickedImage | null>(null);
  const [back, setBack] = useState<PickedImage | null>(null);
  const [selfie, setSelfie] = useState<PickedImage | null>(null);
  const [civilIdExpiry, setCivilIdExpiry] = useState<Date | null>(null);
  const [declaration, setDeclaration] = useState(false);

  const tradesQuery = useQuery({
    queryKey: providerTradesKey,
    queryFn: providersApi.trades,
    staleTime: 60 * 60_000,
  });
  const trades: ProviderTrade[] = useMemo(
    () => tradesQuery.data ?? [],
    [tradesQuery.data],
  );

  const hydrate = useCallback((p: ProviderProfile) => {
    setProfile(p);
    setValue('name', p.name ?? '');
    setBirthDate(fromDateOnly(p.dateOfBirth));
    setMainTrade(p.mainTrade);
    setExtraTrades(p.trades ?? []);
    setServices(p.services ?? []);
    setAreas(p.serviceAreas ?? []);
    setValue('experience', p.experienceYears == null ? '' : String(p.experienceYears));
    setValue('bio', p.bio ?? '');
    setHours(readWeek(p.workingHours));
    setAccepting(p.acceptingRequests ?? true);
  }, [setValue]);

  // Where to start: the saved profile, or a new one with the account's name
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const state = useAuthStore.getState();
    const provider = state.identities.find((i) => i.type === 'PROVIDER');
    void (async () => {
      try {
        if (provider) {
          if (state.activeIdentity?.id !== provider.id) {
            await switchIdentity(provider.id);
          }
          const saved = await providersApi.mine();
          hydrate(saved);
          setStep(resumeStep(saved));
        } else {
          const individual = state.identities.find((i) => i.type === 'INDIVIDUAL');
          setValue('name', individual?.individualData?.name ?? state.user?.name ?? '');
        }
      } catch (error) {
        if (isUnavailable(error)) setUnavailable(true);
        else showAlert(t('common.error'), getApiErrorMessage(error, t('providers.loadFailed')));
      } finally {
        setLoading(false);
      }
    })();
  }, [hydrate, setValue, switchIdentity]);

  const fail = (error: unknown, fallback: string) => {
    if (isUnavailable(error)) {
      setUnavailable(true);
      showAlert(t('bstories.closing.closedLabel.unavailable'), UNAVAILABLE);
      return;
    }
    showAlert(t('common.error'), getApiErrorMessage(error, fallback));
  };

  // The services of the chosen trades, in the catalog's order
  const chosenTrades = useMemo(
    () => (mainTrade ? [mainTrade, ...extraTrades.filter((t) => t !== mainTrade)] : []),
    [mainTrade, extraTrades],
  );
  const serviceGroups = useMemo(
    () => chosenTrades
      .map((id) => trades.find((t) => t.id === id))
      .filter((t): t is ProviderTrade => !!t),
    [chosenTrades, trades],
  );
  const allowedServices = useMemo(
    () => new Set(serviceGroups.flatMap((t) => t.services.map((s) => s.id))),
    [serviceGroups],
  );

  // --- choices ---

  const chooseMainTrade = (id: string) => {
    setMainTrade(id);
    setExtraTrades((prev) => prev.filter((t) => t !== id));
    setErrors((e) => ({ ...e, mainTrade: undefined }));
  };

  const toggleExtraTrade = (id: string) => {
    if (id === mainTrade) return;
    setExtraTrades((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      if (prev.length >= EXTRA_TRADES_MAX) {
        showAlert(t('providers.fieldLabels.trades'), t('providers.extraTradesMax'));
        return prev;
      }
      return [...prev, id];
    });
  };

  const toggleService = (id: string) => {
    setServices((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
    setErrors((e) => ({ ...e, services: undefined }));
  };

  // «جميع المحافظات» stands alone; a governorate replaces it
  const toggleArea = (area: string, all: string) => {
    setAreas((prev) => {
      if (area === all) return prev.includes(all) ? [] : [all];
      const rest = prev.filter((a) => a !== all);
      return rest.includes(area) ? rest.filter((a) => a !== area) : [...rest, area];
    });
    setErrors((e) => ({ ...e, areas: undefined }));
  };

  // --- the steps ---

  const go = (to: ProviderStep) => {
    setErrors({});
    clearErrors();
    setStep(to);
  };
  const index = PROVIDER_STEPS.indexOf(step);
  const goBack = () => {
    if (index > 0) go(PROVIDER_STEPS[index - 1]);
  };
  const goNext = () => go(PROVIDER_STEPS[Math.min(index + 1, PROVIDER_STEPS.length - 1)]);

  const withSaving = async (run: () => Promise<void>) => {
    setSaving(true);
    try {
      await run();
    } finally {
      setSaving(false);
    }
  };

  // A typed field's message under it (FormInput shows the form's errors)
  const typedProblem = (field: keyof ProviderTextFields, message: string | null) => {
    if (message) setError(field, { message });
    return !!message;
  };

  const savePersonal = () => withSaving(async () => {
    const name = getValues('name');
    clearErrors();
    const badName = typedProblem('name', nameProblem(name));
    const problems: FieldErrors = {
      birthDate: birthDateProblem(birthDate) ?? undefined,
    };
    setErrors(problems);
    if (badName || problems.birthDate) return;
    if (profile) {
      try {
        let next = await providersApi.update({
          name: name.trim(),
          dateOfBirth: toDateOnly(birthDate!),
        });
        if (avatar) {
          next = await providersApi.setAvatar(avatar);
          setAvatar(null);
        }
        setProfile(next);
      } catch (error) {
        fail(error, t('providers.saveFailed'));
        return;
      }
    }
    goNext();
  });

  /** Makes the profile (the first time) and switches the account to it. */
  const saveTrades = () => withSaving(async () => {
    if (!mainTrade) {
      setErrors({ mainTrade: t('providers.chooseMainTrade') });
      return;
    }
    const extra = extraTrades.filter((t) => t !== mainTrade);
    // Services of a trade no longer chosen go with it
    const keep = services.filter((s) =>
      [mainTrade, ...extra].some((t) => s.startsWith(`${t}.`)),
    );
    try {
      if (!profile) {
        if (!requireTermsAccepted()) return;
        const created = await providersApi.create({
          name: getValues('name').trim(),
          dateOfBirth: birthDate ? toDateOnly(birthDate) : undefined,
          mainTrade,
          trades: extra,
        });
        // The new persona: listed, then the account acts as it
        await refreshProfile();
        await switchIdentity(created.identityId);
        let next = created;
        if (avatar) {
          try {
            next = await providersApi.setAvatar(avatar);
            setAvatar(null);
          } catch (error) {
            // The profile exists: the photo can be added again from step 1
            showAlert(t('providers.fieldLabels.avatarUrl'), getApiErrorMessage(error, t('providers.uploadFailed')));
          }
        }
        setProfile(next);
      } else {
        setProfile(await providersApi.update({ mainTrade, trades: extra, services: keep }));
      }
      setServices(keep);
      goNext();
    } catch (error) {
      fail(error, t('providers.tradeSaveFailed'));
    }
  });

  const saveServices = () => withSaving(async () => {
    const chosen = services.filter((s) => allowedServices.has(s));
    if (!chosen.length) {
      setErrors({ services: t('providers.servicesRequired') });
      return;
    }
    try {
      setProfile(await providersApi.update({ services: chosen }));
      goNext();
    } catch (error) {
      fail(error, t('providers.servicesSaveFailed'));
    }
  });

  const saveWork = () => withSaving(async () => {
    const { experience, bio } = getValues();
    clearErrors();
    const badExperience = typedProblem('experience', experienceProblem(experience));
    const badBio = typedProblem('bio', bio.length > BIO_MAX ? t('providers.bioTooLong') : null);
    const problems: FieldErrors = {
      areas: areas.length ? undefined : t('providers.areasRequired'),
    };
    setErrors(problems);
    if (problems.areas || badExperience || badBio) return;
    try {
      setProfile(
        await providersApi.update({
          serviceAreas: areas,
          ...(experience.trim() && { experienceYears: Number(experience) }),
          bio: bio.trim(),
          workingHours: hours,
          acceptingRequests: accepting,
        }),
      );
      goNext();
    } catch (error) {
      fail(error, t('providers.workSaveFailed'));
    }
  });

  const addPortfolio = (images: PickedImage[]) => withSaving(async () => {
    const room = PORTFOLIO_MAX - (profile?.portfolio.length ?? 0);
    if (room <= 0) {
      showAlert(t('providers.stepTitles.portfolio'), t('providers.portfolioMax', { n: PORTFOLIO_MAX }));
      return;
    }
    try {
      setProfile(await providersApi.addPortfolio(images.slice(0, room)));
    } catch (error) {
      fail(error, t('providers.photosUploadFailed'));
    }
  });

  const removePortfolio = (url: string) => withSaving(async () => {
    try {
      setProfile(await providersApi.removePortfolio(url));
    } catch (error) {
      fail(error, t('providers.photoDeleteFailed'));
    }
  });

  // A check already saved needn't be sent again unless photos are replaced
  const checkSaved = identityCheckReady(profile);
  const saveIdentity = () => withSaving(async () => {
    const civilId = getValues('civilId');
    const replacing = !!(front || back || selfie || civilId);
    if (checkSaved && !replacing) {
      goNext();
      return;
    }
    clearErrors();
    const badCivilId = typedProblem('civilId', civilIdProblem(civilId));
    const problems: FieldErrors = {
      front: front ? undefined : t('providers.frontRequired'),
      back: back ? undefined : t('providers.backRequired'),
      selfie: selfie ? undefined : t('providers.selfieRequired'),
      civilIdExpiry: civilIdExpiryProblem(civilIdExpiry) ?? undefined,
      declaration: declaration
        ? undefined
        : t('providers.declarationRequired'),
    };
    setErrors(problems);
    if (badCivilId || Object.values(problems).some(Boolean)) return;
    try {
      await providersApi.identityCheck({
        front: front!,
        back: back!,
        selfie: selfie!,
        civilIdNumber: normalizeCivilId(civilId),
        civilIdExpiry: toDateOnly(civilIdExpiry!),
      });
      setProfile(await providersApi.mine());
      setFront(null);
      setBack(null);
      setSelfie(null);
      setValue('civilId', '');
      goNext();
    } catch (error) {
      fail(error, t('providers.idUploadFailed'));
    }
  });

  const submit = () => withSaving(async () => {
    try {
      setProfile(await providersApi.submit());
      // The persona's status (PENDING) for its home
      await refreshProfile();
      setSent(true);
    } catch (error) {
      fail(error, t('companyApp.verify.sendFailed'));
    }
  });

  const next = () => {
    switch (step) {
      case 'personal':
        return savePersonal();
      case 'trades':
        return saveTrades();
      case 'services':
        return saveServices();
      case 'work':
        return saveWork();
      case 'portfolio':
        return Promise.resolve(goNext());
      case 'identity':
        return saveIdentity();
      case 'review':
        return submit();
    }
  };

  return {
    // where
    step,
    stepIndex: index,
    loading: loading || (tradesQuery.isLoading && !unavailable),
    saving,
    sent,
    unavailable,
    errors,
    profile,
    hasProfile: !!profile,
    isProviderActive: activeIdentity?.type === 'PROVIDER',
    hasProviderPersona: identities.some((i) => i.type === 'PROVIDER'),
    // catalog
    trades,
    serviceGroups,
    // fields
    form,
    avatar, setAvatar,
    birthDate, setBirthDate,
    mainTrade, chooseMainTrade,
    extraTrades, toggleExtraTrade,
    services, toggleService,
    areas, toggleArea,
    hours, setHours,
    accepting, setAccepting,
    addPortfolio, removePortfolio,
    front, setFront,
    back, setBack,
    selfie, setSelfie,
    civilIdExpiry, setCivilIdExpiry,
    declaration, setDeclaration,
    checkSaved,
    // moves
    next,
    goBack,
    go,
  };
}

export type ProviderSignup = ReturnType<typeof useProviderSignup>;
