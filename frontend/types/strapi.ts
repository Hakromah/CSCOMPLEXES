// ─────────────────────────────────────────────
// Strapi v5 base wrappers  (flat format – no `attributes` wrapper)
// ─────────────────────────────────────────────

/** Strapi v5 rich-text block (subset we need) */
export interface StrapiRichTextBlock {
   type: string;
   children: Array<{ type: string; text: string }>;
}

export interface StrapiMediaFormat {
   url: string;
   width: number;
   height: number;
}

export interface StrapiMediaItem {
   id: number;
   url: string;
   alternativeText: string | null;
   name: string;
   mime?: string | null;
   ext?: string | null;
   size?: number | null;
   formats?: {
      thumbnail?: StrapiMediaFormat;
      small?: StrapiMediaFormat;
      medium?: StrapiMediaFormat;
      large?: StrapiMediaFormat;
   };
}

/** Strapi v5 LIST response */
export interface StrapiListResponse<T> {
   data: T[];
   meta: {
      pagination: {
         page: number;
         pageSize: number;
         pageCount: number;
         total: number;
      };
   };
}

/** Strapi v5 SINGLE-TYPE response */
export interface StrapiSingleResponse<T> {
   data: T | null;
   meta: Record<string, unknown>;
}

// ─────────────────────────────────────────────
// Collection Types  (v5 flat – fields directly on the object)
// ─────────────────────────────────────────────

/** Shared link-items component shape */
export interface StrapiLinkItem {
   id: number;
   text: string;
   visibled: boolean | null;
}

/** hero-slides collection */
export interface StrapiHeroSlide {
   id: number;
   documentId?: string;
   title: string;
   subtitle: string;
   description: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   cta_primary_label: StrapiLinkItem | null;
   cta_secondary_label: StrapiLinkItem | null;
   sort_order: number;
}

/** blog-posts collection */
export interface StrapiBlogPost {
   id: number;
   documentId?: string;
   title: string;
   excerpt: string;
   /** Rich-text from Strapi v5 (array of blocks) OR plain string */
   content: StrapiRichTextBlock[] | string;
   date: string;
   category: string;
   // cearch_text: string;
   // category_text: string;
   author: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   slug: string;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
}

/** staff-members collection */
export interface StrapiStaffMember {
   id: number;
   documentId?: string;
   name: string;
   role: string;
   email: string;
   lead_text: string;
   meet_text: string;
   bio: string;
   heading: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   is_leadership: boolean;
   is_featured: boolean;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
   sort_order: number;
}

/** testimonials collection */
export interface StrapiTestimonial {
   id: number;
   documentId?: string;
   type: string;
   quote: string;
   name: string;
   role: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
}

/** academic-programs collection */
export interface StrapiAcademicProgram {
   id: number;
   documentId?: string;
   title: string;
   slug: string;
   category: string;
   subtitle: string | null;
   description: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   content_image: StrapiMediaItem | StrapiMediaItem[] | null;
   sort_order: number;
   header: string;
   subheader: string;
   description_text: string;
   middle_text: string;
   mid_header: string;
   academic_link: Array<{ name: string; href: string }> | null;
   highlights: Array<{ id: number; text: string }> | null;
   curriculum: Array<{ id: number; subject: string; desc: string }> | null;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
   // Detail page extras
   prospectus_file: StrapiMediaItem | null;
   stat_value_1: string | null;
   stat_label_1: string | null;
   stat_value_2: string | null;
   stat_label_2: string | null;
   stat_value_3: string | null;
   stat_label_3: string | null;
}

/** gallery-items collection */
export interface StrapiGalleryItem {
   id: number;
   documentId?: string;
   title: string;
   type: 'image' | 'video';
   category: 'Études' | 'Événements' | 'Sports' | 'Campus' | 'Actualités' | 'Annonces' | "Bourses d'études" | null;
   src: StrapiMediaItem | StrapiMediaItem[] | null;
   thumbnail: StrapiMediaItem | StrapiMediaItem[] | null;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
}

/** opportunities collection */
export interface StrapiOpportunity {
   id: number;
   documentId?: string;
   index: string;
   title: string;
   header: string;
   subheader: string;

   overview_text: string;
   admission_req: string;
   ready_to_apply: string;
   dont_miss: string;
   apply_now: { name: string; href: string } | null;
   by_applying: string;

   description: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   published_date: string;
   deadline: string;
   date_number: string;
   slug: string;
   details_intro: string;
   /** New: Matching the Strapi component structure */
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | StrapiMediaItem[] | null;
   }> | null;
   /** Repeatable component: { id, text }[] */
   requirements: Array<{ id: number; text: string }> | null;
   /** Repeatable component: { id, text }[] */
   benefits: Array<{ id: number; text: string }> | null;
   how_to_apply: string;
}

/** academic-sections collection */
export interface StrapiAcademicSection {
   id: number;
   documentId?: string;
   section_id: string;
   title: string;
   content: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   details: Array<{ id: number; text: string }> | null;
   sort_order: number;
   header: string;
   subheader: string;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
}

/** academic-resources collection */
export interface StrapiAcademicResource {
   id: number;
   documentId?: string;
   name: string;
   description?: string | null;
   category?: string | null;
   level?: string | null;
   academicYear?: string | null;
   pageCount?: number | null;
   sortOrder?: number | null;
   createdAt?: string | null;
   file: StrapiMediaItem | StrapiMediaItem[] | null;
}

/** school-calendars collection */
export interface StrapiSchoolCalendar {
   id: number;
   documentId?: string;
   year: string;
   label: string | null;
   level?: string | null;
   description?: string | null;
   createdAt?: string | null;
   file: StrapiMediaItem | StrapiMediaItem[] | null;
}
// ─────────────────────────────────────────────
// Single Types  (v5 flat)
// ─────────────────────────────────────────────

export interface StrapiAboutPage {
   id: number;
   documentId?: string;
   history_title: string;
   history_body: string;
   history_image: StrapiMediaItem | StrapiMediaItem[] | null;
   stat_students: string;
   stat_years: string;

   //new fields
   student_text: string;
   year_text: string;
   principal_text: string;
   vis_text: string;
   mis_text: string;
   value_text: string;
   program_text: string;
   awards_text: string;

   stat_programs: string;
   stat_awards: string;
   mission_text: string;
   vision_text: string;
   values: Array<{ title: string; description: string }>;
   principal_name: string;
   principal_role: string;
   principal_message: string;
   principal_image: StrapiMediaItem | StrapiMediaItem[] | null;
   home_heading: string | null;
   home_description: string | null;
   home_stat: string | null;
   home_image_1: StrapiMediaItem | StrapiMediaItem[] | null;
   home_image_2: StrapiMediaItem | StrapiMediaItem[] | null;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
}

export interface StrapiContactInfo {
   id: number;
   documentId?: string;
   address: string;
   connect_text: string;
   connect_dis: string;
   phones: Array<{ phones: string | number }>;
   email: Array<{ address: string }>;
   office_hours: string;
   latitude?: number;
   longitude?: number;
   social_links: Array<{ name: string; href: string }>;
   breadcrumb_item: Array<{
      id: number;
      breadcrumb_title: string;
      description: string;
      image: StrapiMediaItem | null;
   }> | null;
}

export interface StrapiStudentLife {
   id: number;
   documentId?: string;
   heading: string;
   description: string;
   school_name: string;
   image_1: StrapiMediaItem | StrapiMediaItem[] | null;
   image_2: StrapiMediaItem | StrapiMediaItem[] | null;
   image_3: StrapiMediaItem | StrapiMediaItem[] | null;
   image_4: StrapiMediaItem | StrapiMediaItem[] | null;
}

/** donation collection type — raw Strapi */
export interface StrapiBankDetail {
   id: number;
   bank_name: string | null;
   branch_name: string | null;
   swift_code: string | null;
   bank_address: string | null;
   account_name: string | null;
   account_number: string | null;
   iban_number: string | null;
}

export interface StrapiDonation {
   id: number;
   documentId?: string;
   header: string | null;
   description: string | null;
   bank_details: StrapiBankDetail[] | null;
}

/** donation — normalized frontend DTO */
export interface BankDetail {
   id: number;
   bankName: string;
   branchName: string;
   swiftCode: string;
   bankAddress: string;
   accountName: string;
   accountNumber: string;
   ibanNumber: string;
}

export interface DonationData {
   header: string;
   description: string;
   bankDetails: BankDetail[];
}



// ─────────────────────────────────────────────
// Normalised frontend DTOs  (flat, easy to use in components)
// ─────────────────────────────────────────────

export interface HeroSlide {
   id: number;
   title: string;
   subtitle: string;
   description: string;
   image: string;
   ctaPrimaryLabel: string;
   ctaPrimaryVisible: boolean;
   ctaSecondaryLabel: string;
   ctaSecondaryVisible: boolean;
}

export interface BlogPost {
   id: number;
   title: string;
   excerpt: string;
   content: string;  // always plain/HTML string in the DTO
   date: string;
   category: string;
   // cearchText: string;
   // categoryText: string;
   author: string;
   image: string;
   slug: string;
   breadcrumb_item: BreadcrumbItem[];
}

export interface StaffMember {
   id: number;
   name: string;
   role: string;
   email: string;
   leadText: string;
   meetText: string;
   bio: string;
   image: string;
   heading: string;
   isLeadership: boolean;
   isFeatured: boolean;
   breadcrumb_item: BreadcrumbItem[];
}

export interface Testimonial {
   id: number;
   type: string;
   quote: string;
   name: string;
   role: string;
   image: string;
}

export interface FeatureCardData {
   id: number;
   icon: "BookOpen" | "HandHeart" | "Home" | "Star" | "Shield" | "GraduationCap";
   title: string;
   description: string;
}

export interface WhyChooseUsData {
   subtitle: string;
   title: string;
   description: string;
   cards: FeatureCardData[];
}

export interface AcademicProgram {
   id: number;
   title: string;
   slug: string;
   category: string;
   subtitle: string;
   description: string;
   image: string;
   contentImage: string;
   sortOrder: number;
   header: string;
   subheader: string;
   highlights: string[];
   description_text: string;
   middle_text: string;
   mid_header: string;
   academic_link: Array<{ name: string; href: string }> | null;
   curriculum: { subject: string; desc: string }[];
   breadcrumb_item: BreadcrumbItem[];
   // Detail page extras
   prospectusFileUrl: string;
   statValue1: string;
   statLabel1: string;
   statValue2: string;
   statLabel2: string;
   statValue3: string;
   statLabel3: string;
}

export interface GalleryItem {
   id: number;
   title: string;
   type: 'image' | 'video';
   category: 'Études' | 'Événements' | 'Sports' | 'Campus' | 'Actualités' | 'Annonces' | "Bourses d'études" | null;
   src: string;
   thumbnail?: string;
   breadcrumb_item: BreadcrumbItem[];
}

/** New Breadcrumb Interface */
export interface BreadcrumbItem {
   id: number;
   breadcrumb_title: string;
   description: string;
   imageUrl: string;
}

export interface Opportunity {
   id: number;
   index: string;
   title: string;
   header: string;
   subheader: string;
   description: string;
   image: string;
   publishedDate: string;
   deadline: string;
   dateNumber: string;
   slug: string;

   // New fields
   overviewText: string;
   admissionReq: string;
   readyToApply: string;
   dontMiss: string;
   applyNow: { name: string; href: string } | null;
   byApplying: string;
   // Added breadcrumb array
   breadcrumb_item: BreadcrumbItem[];
   details: {
      intro: string;
      requirements: string[];
      benefits: string[];
      howToApply: string;
   };
}

export interface AcademicSection {
   id: number;
   sectionId: string;
   title: string;
   content: string;
   image: string;
   details: string[];
   header: string;
   subheader: string;
   breadcrumb_item: BreadcrumbItem[];
}

export interface AcademicResource {
   id: number;
   documentId?: string;
   name: string;
   description?: string;
   category?: string;
   level?: string;
   academicYear?: string;
   pageCount?: number | null;
   sortOrder?: number;
   fileUrl: string;
   fileName?: string;
   fileSize?: number;
   fileMime?: string;
   createdAt?: string;
}

export interface SchoolCalendar {
   id: number;
   documentId?: string;
   year: string;
   label: string;
   level?: string;
   description?: string;
   fileUrl: string;
   fileName?: string;
   fileSize?: number;
   fileMime?: string;
   createdAt?: string;
}

export interface AboutPageData {
   historyTitle: string;
   historyBody: string;
   historyImage: string;
   stats: { students: number; years: number; programs: number; awards: number };
   missionText: string;
   visionText: string;
   values: Array<{ title: string; description: string }>;
   principalName: string;
   principalRole: string;
   principalMessage: string;
   principalImage: string;

   // New fields
   studentText: string;
   yearText: string;
   programText: string;
   principalText: string;
   visText: string;
   misText: string;
   valueText: string;
   awardsText: string;

   homeHeading: string;
   homeDescription: string;
   homeStat: string;
   homeImage1: string;
   homeImage2: string;
   breadcrumb_item: BreadcrumbItem[];
}

export interface ContactInfoData {
   address: string;
   connectText: string;
   connectDis: string;
   phones: string[];
   emails: string[];
   officeHours: string;
   latitude?: number;
   longitude?: number;
   socialLinks: Array<{ name: string; href: string }>;
   breadcrumb_item: BreadcrumbItem[];
}

/** map-setting single type — raw Strapi response */
export interface StrapiMapSetting {
   id: number;
   documentId?: string;
   school_name: string;
   popup_subtitle: string | null;
   address_line: string | null;
   latitude: number;
   longitude: number;
   zoom_level: number | null;
   directions_label: string | null;
   google_maps_url: string | null;
   marker_pulse: boolean | null;
   section_title: string | null;
   section_subtitle: string | null;
}

/** map-setting — normalized frontend DTO */
export interface MapSettingData {
   schoolName: string;
   popupSubtitle: string;
   addressLine: string;
   latitude: number;
   longitude: number;
   zoomLevel: number;
   directionsLabel: string;
   googleMapsUrl: string;
   markerPulse: boolean;
   sectionTitle: string;
   sectionSubtitle: string;
}


export interface StudentLifeData {
   heading: string;
   description: string;
   schoolName: string;
   image1: string;
   image2: string;
   image3: string;
   image4: string;

}

export interface StrapiFeatureCard {
   id: number;
   icon: "BookOpen" | "HandHeart" | "Home" | "Star" | "Shield" | "GraduationCap";
   title: string;
   description: string;
}

export interface StrapiWhyChooseUs {
   id: number;
   documentId?: string;
   subtitle: string;
   title: string;
   description: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   cards: StrapiFeatureCard[];
}

export interface StrapiVideoSection {
   id: number;
   documentId?: string;
   title: string;
   video: StrapiMediaItem | StrapiMediaItem[] | null;
   overlay_subtitle: string;
   overlay_quote: string;
   overlay_author: string;
}

export interface StrapiFooterLink {
   id: number;
   label: string;
   url: string;
}

export interface StrapiFooter {
   id: number;
   documentId?: string;
   logo: StrapiMediaItem | StrapiMediaItem[] | null;
   title: string;
   all_right: string;
   subtitle: string;
   contact_us: string;
   address_text: string;
   quick_link: string;
   academic_link: string;
   follow_us: string;
   description: string;
   quick_links: StrapiFooterLink[];
   academics_links: StrapiFooterLink[];
}

export interface StrapiNavSubItem {
   id: number;
   label: string;
   url: string;
   description?: string | null;
}

export interface StrapiNavItem {
   id: number;
   label: string;
   url: string;
   sub_items?: StrapiNavSubItem[] | null;
}

export interface StrapiNavbar {
   id: number;
   documentId?: string;
   logo: StrapiMediaItem | StrapiMediaItem[] | null;
   title: string;
   subtitle: string;
   establishment_date: string;
   nav_items: StrapiNavItem[];
}

export interface FeatureCardData {
   id: number;
   icon: "BookOpen" | "HandHeart" | "Home" | "Star" | "Shield" | "GraduationCap";
   title: string;
   description: string;
}

export interface WhyChooseUsData {
   subtitle: string;
   title: string;
   description: string;
   image: string;
   cards: FeatureCardData[];
}

export interface VideoSectionData {
   title: string;
   video: string;
   overlaySubtitle: string;
   overlayQuote: string;
   overlayAuthor: string;
}

export interface FooterLinkData {
   id: number;
   label: string;
   url: string;
}

export interface FooterData {
   logo: string;
   title: string;
   allRight: string;
   subtitle: string;
   description: string;
   academicLink: string;
   quickLink: string;
   contactUs: string;
   addressText: string;
   followUs: string;
   quickLinks: FooterLinkData[];
   academicsLinks: FooterLinkData[];
}

export interface NavSubItemData {
   id: number;
   label: string;
   url: string;
   description: string | null;
}

export interface NavItemData {
   id: number;
   label: string;
   url: string;
   subItems: NavSubItemData[] | null;
}

export interface NavbarData {
   logo: string;
   title: string;
   subtitle: string;
   establishmentDate: string;
   navItems: NavItemData[];
}

/** important-news-popup single type — raw Strapi response */
export interface StrapiImportantNewsPopup {
   id: number;
   documentId?: string;
   image: StrapiMediaItem | StrapiMediaItem[] | null;
   link?: string | null;
   is_active?: boolean | null;
}

/** important-news-popup — normalized frontend DTO */
export interface ImportantNewsPopupData {
   imageUrl: string;
   link: string | null;
}

/** login-page single type — raw Strapi response */
export interface StrapiLoginPage {
   id: number;
   documentId?: string;
   logo: StrapiMediaItem | StrapiMediaItem[] | null;
   background_image: StrapiMediaItem | StrapiMediaItem[] | null;
   title: string | null;
   description: string | null;
}

/** login-page — normalized frontend DTO */
export interface LoginPageData {
   logo: string;
   backgroundImage: string;
   title: string;
   description: string;
}

