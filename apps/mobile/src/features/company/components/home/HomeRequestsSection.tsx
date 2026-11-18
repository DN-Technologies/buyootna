import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, View } from 'react-native';

import RequestReplySheet from '../requests/RequestReplySheet';
import type { CompanyRequestItem } from '../requests/types';
import CompanyRequestCard from './CompanyRequestCard';
import SectionHeader from './SectionHeader';

// The home shows a taste of each list; "عرض الكل" opens the rest
const MAX_CARDS = 5;

interface HomeRequestsSectionProps {
  title: string;
  variant: 'company' | 'public';
  requests: CompanyRequestItem[];
}

/**
 * "طلبات خاصة بالشركة" / "طلبات عامة": a title row and a sideways list of
 * cards that runs off the screen edge. Renders nothing without requests,
 * as in the Figma frames of a company nobody has written to yet.
 */
export default function HomeRequestsSection({
  title,
  variant,
  requests,
}: HomeRequestsSectionProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // «الرد» / «ارسال عرض»: the reply sheet, as on «الطلبات» (QA: it opened
  // a chat instead)
  const replySheetRef = useRef<BottomSheetModal>(null);
  const [replyTo, setReplyTo] = useState<CompanyRequestItem | null>(null);
  const openReply = (request: CompanyRequestItem) => {
    setReplyTo(request);
    replySheetRef.current?.present();
  };

  if (requests.length === 0) return null;

  return (
    <View testID={`home-requests-${variant}`} className="gap-3">
      <View className="px-4">
        <SectionHeader
          title={title}
          // On this section's list: «طلبات عامة» opened on the private one (QA)
          onPressViewAll={() =>
            router.push({
              pathname: '/(company)/company-requests',
              params: { scope: variant },
            })
          }
        />
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={requests.slice(0, MAX_CARDS)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        renderItem={({ item }) => (
          <CompanyRequestCard
            request={item}
            variant={variant}
            onReply={openReply}
            onDetails={(request) =>
              router.push(`/(company)/(requests)/${request.id}`)
            }
          />
        )}
      />
      <RequestReplySheet
        ref={replySheetRef}
        request={replyTo}
        // The home's lists come from the dashboard: «تم الرد» shows there too
        onSent={() =>
          void queryClient.invalidateQueries({ queryKey: ['companyDashboard'] })
        }
      />
    </View>
  );
}
