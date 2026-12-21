import { Feather } from '@expo/vector-icons';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

import { TermsAgreement } from '@/features/auth/components/TermsAgreement';
import WorkingHoursField from '@/shared/components/profile/WorkingHoursField';
import FormInput from '@/shared/components/ui/FormInput';
import { SafeImage as Image } from '@/shared/components/ui/SafeImage';
import { pickSquareImage } from '@/shared/utils/pickImage';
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
import { TEXT_DIR } from '@/shared/utils/rtlText';

const RTL = TEXT_DIR;

export const DECLARATION =
  'أقر بأن إقامتي سارية وأنه يحق لي مزاولة هذا العمل';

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
          {photo ? 'تغيير الصورة الشخصية' : 'إضافة صورة شخصية'}
        </Text>
      </View>

      <FormInput
        variant="new"
        control={s.form.control}
        name="name"
        label="الاسم الكامل (كما في البطاقة المدنية)"
        placeholder="الاسم الكامل"
        testID="provider-name"
        maxLength={80}
      />

      <DateField
        testID="provider-birth-date"
        label="تاريخ الميلاد"
        placeholder="اختر تاريخ ميلادك"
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
      <Label text="التخصص الرئيسي" required />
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
        <Label text={`تخصصات إضافية (حتى ${EXTRA_TRADES_MAX})`} />
        <Hint text="اختياري: إن كنت تعمل في أكثر من مجال" />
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
      <Hint text="اختر الخدمات التي تقدمها، ستظهر للعملاء في ملفك" />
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
      <Label text="مناطق الخدمة" required />
      <ChipRow>
        {SERVICE_AREAS.map((area) => (
          <Chip
            key={area}
            testID={`provider-area-${area}`}
            label={area}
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
          label="سنوات الخبرة"
          placeholder="مثال: 5"
          keyboardType="number-pad"
          maxLength={2}
          isRequired={false}
          testID="provider-experience"
        />
        <FormInput
          variant="new"
          control={s.form.control}
          name="bio"
          label="نبذة عنك"
          placeholder="عرّف العملاء بخبرتك وأعمالك..."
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
            استقبال طلبات
          </Text>
          <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]" style={RTL}>
            عند الإيقاف لن تصلك طلبات جديدة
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
      <Hint text={`اختياري: أضف حتى ${PORTFOLIO_MAX} صور لأعمال سابقة (${photos.length}/${PORTFOLIO_MAX})`} />
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        {photos.map((url) => (
          <View key={url} className="h-[96px] w-[96px] overflow-hidden rounded-lg">
            <Image source={{ uri: url }} style={{ width: 96, height: 96 }} contentFit="cover" />
            <TouchableOpacity
              testID="provider-portfolio-remove"
              accessibilityLabel="حذف الصورة"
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
            <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]">إضافة صورة</Text>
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
          تُستخدم هذه الصور للتحقق من هويتك فقط، ولا تظهر لأي مستخدم. يراها فريق
          المراجعة في بيوتنا وتُحذف بعد 90 يوماً من قرار المراجعة.
        </Text>
      </View>

      {saved && (
        <Hint text="تم رفع صور هويتك. يمكنك استبدالها بإضافة صور جديدة." />
      )}

      <View className="mb-4 flex-row" style={{ gap: 8 }}>
        <PhotoSlot
          testID="provider-id-front"
          label="البطاقة المدنية (الوجه)"
          image={s.front}
          saved={saved}
          error={s.errors.front}
          onPress={() => choosePhoto(s.setFront, { name: 'civil-id-front.jpg' })}
        />
        <PhotoSlot
          testID="provider-id-back"
          label="البطاقة المدنية (الخلف)"
          image={s.back}
          saved={saved}
          error={s.errors.back}
          onPress={() => choosePhoto(s.setBack, { name: 'civil-id-back.jpg' })}
        />
        <PhotoSlot
          testID="provider-id-selfie"
          label="صورة سلفي"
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
        label="الرقم المدني"
        placeholder="12 رقماً"
        keyboardType="number-pad"
        maxLength={12}
        isRequired={!saved}
        testID="provider-civil-id"
      />

      <DateField
        testID="provider-civil-id-expiry"
        label="تاريخ انتهاء البطاقة المدنية"
        placeholder="اختر تاريخ الانتهاء"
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
          <Text className="font-cairo-semibold text-[13px] text-[#15304D]">تعديل</Text>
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
        <Line text={`تاريخ الميلاد: ${formatDate(s.birthDate) || '—'}`} />
        <Line text={p?.avatarUrl ? 'الصورة الشخصية: مضافة' : 'الصورة الشخصية: غير مضافة'} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.trades} step="trades" s={s}>
        <Line text={`الرئيسي: ${s.mainTrade ? label(s.mainTrade) : '—'}`} />
        {s.extraTrades.length > 0 && (
          <Line text={`الإضافية: ${s.extraTrades.map(label).join('، ')}`} />
        )}
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.services} step="services" s={s}>
        <Line text={s.services.map(serviceLabel).join('، ') || '—'} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.work} step="work" s={s}>
        <Line text={`مناطق الخدمة: ${s.areas.join('، ') || '—'}`} />
        <Line text={`سنوات الخبرة: ${experience || '—'}`} />
        {!!bio && <Line text={bio} />}
        {week.map((w) => (
          <Line key={w.days} text={`${w.days}: ${w.hours}`} />
        ))}
        <Line text={`استقبال طلبات: ${s.accepting ? 'نعم' : 'لا'}`} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.portfolio} step="portfolio" s={s}>
        <Line text={`${p?.portfolio.length ?? 0} صور`} />
      </ReviewSection>
      <ReviewSection title={STEP_TITLES.identity} step="identity" s={s}>
        <Line text={s.checkSaved ? 'تم رفع صور البطاقة المدنية والسلفي' : 'لم يكتمل بعد'} />
      </ReviewSection>
    </View>
  );
}
