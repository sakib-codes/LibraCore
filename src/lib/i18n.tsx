"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

export type Locale = "en" | "bn";

const LOCALE_STORAGE_KEY = "libracore-locale";

export const TRANSLATIONS = {
  en: {
    // Brand & Navigation
    "brand.name": "LibraCore",
    "nav.catalog": "Library Catalog",
    "nav.categories": "Categories",
    "nav.myLibrary": "My Library",
    "nav.adminConsole": "Admin Console",
    "nav.searchPlaceholder": "Search repository...",
    "nav.signIn": "Sign In",
    "nav.getStarted": "Get Started",
    "nav.signOut": "Sign Out",
    "nav.profile": "Profile",
    "nav.helpGuide": "Help & Guide",
    "nav.adminPortal": "Admin Portal",
    "nav.switchToBangla": "Switch language to Bangla",
    "nav.switchToEnglish": "Switch language to English",
    "nav.platformOverview": "Platform Overview",

    // Role Sidebar (Member & Admin)
    "sidebar.overview": "Overview",
    "sidebar.loans": "My Borrowed Books",
    "sidebar.holds": "Waitlist & Holds",
    "sidebar.saved": "Saved Resources",
    "sidebar.collections": "Research Collections",
    "sidebar.notebooks": "Research Notebooks",
    "sidebar.history": "Download History",
    "sidebar.requests": "Book Requests",
    "sidebar.profile": "Profile Settings",
    "sidebar.adminDashboard": "Dashboard",
    "sidebar.adminBooks": "Books & Catalog",
    "sidebar.adminCirculation": "Circulation & Loans",
    "sidebar.adminCategories": "Categories",
    "sidebar.adminUsers": "Members & Roles",
    "sidebar.adminSettings": "Library Settings",

    // Landing Page
    "landing.badge": "AI-Assisted Digital Library & Circulation Portal",
    "landing.heroTitlePrefix": "Your Intelligent",
    "landing.heroTitleHighlight": "Digital Library",
    "landing.heroTitleSuffix": "Workspace",
    "landing.heroSubtitle":
      "Organize, read, borrow, and explore your library's books, documents, and audiobooks with built-in AI search, circulation tracking, and personal reading collections.",
    "landing.enterCatalog": "Enter Library Catalog",
    "landing.startExploring": "Start Exploring",
    "landing.capabilities": "Capabilities",
    "landing.howItWorks": "How It Works",
    "landing.register": "Register",
    "landing.createAccount": "Create Account",
    "landing.cap1Tag": "Catalog",
    "landing.cap1Title": "Unified Digital Holdings",
    "landing.cap1Desc":
      "Manage PDFs, eBooks, audiobooks, and reference documents in one searchable catalog.",
    "landing.cap2Tag": "Circulation",
    "landing.cap2Title": "Loans, Holds & Renewals",
    "landing.cap2Desc":
      "Track copy availability, due dates, waitlists, and automated overdue reminders.",
    "landing.cap3Tag": "AI Librarian",
    "landing.cap3Title": "Contextual Book Q&A",
    "landing.cap3Desc":
      "Ask questions grounded in your catalog and open documents with Gemini AI.",
    "landing.featuresPill": "Core Capabilities",
    "landing.featuresTitle": "Built for Modern Library Operations",
    "landing.featuresSubtitle":
      "Everything readers and librarians need to catalog, discover, and circulate real library resources.",
    "landing.feat1Title": "AI-Assisted Discovery",
    "landing.feat1Desc":
      "Filter by category, format, publication year, and availability, or ask the AI Librarian to recommend titles from your live catalog.",
    "landing.feat2Title": "Collections & Circulation",
    "landing.feat2Desc":
      "Organize saved titles into custom reading lists, request holds when copies are checked out, and manage loans and renewals from your workspace.",
    "landing.feat3Title": "Multi-Format Reader",
    "landing.feat3Desc":
      "In-browser PDF canvas viewing, audio playback, personal page bookmarks, research notes, and one-click BibTeX citations.",
    "landing.workflowPill": "Getting Started",
    "landing.workflowTitle": "Simple Reader Workflow",
    "landing.workflowSubtitle":
      "Sign in to browse the live catalog, borrow or download materials, and save notes in your personal workspace.",
    "landing.step1Title": "Create Account",
    "landing.step1Desc":
      "Register with your email address or sign in with Google to access your personal library workspace.",
    "landing.step2Title": "Browse & Borrow",
    "landing.step2Desc":
      "Search titles by author, category, or ISBN, borrow available copies, or join the waitlist for checked-out books.",
    "landing.step3Title": "Read & Cite",
    "landing.step3Desc":
      "Open PDFs and audiobooks directly in the browser, record page bookmarks and notes, and copy BibTeX citations.",
    "landing.ctaTitle": "Ready to open the library?",
    "landing.ctaSubtitle":
      "Create an account or sign in to access the catalog, manage your reading lists, and explore titles with LibraCore AI.",
    "landing.footerCopyright": "LibraCore Digital Library.",

    // Auth
    "auth.portal": "Digital Library Portal",
    "auth.signInTab": "Sign In",
    "auth.registerTab": "Create Account",
    "auth.emailLabel": "Email Address",
    "auth.passwordLabel": "Password",
    "auth.confirmPasswordLabel": "Confirm Password",
    "auth.fullNameLabel": "Full Name",
    "auth.forgotPassword": "Forgot password?",
    "auth.rememberMe": "Remember me",
    "auth.welcomeBack": "Welcome back to LibraCore",
    "auth.welcomeBackSub": "Enter your credentials to access your library dashboard.",
    "auth.createReaderTitle": "Create Reader Account",
    "auth.createReaderSub": "Sign up to browse, borrow, and save books.",
    "auth.continueWithGoogle": "Continue with Google",
    "auth.signUpWithGoogle": "Sign up with Google",
    "auth.connectingGoogle": "Connecting to Google...",
    "auth.orContinueEmail": "Or continue with",
    "auth.heroStatement": "Access your digital library catalog and workspace.",
    "auth.noAccount": "Don't have an account?",
    "auth.haveAccount": "Already have an account?",

    // Profile Dropdown & Sidebar Headers
    "menu.workspaceSection": "Workspace",
    "menu.myWorkspace": "My Workspace",
    "menu.myWorkspaceSub": "Loans, collections & activity",
    "menu.savedBooks": "Saved Books",
    "menu.savedBooksSub": "Reading queue & bookmarks",
    "menu.profileSub": "Bio, preferences & security",
    "menu.helpSub": "Guide, shortcuts & support",
    "menu.systemSection": "Administration",
    "menu.adminSub": "Catalog, circulation & members",
    "sidebar.navHeader": "Navigation",
    "sidebar.adminHeader": "Admin Panel",
    "sidebar.memberWorkspace": "My Library",
    "sidebar.adminControlPanel": "Admin Control Panel",
    "sidebar.exploreLibrary": "Explore Library",

    // Catalog & Categories
    "catalog.title": "Library Catalog",
    "catalog.featuredWorks": "Featured Works",
    "catalog.editorsPick": "Highlighted",
    "catalog.read": "Read",
    "catalog.activeFilters": "Active Filters:",
    "catalog.showingPrefix": "Showing",
    "catalog.showingSuffix": "catalog titles",
    "catalog.searchPlaceholder": "Search books, authors, ISBN, or topics...",
    "catalog.allCategories": "All Categories",
    "catalog.allFormats": "All Formats",
    "catalog.featured": "Featured",
    "catalog.noBooksTitle": "No Books Found",
    "catalog.noBooksDesc": "Try adjusting your search or filters, or upload new books from the Admin Console.",
    "catalog.uploadNew": "Upload Book",
    "categories.title": "Categories",
    "categories.subtitle": "Browse library holdings grouped by subject and format.",
    "categories.searchAll": "Search All Books",
    "categories.emptyTitle": "No Categories Defined",
    "categories.explore": "Browse Books",
    "categories.resource": "Resource",
    "categories.resources": "Resources",

    // Chat Widget
    "chat.askAi": "Ask AI Librarian",
    "chat.title": "LibraCore AI Librarian",
    "chat.subtitle": "Ask about books, topics, or library policies",
    "chat.placeholder": "Ask the AI Librarian...",

    // Footer
    "footer.rights": "LibraCore Digital Library",
  },
  bn: {
    // Brand & Navigation
    "brand.name": "লিব্রাকোর",
    "nav.catalog": "লাইব্রেরি ক্যাটালগ",
    "nav.categories": "ক্যাটাগরি",
    "nav.myLibrary": "আমার লাইব্রেরি",
    "nav.adminConsole": "অ্যাডমিন কনসোল",
    "nav.searchPlaceholder": "বই বা লেখক খুঁজুন...",
    "nav.signIn": "লগইন",
    "nav.getStarted": "শুরু করুন",
    "nav.signOut": "লগআউট",
    "nav.profile": "প্রোফাইল",
    "nav.helpGuide": "সহায়তা ও নির্দেশিকা",
    "nav.adminPortal": "অ্যাডমিন পোর্টাল",
    "nav.switchToBangla": "ভাষা বাংলায় পরিবর্তন করুন",
    "nav.switchToEnglish": "Switch language to English",
    "nav.platformOverview": "প্ল্যাটফর্ম পরিচিতি",

    // Role Sidebar (Member & Admin)
    "sidebar.overview": "সারসংক্ষেপ",
    "sidebar.loans": "ধার নেওয়া বই",
    "sidebar.holds": "অপেক্ষমাণ তালিকা",
    "sidebar.saved": "সংরক্ষিত বই",
    "sidebar.collections": "আমার কালেকশন",
    "sidebar.notebooks": "নোটবুক ও বুকমার্ক",
    "sidebar.history": "ডাউনলোড ইতিহাস",
    "sidebar.requests": "বইয়ের অনুরোধ",
    "sidebar.profile": "প্রোফাইল সেটিংস",
    "sidebar.adminDashboard": "ড্যাশবোর্ড",
    "sidebar.adminBooks": "বই ও ক্যাটালগ",
    "sidebar.adminCirculation": "ধার ও ফেরত ব্যবস্থাপনা",
    "sidebar.adminCategories": "ক্যাটাগরি",
    "sidebar.adminUsers": "সদস্য ও ভূমিকা",
    "sidebar.adminSettings": "লাইব্রেরি সেটিংস",

    // Landing Page
    "landing.badge": "এআই-চালিত ডিজিটাল লাইব্রেরি ও সার্কুলেশন পোর্টাল",
    "landing.heroTitlePrefix": "আপনার স্মার্ট",
    "landing.heroTitleHighlight": "ডিজিটাল লাইব্রেরি",
    "landing.heroTitleSuffix": "ওয়ার্কস্পেস",
    "landing.heroSubtitle":
      "বিল্ট-ইন এআই অনুসন্ধান, ধার ও ফেরত ট্র্যাকিং এবং ব্যক্তিগত রিডিং কালেকশনের মাধ্যমে আপনার লাইব্রেরির বই, ডকুমেন্ট ও অডিওবুক সহজে পড়ুন এবং পরিচালনা করুন।",
    "landing.enterCatalog": "লাইব্রেরি ক্যাটালগে প্রবেশ করুন",
    "landing.startExploring": "ঘুরে দেখুন",
    "landing.capabilities": "সুবিধাসমূহ",
    "landing.howItWorks": "কীভাবে কাজ করে",
    "landing.register": "নিবন্ধন",
    "landing.createAccount": "অ্যাকাউন্ট তৈরি করুন",
    "landing.cap1Tag": "ক্যাটালগ",
    "landing.cap1Title": "সমন্বিত ডিজিটাল সংগ্রহশালা",
    "landing.cap1Desc":
      "পিডিএফ, ই-বুক, অডিওবুক এবং রেফারেন্স ডকুমেন্ট এক জায়গায় সাজিয়ে রাখুন ও খুঁজুন।",
    "landing.cap2Tag": "সার্কুলেশন",
    "landing.cap2Title": "বই ধার, হোল্ড ও নবায়ন",
    "landing.cap2Desc":
      "বইয়ের কপি, ফেরতের তারিখ, ওয়েটলিস্ট এবং স্বয়ংক্রিয় রিমাইন্ডার সহজেই পরিচালনা করুন।",
    "landing.cap3Tag": "এআই লাইব্রেরিয়ান",
    "landing.cap3Title": "বইভিত্তিক এআই প্রশ্নোত্তর",
    "landing.cap3Desc":
      "আপনার লাইব্রেরির বই ও ডকুমেন্ট থেকে জেমিনি এআই-এর মাধ্যমে সরাসরি উত্তর পান।",
    "landing.featuresPill": "মূল বৈশিষ্ট্য",
    "landing.featuresTitle": "আধুনিক লাইব্রেরি পরিচালনার জন্য তৈরি",
    "landing.featuresSubtitle":
      "পাঠক ও লাইব্রেরিয়ানদের জন্য বই সংরক্ষণ, অনুসন্ধান এবং আদান-প্রদানের সম্পূর্ণ সমাধান।",
    "landing.feat1Title": "এআই-সহায়িত অনুসন্ধান",
    "landing.feat1Desc":
      "ক্যাটাগরি, ফরম্যাট, প্রকাশনার বছর অনুযায়ী বই খুঁজুন অথবা এআই লাইব্রেরিয়ানের কাছে পরামর্শ চান।",
    "landing.feat2Title": "কালেকশন ও সার্কুলেশন",
    "landing.feat2Desc":
      "পছন্দের বইগুলো কাস্টম কালেকশনে সাজান, বই ধার নিন, ওয়েটলিস্টে যুক্ত হোন এবং নবায়ন করুন।",
    "landing.feat3Title": "মাল্টি-ফরম্যাট রিডার",
    "landing.feat3Desc":
      "ব্রাউজারেই পিডিএফ পড়ুন, অডিওবুক শুনুন, পৃষ্ঠা বুকমার্ক করুন, নোট রাখুন এবং BibTeX সাইটেশন কপি করুন।",
    "landing.workflowPill": "শুরু করার নিয়ম",
    "landing.workflowTitle": "সহজ পাঠক প্রক্রিয়া",
    "landing.workflowSubtitle":
      "লগইন করে লাইভ ক্যাটালগ দেখুন, বই ধার বা ডাউনলোড করুন এবং আপনার নোট সংরক্ষণ করুন।",
    "landing.step1Title": "অ্যাকাউন্ট তৈরি করুন",
    "landing.step1Desc":
      "আপনার ইমেইল অথবা গুগল অ্যাকাউন্ট দিয়ে সহজেই নিবন্ধন বা লগইন করুন।",
    "landing.step2Title": "বই খুঁজুন ও ধার নিন",
    "landing.step2Desc":
      "লেখক, ক্যাটাগরি বা ISBN দিয়ে বই খুঁজুন, উপলব্ধ কপি ধার নিন অথবা ওয়েটলিস্টে যুক্ত হোন।",
    "landing.step3Title": "পড়ুন ও সাইটেশন নিন",
    "landing.step3Desc":
      "সরাসরি ব্রাউজারে পিডিএফ ও অডিওবুক উপভোগ করুন, নোট লিখুন এবং সাইটেশন কপি করুন।",
    "landing.ctaTitle": "লাইব্রেরি ঘুরে দেখতে প্রস্তুত?",
    "landing.ctaSubtitle":
      "ক্যাটালগ দেখতে, রিডিং লিস্ট সাজাতে এবং লিব্রাকোর এআই ব্যবহার করতে এখনই অ্যাকাউন্ট তৈরি করুন বা লগইন করুন।",
    "landing.footerCopyright": "লিব্রাকোর ডিজিটাল লাইব্রেরি।",

    // Auth
    "auth.portal": "ডিজিটাল লাইব্রেরি পোর্টাল",
    "auth.signInTab": "লগইন",
    "auth.registerTab": "অ্যাকাউন্ট তৈরি",
    "auth.emailLabel": "ইমেইল ঠিকানা",
    "auth.passwordLabel": "পাসওয়ার্ড",
    "auth.confirmPasswordLabel": "পাসওয়ার্ড নিশ্চিত করুন",
    "auth.fullNameLabel": "পূর্ণ নাম",
    "auth.forgotPassword": "পাসওয়ার্ড ভুলে গেছেন?",
    "auth.rememberMe": "মনে রাখুন",
    "auth.welcomeBack": "লিব্রাকোরে স্বাগতম",
    "auth.welcomeBackSub": "আপনার লাইব্রেরি ড্যাশবোর্ডে প্রবেশ করতে লগইন করুন।",
    "auth.createReaderTitle": "পাঠক অ্যাকাউন্ট তৈরি করুন",
    "auth.createReaderSub": "বই পড়তে, ধার নিতে ও সংরক্ষণ করতে নিবন্ধন করুন।",
    "auth.continueWithGoogle": "গুগল দিয়ে চালিয়ে যান",
    "auth.signUpWithGoogle": "গুগল দিয়ে নিবন্ধন করুন",
    "auth.connectingGoogle": "গুগলের সাথে সংযোগ হচ্ছে...",
    "auth.orContinueEmail": "অথবা",
    "auth.heroStatement": "আপনার ডিজিটাল লাইব্রেরি ক্যাটালগ ও ওয়ার্কস্পেসে প্রবেশ করুন।",
    "auth.noAccount": "অ্যাকাউন্ট নেই?",
    "auth.haveAccount": "ইতিমধ্যেই অ্যাকাউন্ট আছে?",

    // Profile Dropdown & Sidebar Headers
    "menu.workspaceSection": "ওয়ার্কস্পেস",
    "menu.myWorkspace": "আমার ওয়ার্কস্পেস",
    "menu.myWorkspaceSub": "ধার, কালেকশন ও কার্যক্রম",
    "menu.savedBooks": "সংরক্ষিত বই",
    "menu.savedBooksSub": "রিডিং লিস্ট ও বুকমার্ক",
    "menu.profileSub": "বায়ো, তথ্য ও নিরাপত্তা",
    "menu.helpSub": "নির্দেশিকা, শর্টকাট ও সহায়তা",
    "menu.systemSection": "অ্যাডমিনিস্ট্রেশন",
    "menu.adminSub": "ক্যাটালগ, সার্কুলেশন ও সদস্য",
    "sidebar.navHeader": "নেভিগেশন",
    "sidebar.adminHeader": "অ্যাডমিন প্যানেল",
    "sidebar.memberWorkspace": "আমার লাইব্রেরি",
    "sidebar.adminControlPanel": "অ্যাডমিন কন্ট্রোল প্যানেল",
    "sidebar.exploreLibrary": "লাইব্রেরি ঘুরে দেখুন",

    // Catalog & Categories
    "catalog.title": "লাইব্রেরি ক্যাটালগ",
    "catalog.featuredWorks": "নির্বাচিত বই",
    "catalog.editorsPick": "বিশেষ সংগ্রহ",
    "catalog.read": "পড়ুন",
    "catalog.activeFilters": "সক্রিয় ফিল্টার:",
    "catalog.showingPrefix": "মোট",
    "catalog.showingSuffix": "টি বই দেখানো হচ্ছে",
    "catalog.searchPlaceholder": "বই, লেখক, ISBN বা বিষয় খুঁজুন...",
    "catalog.allCategories": "সব ক্যাটাগরি",
    "catalog.allFormats": "সব ফরম্যাট",
    "catalog.featured": "নির্বাচিত",
    "catalog.noBooksTitle": "কোনো বই পাওয়া যায়নি",
    "catalog.noBooksDesc": "অন্য কীওয়ার্ড দিয়ে খুঁজুন অথবা অ্যাডমিন কনসোল থেকে নতুন বই যোগ করুন।",
    "catalog.uploadNew": "বই আপলোড করুন",
    "categories.title": "ক্যাটাগরি সমূহ",
    "categories.subtitle": "বিষয় ও ফরম্যাট অনুযায়ী লাইব্রেরির বইসমূহ ব্রাউজ করুন।",
    "categories.searchAll": "সব বই খুঁজুন",
    "categories.emptyTitle": "কোনো ক্যাটাগরি নেই",
    "categories.explore": "বই দেখুন",
    "categories.resource": "টি বই",
    "categories.resources": "টি বই",

    // Chat Widget
    "chat.askAi": "এআই লাইব্রেরিয়ান",
    "chat.title": "লিব্রাকোর এআই লাইব্রেরিয়ান",
    "chat.subtitle": "বই, বিষয় বা লাইব্রেরির নিয়ম সম্পর্কে জিজ্ঞাসা করুন",
    "chat.placeholder": "এআই লাইব্রেরিয়ানকে প্রশ্ন করুন...",

    // Footer
    "footer.rights": "লিব্রাকোর ডিজিটাল লাইব্রেরি",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyLocaleToDocument(locale: Locale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.setAttribute("data-locale", locale);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored === "bn" || stored === "en") {
        setLocaleState(stored);
        applyLocaleToDocument(stored);
      } else {
        applyLocaleToDocument("en");
      }
    } catch {
      applyLocaleToDocument("en");
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyLocaleToDocument(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {}
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === "en" ? "bn" : "en";
      applyLocaleToDocument(next);
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return TRANSLATIONS[locale][key] ?? TRANSLATIONS.en[key] ?? key;
    },
    [locale]
  );

  return (
    <LanguageContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: "en",
      setLocale: () => {},
      toggleLocale: () => {},
      t: (key) => TRANSLATIONS.en[key] ?? key,
    };
  }
  return ctx;
}
