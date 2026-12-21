import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';

export type CompanyTab = 'about' | 'services' | 'gallery';

interface CompanyTabsSwitcherProps {
  activeTab: CompanyTab;
  onTabChange: (tab: CompanyTab) => void;
}

const TABS: { id: CompanyTab; label: string }[] = [
  { id: 'about', label: t('company.about') },
  { id: 'services', label: t('company.services') },
  { id: 'gallery', label: t('company.portfolio') },
];

export default function CompanyTabsSwitcher({
  activeTab,
  onTabChange,
}: CompanyTabsSwitcherProps) {
  return (
    <View className="mb-6 flex-row items-center border-b border-gray-200">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            activeOpacity={0.8}
            onPress={() => onTabChange(tab.id)}
            className={`flex-1 items-center border-b-2 pb-3 ${
              isActive ? 'border-[#15304D]' : 'border-transparent'
            }`}
          >
            <Text
              className={`font-cairo-bold text-base ${
                isActive ? 'text-[#15304D]' : 'text-[#6B6A6A]'
              }`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
