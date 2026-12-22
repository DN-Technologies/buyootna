import { Feather } from '@expo/vector-icons';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

import { TermsAgreement } from '@/features/auth/components/TermsAgreement';
import { serviceAreaName } from '@/features/auth/utils/signupOptions';
import WorkingHoursField from '@/shared/components/profile/WorkingHoursField';
import FormInput from '@/shared/components/ui/FormInput';
import { SafeImage as Image } from '@/shared/components/ui/SafeImage';
import { t } from '@/shared/i18n';
import { pickSquareImage } from '@/shared/utils/pickImage';
import { TEXT_DIR } from '@/shared/utils/rtlText';
import { summarizeWeek } from '@/shared/utils/workingHours';

import {
  ALL_AREAS,
  BIO_MAX,
  EXTRA_TRADES_MAX,
  PORTFOLIO_MAX,
  SERVICE_AREAS,
} from '../api';
import { formatDate, type ProviderStep, STEP_TITLES } from '../steps';
import type { ProviderSignup } from '../useProviderSignup';
import {
  CheckRow,
  Chip,
  ChipRow,
  choosePhoto,
  DateField,
  ErrorText,
  GOLD,
  Hint,
  Label,
  NAVY,
  PhotoSlot,
} from './parts';

const RTL = TEXT_DIR;

export const DECLARATION =
  t('providers.declaration');

type Props = { s: ProviderSignup };

/** 1. «البيانات الشخصية»: photo, full name, date of birth. */
export function PersonalStep({ s }: Props) {
  const photo = s.avatar?.uri ?? s.profile?.avatarUrl ?? null;
  const today = new Date();
  const latest = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  return (
    <View className="w-full">
      <View className="mb-6 items-center">
        <TouchableOpacity
          testID="provider-avatar"
          activeOpacity={0.8}
          onPress={async () => {
            const picked = await pickSquareImage('avatar.jpg');
            if (picked) s.setAvatar(picked);
          }}
          className="h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-full border-2 border-dashed bg-[#F5F7F9]"
          style={{ borderColor: photo ? GOLD : '#D7D7D7' }}
        >
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: 96, height: 96 }} contentFit="cover" />
          ) : (
            <Feather name="camera" size={26} color={NAVY} />
          )}
        </TouchableOpacity>
        <Text className="mt-2 font-cairo-semibold text-[13px] text-[#15304D]">
          {photo ? t('providers.changeAvatar') : t('providers.addAvatar')}
        </Text>
      </View>

      <FormInput
        variant="new"
        control={s.form.control}
        name="name"
        label={t('providers.nameLabel')}
        placeholder={t('providers.fieldLabels.name')}
        testID="provider-name"
        maxLength={80}
      />

      <DateField
        testID="provider-birth-date"
        label={t('providers.fieldLabels.dateOfBirth')}
        placeholder={t('providers.pickBirthDate')}
        value={s.birthDate}
        onChange={s.setBirthDate}
        maximumDate={latest}
        error={s.errors.birthDate}
      />
    </View>
  );
}

/** 2. «مجال التخصص»: the main trade, up to two more. */
export function TradesStep({ s }: Props) {
  return (
    <View className="w-full">
      <Label text={t('providers.fieldLabels.mainTrade')} required />
      <ChipRow>
        {s.trades.map((t) => (
          <Chip
            key={t.id}
            testID={`provider-main-trade-${t.id}`}
            label={t.label}
            selected={s.mainTrade === t.id}
            onPress={() => s.chooseMainTrade(t.id)}
          />
        ))}
      </ChipRow>
      <ErrorText message={s.errors.mainTrade} />

      <View className="mt-6">
        <Label text={t('providers.extraTrades', { n: EXTRA_TRADES_MAX })} />
        <Hint text={t('providers.extraTradesHint')} />
        <ChipRow>
          {s.trades
            .filter((t) => t.id !== s.mainTrade)
            .map((t) => (
              <Chip
                key={t.id}
                testID={`provider-extra-trade-${t.id}`}
                tone="gold"
                label={t.label}
                selected={s.extraTrades.includes(t.id)}
                onPress={() => s.toggleExtraTrade(t.id)}
              />
            ))}
        </ChipRow>
      </View>

      {/* The profile is made on this step: its terms, as a company's */}
      {!s.hasProfile && (
        <View className="mt-6">
          <TermsAgreement />
        </View>
      )}
    </View>
  );
}

/** 3. «الخدمات»: a checklist of the chosen trades' services. */
export function ServicesStep({ s }: Props) {
  return (
    <View className="w-full">
      <Hint text={t('providers.servicesHint')} />
      {s.serviceGroups.map((trade) => (
        <View key={trade.id} className="mb-5">
          <Label text={trade.label} />
          <ChipRow>
            {trade.services.map((service) => (
              <Chip
                key={service.id}
                testID={`provider-service-${service.id}`}
                label={service.label}
                selected={s.services.includes(service.id)}
                onPress={() => s.toggleService(service.id)}
              />
            ))}
          </ChipRow>
        </View>
      ))}
      <ErrorText message={s.errors.services} />
    </View>
  );
}

/** 4. «تفاصيل العمل»: areas, years, bio, hours, «استقبال طلبات». */
export function WorkStep({ s }: Props) {
  return (
    <View className="w-full">
      <Label text={t('providers.fieldLabels.serviceAreas')} required />
      <ChipRow>
        {SERVICE_AREAS.map((area) => (
          <Chip
            key={area}
            testID={`provider-area-${area}`}
            label={serviceAreaName(area)}
            selected={s.areas.includes(area)}
            onPress={() => s.toggleArea(area, ALL_AREAS)}
          />
        ))}
      </ChipRow>
      <ErrorText message={s.errors.areas} />

      <View className="mt-6">
        <FormInput
          variant="new"
          control={s.form.control}
          name="experience"
          label={t('providers.fieldLabels.experienceYears')}
          placeholder={t('providers.experiencePlaceholder')}
          keyboardType="number-pad"
          maxLength={2}
          isRequired={false}
          testID="provider-experience"
        />
        <FormInput
          variant="new"
          control={s.form.control}
          name="bio"
          label={t('providers.bioLabel')}
          placeholder={t('providers.bioPlaceholder')}
          multiline
          maxLength={BIO_MAX}
          isRequired={false}
          testID="provider-bio"
        />
      </View>

      <View className="mb-5">
        <WorkingHoursField value={s.hours} onChange={s.setHours} />
      </View>

      <View className="flex-row items-center justify-between rounded-lg border border-[#ECECEC] px-3 py-3">
        <View className="flex-1">
          <Text className="font-cairo-semibold text-[14px] text-[#111111]" style={RTL}>
            {t('providers.accepting')}
          </Text>
          <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]" style={RTL}>
            {t('providers.acceptingHint')}
          </Text>
        </View>
        <Switch
          testID="provider-accepting"
          value={s.accepting}
          onValueChange={s.setAccepting}
          trackColor={{ true: NAVY, false: '#D7D7D7' }}
        />
      </View>
    </View>
  );
}

/** 5. «معرض الأعمال»: optional, up to 10 photos, saved as added. */
export function PortfolioStep({ s }: Props) {
  const photos = s.profile?.portfolio ?? [];
  const full = photos.length >= PORTFOLIO_MAX;
  return (
    <View className="w-full">
      <Hint text={t('providers.portfolioHint', { max: PORTFOLIO_MAX, n: photos.length })} />
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        {photos.map((url) => (
          <View key={url} className="h-[96px] w-[96px] overflow-hidden rounded-lg">
            <Image source={{ uri: url }} style={{ width: 96, height: 96 }} contentFit="cover" />
            <TouchableOpacity
              testID="provider-portfolio-remove"
              accessibilityLabel={t('companyApp.portfolio.deletePhoto')}
              onPress={() => void s.removePortfolio(url)}
              className="absolute left-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60"
            >
              <Feather name="x" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ))}
        {!full && (
          <TouchableOpacity
            testID="provider-portfolio-add"
            activeOpacity={0.8}
            disabled={s.saving}
            onPress={() => choosePhoto((image) => void s.addPortfolio([image]), { name: 'work.jpg' })}
            className="h-[96px] w-[96px] items-center justify-center rounded-lg border border-dashed border-[#D7D7D7] bg-white"
          >
            <Feather name="plus" size={24} color={NAVY} />
            <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]">{t('providers.addPhoto')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/** 6. «تحقق الهوية»: the civil ID's two sides, a selfie, its number. */
export function IdentityStep({ s }: Props) {
  const saved = s.checkSaved;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return (
    <View className="w-full">
      <View className="mb-5 flex-row items-start rounded-lg bg-[#FAF2DB] p-3" style={{ gap: 8 }}>
        <Feather name="lock" size={16} color={NAVY} />
        <Text
          className="flex-1 font-cairo-medium text-[12px] leading-[19px] text-[#111111]"
          style={RTL}
        >
          {t('providers.idPrivacy')}
        </Text>
      </View>

      {saved && (
        <Hint text={t('providers.idUploaded')} />
      )}

      <View className="mb-4 flex-row" style={{ gap: 8 }}>
        <PhotoSlot
          testID="provider-id-front"
          label={t('providers.idFront')}
          image={s.front}
          saved={saved}
          error={s.errors.front}
          onPress={() => choosePhoto(s.setFront, { name: 'civil-id-front.jpg' })}
        />
        <PhotoSlot
          testID="provider-id-back"
          label={t('providers.idBack')}
          image={s.back}
          saved={saved}
          error={s.errors.back}
          onPress={() => choosePhoto(s.setBack, { name: 'civil-id-back.jpg' })}
        />
        <PhotoSlot
          testID="provider-id-selfie"
          label={t('providers.selfie')}
          icon="user"
          image={s.selfie}
          saved={saved}
          error={s.errors.selfie}
          onPress={() => choosePhoto(s.setSelfie, { name: 'selfie.jpg', front: true })}
        />
      </View>

      <FormInput
        variant="new"
        control={s.form.control}
        name="civilId"
        label={t('providers.fieldLabels.civilIdNumber')}
        placeholder={t('providers.civilIdPlaceholder')}
        keyboardType="number-pad"
        maxLength={12}
        isRequired={!saved}
        testID="provider-civil-id"
      />

      <DateField
        testID="provider-civil-id-expiry"
        label={t('providers.expiryLabel')}
        placeholder={t('companyApp.verify.pickExpiry')}
        value={s.civilIdExpiry}
        onChange={s.setCivilIdExpiry}
        minimumDate={tomorrow}
        error={s.errors.civilIdExpiry}
      />

      <CheckRow
        testID="provider-declaration"
        label={DECLARATION}
        checked={s.declaration}
        onPress={() => s.setDeclaration(!s.declaration)}
      />
      <ErrorText message={s.errors.declaration} />
    </View>
  );
}

function ReviewSection({
  title,
  step,
  s,
  children,
}: {
  title: string;
  step: ProviderStep;
  s: ProviderSignup;
  children: React.ReactNode;
}) {
  return (
    <View className="mb-3 rounded-lg border border-[#ECECEC] p-3">
      <View className="mb-1 flex-row items-center justify-between">
        <Text className="font-cairo-semibold text-[14px] text-[#111111]" style={RTL}>
          {title}
        </Text>
        <TouchableOpacity testID={`provider-review-edit-${step}`} onPress={() => s.go(step)}>
          <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('officeApp.edit')}</Text>
        </TouchableOpacity>
      </View>
      {children}
    </View>
  );
}

function Line({ text }: { text: string }) {
  return (
    <Text className="font-cairo-medium text-[13px] leading-[21px] text-[#6B6A6A]" style={RTL}>
      {text}
    </Text>
  );
}

/** 7. «مراجعة الطلب»: everything, each part with «تعديل». */
export function ReviewStep({ s }: Props) {
  const p = s.profile;
  const label = (id: string) => s.trades.find((t) => t.id === id)?.label ?? id;
  const serviceLabel = (id: string) =>
    s.trades.flatMap((t) => t.services).find((x) => x.id === id)?.label ?? id;
  const week = s.hours ? summarizeWeek(s.hours) : [];
  const { experience, bio, name } = s.form.getValues();
  return (
    <View className="w-full">
      <ReviewSection title={STEP_TITLES.personal} step="personal" s={s}>
        <Line text={name} />
        <Line text={t('providers.review.birthDate', { value: formatDate(s.birthDate) || '—' })} />
        <Line text={p?.avatarUrl ? t('providers.review.avatarAdded') : t('providers.review.avatarMissing')} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.trades} step="trades" s={s}>
        <Line text={t('providers.review.mainTrade', { value: s.mainTrade ? label(s.mainTrade) : '—' })} />
        {s.extraTrades.length > 0 && (
          <Line text={t('providers.review.extraTrades', { value: s.extraTrades.map(label).join(t('bstories.listSeparator')) })} />
        )}
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.services} step="services" s={s}>
        <Line text={s.services.map(serviceLabel).join(t('bstories.listSeparator')) || '—'} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.work} step="work" s={s}>
        <Line text={t('providers.review.areas', { value: s.areas.map(serviceAreaName).join(t('bstories.listSeparator')) || '—' })} />
        <Line text={t('providers.review.experience', { value: experience || '—' })} />
        {!!bio && <Line text={bio} />}
        {week.map((w) => (
          <Line key={w.days} text={`${w.days}: ${w.hours}`} />
        ))}
        <Line text={t('providers.review.accepting', { value: s.accepting ? t('common.yes') : t('common.no') })} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.portfolio} step="portfolio" s={s}>
        <Line text={t('providers.review.photos', { n: p?.portfolio.length ?? 0 })} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.identity} step="identity" s={s}>
        <Line text={s.checkSaved ? t('providers.review.idUploaded') : t('providers.review.notDone')} />
      </ReviewSection>
    </View>
  );
}
