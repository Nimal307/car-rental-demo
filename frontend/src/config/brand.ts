// Company details shown across the site. Change them here only.

export const BRAND = {
  name: "Spring Car Hire",
  tagline: "Explore the Seychelles at your own pace",
  foundedYear: 2014,
  address: "Glacis, Mahé, Seychelles",
  phone: "+248 123 4567",
  email: "bookings@springcarhire.sc",
  logos: {
    header: "/img/header-logo.png",
    footer: "/img/logo.png",
    animated: "/img/logo-animated.gif",
  },
  socials: [
    { label: "Phone", href: "tel:+2481234567", icon: "/img/icons/phone.svg" },
    { label: "WhatsApp", href: "https://wa.me/2481234567", icon: "/img/icons/whatsapp.svg" },
    { label: "Email", href: "mailto:bookings@springcarhire.sc", icon: "/img/icons/mail.svg" },
    { label: "Facebook", href: "https://facebook.com", icon: "/img/icons/facebook.svg" },
  ],
  paymentIcons: [
    { label: "Euro", icon: "/img/icons/euro.svg" },
    { label: "Visa", icon: "/img/icons/visa.svg" },
    { label: "Mastercard", icon: "/img/icons/mastercard.svg" },
  ],
} as const;
