import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Linking, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';

import { openUrlThrottled } from '@/shared/utils/openUrl';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import type { CheckoutResult } from '../useCheckout';

interface PaymentResultModalProps {
  result: CheckoutResult;
  // Success: leave the screen; failure: back to the payment screen
  onClose: () => void;
  onRetry: () => void;
}

const GIFT_MESSAGE =
  'نعتذر، الدفع الإلكتروني متوقف مؤقتاً بسبب عطل لدى بوابة الدفع. أهديناك إعلاناً مجانياً واحداً أُضيف إلى رصيدك، ويمكنك نشره الآن.';
const FAILED_MESSAGE =
  'لم نتمكن من إتمام عملية الدفع. يرجى المحاولة مرة أخرى أو اختيار طريقة دفع مختلفة.';

/** The WhatsApp app, or wa.me in the browser when it isn't installed. */
function openWhatsApp(phone: string) {
  openUrlThrottled(`whatsapp://send?phone=${phone}`).catch(() => {
    void Linking.openURL(`https://wa.me/${phone}`);
  });
}

function texts(result: NonNullable<CheckoutResult>) {
  switch (result.kind) {
    case 'success':
      return { title: 'تم الدفع بنجاح', message: result.message };
    case 'gift':
      return { title: 'هدية من بيوتنا', message: GIFT_MESSAGE };
    case 'outage':
      return { title: 'نعتذر عن هذا العطل', message: result.message };
    default:
      return { title: 'تعذر إتمام الدفع', message: FAILED_MESSAGE };
  }
}

/**
 * «تعذر إتمام الدفع» (Figma 5576:144549) with «إغلاق» / «إعادة المحاولة»,
 * and «تم الدفع بنجاح» (Figma 5576:144886), closed by a tap.
 */
export default function PaymentResultModal({ result, onClose, onRetry }: PaymentResultModalProps) {
  // A gift reads as a success: the ad is already in the wallet
  const success = result?.kind === 'success' || result?.kind === 'gift';
  const outage = result?.kind === 'outage' ? result : null;
  const { title, message } = result ? texts(result) : { title: '', message: '' };
  return (
    <Modal visible={!!result} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        testID="checkout-result-backdrop"
        className="flex-1 items-center justify-center px-[16px]"
        style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
        onPress={success ? onClose : undefined}
      >
        <View
          testID={
            outage
              ? 'checkout-result-outage'
              : success
                ? `checkout-result-${result?.kind}`
                : 'checkout-result-failed'
          }
          className="w-full max-w-[343px] items-center rounded-[6px] bg-white p-[18px]"
          style={{ gap: 20 }}
        >
          <View
            className="size-[40px] items-center justify-center rounded-full p-[4px]"
            style={{ borderWidth: 3, borderColor: success ? '#018B1B' : '#9C1E28' }}
          >
            <Image
              source={
                success
                  ? require('@/assets/icons/checkout/success-check.svg')
                  : require('@/assets/icons/checkout/failed-x.svg')
              }
              style={{ width: success ? 15.3 : 12, height: 12 }}
              contentFit="contain"
            />
          </View>
          <View className="w-full" style={{ gap: 8 }}>
            <Text
              className="text-center font-cairo-bold text-[16px]"
              style={{
                color: success ? '#111111' : '#9C1E28',
                lineHeight: 26,
                ...TEXT_DIR,
              }}
            >
              {title}
            </Text>
            <Text
              testID="checkout-result-message"
              className="text-center font-cairo-medium text-[14px] text-[#111111]"
              // Cairo needs a 24px line at 14px, and Arabic no letter
              // spacing: the two lines ran into each other (owner)
              style={{ lineHeight: 24, ...TEXT_DIR }}
            >
              {message}
            </Text>
          </View>
          {outage && (
            <View className="w-full flex-row" style={{ gap: 8 }}>
              <TouchableOpacity
                testID="checkout-whatsapp"
                onPress={() => openWhatsApp(outage.whatsapp)}
                className="h-[40px] flex-1 flex-row items-center justify-center rounded-[24px] bg-[#25D366] px-[12px]"
                style={{ gap: 6 }}
              >
                <FontAwesome name="whatsapp" size={18} color="white" />
                <Text className="font-cairo-semibold text-[14px] text-white">تواصل عبر واتساب</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="checkout-close"
                onPress={onClose}
                className="h-[40px] flex-1 items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white px-[20px]"
              >
                <Text className="font-cairo-semibold text-[14px] text-[#111111]">إغلاق</Text>
              </TouchableOpacity>
            </View>
          )}
          {!success && !outage && (
            <View className="w-full flex-row" style={{ gap: 8 }}>
              <TouchableOpacity
                testID="checkout-retry"
                onPress={onRetry}
                className="h-[40px] flex-1 items-center justify-center rounded-[24px] bg-[#15304D] px-[20px]"
              >
                <Text className="font-cairo-semibold text-[14px] text-white">إعادة المحاولة</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="checkout-close"
                onPress={onClose}
                className="h-[40px] flex-1 items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white px-[20px]"
              >
                <Text className="font-cairo-semibold text-[14px] text-[#111111]">إغلاق</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Pressable>
    </Modal>
  );
}
