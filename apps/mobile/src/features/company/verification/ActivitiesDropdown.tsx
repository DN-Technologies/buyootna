import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { CheckboxOffIcon, CheckboxOnIcon } from '@/assets/icons/company-add';
import DropdownField from '@/features/company/components/add-service/DropdownField';
import { serviceName,SPECIALTIES } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { activityName,joinActivities, OFFICE_ACTIVITIES, toggleActivity } from './activities';

// The verification forms' fields (Figma 10541:181051): 8px corners
const RADIUS = 8;

/**
 * «النشاط» on the verification forms (Figma 11313:200628 closed,
 * 11312:200447 open): an office ticks one or more of its activities in the
 * panel, the field shows them «، »-joined.
 */
export function OfficeActivitiesDropdown({
  selected,
  onChange,
  label = t('officeApp.profile.activity'),
}: {
  selected: string[];
  onChange: (activities: string[]) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownField
      testID="verification-activities"
      label={label}
      placeholder={t('companyApp.verify.chooseActivity')}
      value={OFFICE_ACTIVITIES.filter((a) => selected.includes(a)).map(activityName).join(t('companyApp.verify.listSep'))}
      isOpen={open}
      onToggle={() => setOpen((o) => !o)}
      radius={RADIUS}
    >
      <View className="gap-2">
        {OFFICE_ACTIVITIES.map((activity) => {
          const checked = selected.includes(activity);
          return (
            <TouchableOpacity
              key={activity}
              testID={`office-activity-${activity}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={activityName(activity)}
              activeOpacity={0.7}
              onPress={() => onChange(toggleActivity(selected, activity))}
              className="h-9 flex-row items-center gap-1 rounded-[20px] border border-[#D7D7D7] pl-4 pr-5"
            >
              <Text
                className="flex-1 font-cairo-medium text-[14px] text-[#111111]"
                style={{ lineHeight: 21, ...TEXT_DIR }}
              >
                {activityName(activity)}
              </Text>
              {checked ? <CheckboxOnIcon /> : <CheckboxOffIcon />}
            </TouchableOpacity>
          );
        })}
      </View>
    </DropdownField>
  );
}

/** A company without a registered specialty (older accounts) picks one. */
export function SpecialtyDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (specialty: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownField
      testID="verification-activity"
      label={t('officeApp.profile.activity')}
      placeholder={t('companyApp.verify.activityPlaceholder')}
      value={value ? serviceName(value) : value}
      isOpen={open}
      onToggle={() => setOpen((o) => !o)}
      radius={RADIUS}
      // Optional for a company (only the number and image are required)
      required={false}
    >
      {SPECIALTIES.map((specialty) => (
        <TouchableOpacity
          key={specialty}
          testID={`verification-activity-${specialty}`}
          activeOpacity={0.7}
          onPress={() => {
            onChange(specialty);
            setOpen(false);
          }}
          className="h-9 justify-center p-2"
        >
          <Text
            className={`font-cairo-medium text-[13px] ${
              value === specialty ? 'text-[#15304D]' : 'text-[#111111]'
            }`}
            style={{ lineHeight: 20, ...TEXT_DIR }}
          >
            {serviceName(specialty)}
          </Text>
        </TouchableOpacity>
      ))}
    </DropdownField>
  );
}

/**
 * A value that can't be changed here, greyed with a padlock (Figma
 * 10541:181415): the registered specialty, or a renewal's activity.
 */
export function LockedDropdown({
  testID,
  label,
  value,
}: {
  testID: string;
  label: string;
  value: string;
}) {
  return (
    <DropdownField
      testID={testID}
      label={label}
      placeholder=""
      value={value}
      isOpen={false}
      onToggle={() => undefined}
      locked
      required={false}
      radius={RADIUS}
      borderWidth={0.5}
    >
      {null}
    </DropdownField>
  );
}
