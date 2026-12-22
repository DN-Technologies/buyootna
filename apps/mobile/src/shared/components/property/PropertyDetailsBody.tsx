import { Fragment } from 'react';
import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

export interface PropertyDetailsBodyProps {
  type: 'SALE' | 'RENT' | 'EXCHANGE';
  description: string;
  features: string[];
  // Exchange Specific
  exchangeRequirement?: string;
  // Rent Specific
  additionalCosts?: string;
  rentTerms?: string;
}

// Helper component for consistent section titles and spacing
const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View className="mb-5">
    <Text
      className="mb-2 font-cairo-semibold text-sm text-[#6B6A6A]"
      style={TEXT_DIR}
    >
      {title}
    </Text>
    {children}
  </View>
);

export default function PropertyDetailsBody({
  type,
  description,
  features,
  exchangeRequirement,
  additionalCosts,
  rentTerms,
}: PropertyDetailsBodyProps) {
  return (
    <View className="px-5">
      {/* --- 1. EXCHANGE SPECIFIC: Required Property --- */}
      {type === 'EXCHANGE' && exchangeRequirement && (
        <Section title={t('sharedUi.property.wanted')}>
          <Text
            className="font-cairo-semibold text-sm leading-6 text-[#111111]"
            style={CONTENT_TEXT}
          >
            {exchangeRequirement}
          </Text>
        </Section>
      )}

      {/* --- 2. Features Row (مزايا العقار) --- */}
      {features && features.length > 0 && (
        <Section
          title={
            type === 'EXCHANGE' ? t('sharedUi.property.featuresAllocation') : t('activity.ads.features')
          }
        >
          <View className="flex-row flex-wrap items-center">
            {features.map((feature, index) => (
              <Fragment key={index}>
                <Text
                  className="font-cairo-medium text-sm text-[#111111]"
                  style={TEXT_DIR}
                >
                  {feature}
                </Text>
                {/* Add a bullet separator between items, but not after the last one */}
                {index < features.length - 1 && (
                  <View className="mx-3 h-3.5 w-[1px] bg-[#D7D7D7]" />
                )}
              </Fragment>
            ))}
          </View>
        </Section>
      )}

      {/* --- 3. RENT SPECIFIC: Additional Costs & Terms --- */}
      {type === 'RENT' && (
        <>
          {additionalCosts && (
            <Section title={t('sharedUi.property.extraCosts')}>
              <Text
                className="font-cairo-medium text-sm leading-6 text-[#111111]"
                style={CONTENT_TEXT}
              >
                {additionalCosts}
              </Text>
            </Section>
          )}

          {rentTerms && (
            <Section title={t('sharedUi.property.rentTerms')}>
              <Text
                className="font-cairo-medium text-sm leading-6 text-[#111111]"
                style={CONTENT_TEXT}
              >
                {rentTerms}
              </Text>
            </Section>
          )}
        </>
      )}

      {/* --- 4. Main Description (الوصف) --- */}
      {type !== 'EXCHANGE' && (
        <Section title={t('activity.ads.description')}>
          <Text
            className="font-cairo-medium text-sm leading-7 text-[#111111]"
            style={CONTENT_TEXT}
          >
            {description}
          </Text>
        </Section>
      )}
    </View>
  );
}
