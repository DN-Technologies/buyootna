// «المزيد» for companies and offices (Figma 11312:196301): the icons as
// exported, each drawn at its own size (see MoreRow)
export const MORE_ICONS = {
  plans: require('@/assets/icons/business-more/plans.svg'),
  balance: require('@/assets/icons/business-more/balance.svg'),
  invoices: require('@/assets/icons/business-more/invoices.svg'),
  ads: require('@/assets/icons/business-more/ads.svg'),
  services: require('@/assets/icons/business-more/services.svg'),
  serviceRequests: require('@/assets/icons/business-more/service-requests.svg'),
  star: require('@/assets/icons/business-more/star.svg'),
  settings: require('@/assets/icons/business-more/settings.svg'),
};

// Each icon's size in the frame (the SVG's own width × height)
export const MORE_ICON_SIZE: Record<keyof typeof MORE_ICONS, [number, number]> =
  {
    plans: [17.4667, 14.1333],
    balance: [20.8333, 20.8333],
    invoices: [20, 20],
    ads: [16, 16],
    services: [16, 16],
    serviceRequests: [12.7778, 15.2778],
    star: [17.804, 17.842],
    settings: [16.5136, 17.4667],
  };

export const ROW_CHEVRON = require('@/assets/icons/business-more/row-chevron.svg');
export const CHIP_CHEVRON = require('@/assets/icons/business-more/chip-chevron.svg');
export const LICENSE_ICON = require('@/assets/icons/business-more/license.svg');
export const LOCATION_ICON = require('@/assets/icons/business-more/location.svg');
export const EDIT_ICON = require('@/assets/icons/business-more/edit.svg');
export const ONLINE_DOT = require('@/assets/icons/business-more/online-dot.svg');
export const LOGOUT_ICON = require('@/assets/icons/business-more/logout.svg');
