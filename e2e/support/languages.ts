export type Language = 'he' | 'en' | 'ar'

export type LanguageCopy = {
  code: Language
  browserLocale: string
  dir: 'rtl' | 'ltr'
  optionName: string
  switcherLabel: string
  /** Accessible name of the header's department navigation. */
  mainNavigation: string
  /** Footer link to the category list (the header lists the departments themselves). */
  allCategories: string
  homeHeading: RegExp
  categoriesTitle: string
  categoriesPageTitle: string
  loadMore: string
  addToCart: string
  added: string
  cart: string
  cartWithOne: string
  cartWithTwo: string
  cartTitle: string
  emptyCart: string
  summary: string
  increase: string
  removeLabel: (name: string) => string
  color: string
  size: string
}

export const LANGUAGES: Record<Language, LanguageCopy> = {
  he: {
    code: 'he',
    browserLocale: 'he-IL',
    dir: 'rtl',
    optionName: 'עברית',
    switcherLabel: 'שפה',
    mainNavigation: 'ראשי',
    allCategories: 'כל הקטגוריות',
    homeHeading: /^ברוכים הבאים אל\s*Clothing Store$/,
    categoriesTitle: 'קנייה לפי קטגוריה',
    categoriesPageTitle: 'קטגוריות',
    loadMore: 'הצגת עוד',
    addToCart: 'הוספה לעגלה',
    added: 'נוסף לעגלה',
    cart: 'עגלה',
    cartWithOne: 'עגלה, פריט אחד',
    cartWithTwo: 'עגלה, 2 פריטים',
    cartTitle: 'העגלה שלך',
    emptyCart: 'העגלה שלך ריקה',
    summary: 'סיכום',
    increase: 'הגדלת כמות',
    removeLabel: (name) => `הסרת ${name}`,
    color: 'צבע',
    size: 'מידה',
  },
  en: {
    code: 'en',
    browserLocale: 'en-US',
    dir: 'ltr',
    optionName: 'English',
    switcherLabel: 'Language',
    mainNavigation: 'Main',
    allCategories: 'All categories',
    homeHeading: /^Welcome to\s*Clothing Store$/,
    categoriesTitle: 'Shop by category',
    categoriesPageTitle: 'Categories',
    loadMore: 'Load more',
    addToCart: 'Add to cart',
    added: 'Added to cart',
    cart: 'Cart',
    cartWithOne: 'Cart, 1 item',
    cartWithTwo: 'Cart, 2 items',
    cartTitle: 'Your cart',
    emptyCart: 'Your cart is empty',
    summary: 'Summary',
    increase: 'Increase quantity',
    removeLabel: (name) => `Remove ${name}`,
    color: 'Color',
    size: 'Size',
  },
  ar: {
    code: 'ar',
    browserLocale: 'ar',
    dir: 'rtl',
    optionName: 'العربية',
    switcherLabel: 'اللغة',
    mainNavigation: 'الرئيسية',
    allCategories: 'جميع الفئات',
    homeHeading: /^مرحبًا بكم في\s*Clothing Store$/,
    categoriesTitle: 'تسوّق حسب الفئة',
    categoriesPageTitle: 'الفئات',
    loadMore: 'عرض المزيد',
    addToCart: 'أضف إلى السلة',
    added: 'تمت الإضافة إلى السلة',
    cart: 'السلة',
    cartWithOne: 'السلة، منتج واحد',
    cartWithTwo: 'السلة، منتجان',
    cartTitle: 'سلة التسوق',
    emptyCart: 'سلتك فارغة',
    summary: 'الملخص',
    increase: 'زيادة الكمية',
    removeLabel: (name) => `إزالة ${name}`,
    color: 'اللون',
    size: 'المقاس',
  },
}

export const ALL_LANGUAGES = Object.values(LANGUAGES)

export const LANGUAGE_STORAGE_KEY = 'clothing-store.language'

export const EASTERN_ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/
