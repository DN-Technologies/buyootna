import { Feather } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useScrollToTop } from '@react-navigation/native';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SortingIcon } from '@/assets/icons/activity';
import {
  FilterHorizontalIcon,
  HomeSearchIcon,
} from '@/assets/icons/home/header';
import CompanyListCard from '@/features/individual/components/companies/CompanyListCard';
import {
  type CompanySort,
  feedService,
} from '@/features/individual/services/feed.service';
import { useStoryRings } from '@/features/stories/hooks/useStoryRings';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import QuoteRequestModal from '@/shared/components/company/QuoteRequestModal';
import CompanyFilterSheet, {
  companyFilterCount,
  type CompanyFilters,
  EMPTY_COMPANY_FILTERS,
} from '@/shared/components/filters/CompanyFilterSheet';
import RadioSelectionSheet, {
  type RadioOption,
} from '@/shared/components/profile/RadioSelectionSheet';
import CompanySkeleton from '@/shared/components/skeletons/CompanySkeleton';
import { useAuthGuard } from '@/shared/hooks/auth/useAuthGuard';
import { useDebounce } from '@/shared/hooks/device/useDebounce';
import { useTabBarHeight } from '@/shared/hooks/device/useTabBarHeight';
import { useCompanyDetails } from '@/shared/hooks/providers/useCompanyDetails';
import { useProviderFavorites } from '@/shared/hooks/providers/useProviderFavorites';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { openChatWith } from '@/shared/utils/openChat';
import { BACK_CHEVRON, INPUT_ALIGN_CLASS } from '@/shared/utils/rtlText';

// الترتيب حسب options (design); الكل is the default newest-first order
const COMPANY_SORT_OPTIONS: RadioOption[] = [
  { label: t('common.all'), value: 'NEWEST' },
  { label: t('activity.sort.ratingDesc'), value: 'RATING_DESC' },
  { label: t('activity.sort.ratingAsc'), value: 'RATING_ASC' },
  { label: t('discover.companies.mostProjects'), value: 'PROJECTS_DESC' },
];

export default function CompaniesScreen() {
  const router = useRouter();
  const { scrollContentBottomPadding } = useTabBarHeight();
  const { guardAction, authSheetRef } = useAuthGuard();
  const quoteModalRef = useRef<BottomSheetModal>(null);
  const filterSheetRef = useRef<BottomSheetModal>(null);
  const sortSheetRef = useRef<BottomSheetModal>(null);
  const listRef = useRef<FlashListRef<any>>(null);
  useScrollToTop(listRef);

  const [searchText, setSearchText] = useState('');
  const debouncedSearchText = useDebounce(searchText, 400);
  const [sortBy, setSortBy] = useState<CompanySort>('NEWEST');

  // تصفية البحث: التخصص, نوع الخدمة, المحافظة and المنطقة
  const [filters, setFilters] = useState<CompanyFilters>(EMPTY_COMPANY_FILTERS);
  const categoryParam = filters.categories.length
    ? filters.categories.map((c) => c.id).join(',')
    : undefined;
  // The catalogue's Arabic (the id), never the label shown
  const specialtyParam = filters.specialties.length
    ? filters.specialties.map((s) => s.id).join(',')
    : undefined;
  // Areas narrow further than their governorates, so they win when picked
  const locationItems = filters.areas.length ? filters.areas : filters.govs;
  const locationParam = locationItems.length
    ? locationItems.map((l) => l.label).join(',')
    : undefined;
  const activeFilters = companyFilterCount(filters);
  const categoryLabel = !filters.categories.length
    ? t('discover.companies.category')
    : filters.categories.length === 1
      ? filters.categories[0].label
      : t('discover.companies.more', { first: filters.categories[0].label, n: filters.categories.length - 1 });

  const providerFavorites = useProviderFavorites();
  const [selectedCompanyName, setSelectedCompanyName] = useState(t('discover.companies.theCompany'));
  // The company asked for a quote: the request goes to it, and its own
  // services are the request types offered
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>();
  const selectedCompany = useCompanyDetails(selectedCompanyId);

  // --- Fetch companies whenever the category or search text changes ---
  const {
    data: infiniteData,
    isLoading,
    isFetchingNextPage: isLoadingMore,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: [
      'companies',
      categoryParam,
      specialtyParam,
      locationParam,
      debouncedSearchText.trim(),
      sortBy,
    ],
    queryFn: ({ pageParam }) =>
      feedService.getCompanies(
        categoryParam,
        pageParam,
        10,
        debouncedSearchText.trim() || undefined,
        sortBy,
        { specialty: specialtyParam, location: locationParam },
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasNextPage ? lastPage.meta.current + 1 : undefined,
  });

  const data = useMemo(() => {
    const combined = infiniteData?.pages.flatMap((page) => page.data) ?? [];
    const seen = new Set<string>();
    return combined.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [infiniteData]);

  const storyRingFor = useStoryRings(
    useMemo(() => data.map((c) => c.id), [data]),
  );

  const isFetchingRef = useRef(false);
  const fetchMoreData = () => {
    if (hasNextPage && !isLoadingMore && !isLoading && !isFetchingRef.current) {
      isFetchingRef.current = true;
      fetchNextPage().finally(() => {
        isFetchingRef.current = false;
      });
    }
  };

  // A company of this account (any of its personas) can't be messaged or
  // asked for a quote by the account itself
  const currentUserId = useAuthStore((state) => state.user?.id);

  // A guest is asked to sign in first (QA): the form needs an account
  const handleQuotePress = (companyId: string, companyName: string) =>
    guardAction(() => {
      setSelectedCompanyId(companyId);
      setSelectedCompanyName(companyName);
      quoteModalRef.current?.present();
    });

  const handleChatPress = (companyId: string) => {
    // Opens the chat at once; the chat screen creates the conversation.
    // With the company's persona id: an account id means the account's
    // default persona, its individual one if it has one, not the company
    guardAction(() => openChatWith(router, { recipientId: companyId }));
  };

  const renderHeader = () => (
    <View className="pb-3">
      {/* Title Row */}
      <View className="flex-row items-center justify-between py-5">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.back()}
          className="w-10"
        >
          <Feather name={BACK_CHEVRON} size={22} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('activity.favorites.tab.companies')}
        </Text>
        <View className="w-10" />
      </View>

      {/* Search + Filter + Sort Row (RTL: search on the right) */}
      <View className="mb-3 flex-row items-center gap-2">
        <View className="h-[40px] flex-1 flex-row items-center rounded-full border border-[#ECECEC] bg-[#F9FAFE] px-4">
          <HomeSearchIcon size={18} color="#989898" />
          <TextInput
            className={`h-full flex-1 ${INPUT_ALIGN_CLASS} px-2 font-cairo-medium text-[13px] text-[#111111]`}
            placeholder={t('discover.companies.search')}
            placeholderTextColor="#94A3B8"
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
          />
        </View>
        {/* تصفية البحث: التخصص, نوع الخدمة, المحافظة and المنطقة (Figma
            "services filters"); a dot while any of them is applied */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => filterSheetRef.current?.present()}
          accessibilityLabel={t('activity.filterTitle')}
          className="h-11 w-11 items-center justify-center rounded-full border border-[#ECECEC] bg-[#F8FAFC]"
        >
          <FilterHorizontalIcon size={18} color="#111111" />
          {activeFilters > 0 && (
            <View
              testID="companies-filter-active-dot"
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#15304D]"
            />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => sortSheetRef.current?.present()}
          accessibilityLabel={t('common.sortBy')}
          className="h-11 w-11 items-center justify-center rounded-full border border-[#ECECEC] bg-[#F8FAFC]"
        >
          <SortingIcon size={18} color="#111111" />
        </TouchableOpacity>
      </View>

      {/* Category Filter Trigger */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => filterSheetRef.current?.present()}
        className="h-11 flex-row items-center justify-between rounded-2xl bg-[#F8FAFC] px-4"
      >
        <Text
          className="font-cairo-medium text-[13px] text-[#111111]"
          numberOfLines={1}
        >
          {categoryLabel}
        </Text>
        <Feather name="chevron-down" size={16} color="#111111" />
      </TouchableOpacity>
    </View>
  );

  const renderEmptyComponent = () => {
    if (isLoading) {
      return (
        <View style={{ paddingTop: 10 }}>
          {[1, 2, 3].map((key) => (
            <CompanySkeleton key={key} cardWidth="100%" />
          ))}
        </View>
      );
    }
    return (
      <View className="items-center justify-center py-20">
        <Text className="mb-2 font-cairo-bold text-lg text-[#111111]">
          {t('discover.companies.none')}
        </Text>
        <Text className="text-center font-cairo-medium text-sm text-[#6B6A6A]">
          {t('discover.companies.noneHint')}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlashList
          ref={listRef}
          data={data}
          keyExtractor={(item) => item.id}
          // An element, not the function: a new component type every
          // render remounted the search TextInput on each keystroke, closing
          // the keyboard after every letter (QA)
          ListHeaderComponent={renderHeader()}
          ListEmptyComponent={renderEmptyComponent}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: scrollContentBottomPadding,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <CompanyListCard
              id={item.id}
              name={item.name}
              category={item.category}
              rating={item.rating}
              reviewsCount={item.reviewsCount}
              projectsCount={item.projectsCount}
              lastActivityAt={item.lastActivityAt}
              logoUrl={item.logoUrl}
              isVerified={item.isVerified}
              isFavorite={providerFavorites.isFavorited(item.id)}
              onPress={() => router.push(`/company/${item.id}` as any)}
              onToggleFavorite={() =>
                guardAction(() => providerFavorites.toggleFavorite(item.id))
              }
              onChatPress={() => handleChatPress(item.id)}
              onQuotePress={() => handleQuotePress(item.id, item.name)}
              isOwn={!!currentUserId && item.userId === currentUserId}
              storyRing={storyRingFor(item.id)}
            />
          )}
          onEndReached={fetchMoreData}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoadingMore ? (
              <View className="items-center py-4">
                <ActivityIndicator size="small" color="#15304D" />
              </View>
            ) : null
          }
        />
      </KeyboardAvoidingView>

      <QuoteRequestModal
        ref={quoteModalRef}
        companyName={selectedCompanyName}
        companyLogoUrl={selectedCompany.company?.logoUrl}
        services={selectedCompany.services}
        servicesLoading={selectedCompany.isLoading}
        // No services yet: the client picks from the services catalogue
        catalogFallback
        companySpecialty={selectedCompany.company?.specialty}
        // Without it the request went out as a public one, not to them
        targetIdentityId={selectedCompanyId}
      />
      <CompanyFilterSheet
        ref={filterSheetRef}
        value={filters}
        onApply={setFilters}
      />
      <RadioSelectionSheet
        ref={sortSheetRef}
        title={t('common.sortBy')}
        options={COMPANY_SORT_OPTIONS}
        selectedValue={sortBy}
        onSelect={(value) => setSortBy(value as CompanySort)}
        snapPoints={['45%']}
      />
      <AuthGuardSheet ref={authSheetRef} />
    </SafeAreaView>
  );
}
