/**
 * Strapi v5 API helper functions
 *
 * Strapi v5 changed the response shape:
 *   v4: { data: [{ id, attributes: { ... } }] }
 *   v5: { data: [{ id, documentId, title, image: {...}, ... }] }  ← flat
 *
 * All fetch functions use the dedicated `lib/strapi.ts` Axios client.
 * Functions return normalised DTOs defined in `types/strapi.ts`.
 * Every function catches errors silently and returns [] / null so pages
 * always fall back to static data when Strapi is offline.
 */

import strapi, { getStrapiMediaUrl } from './strapi';
import type {
   StrapiListResponse,
   StrapiSingleResponse,
   StrapiHeroSlide,
   StrapiBlogPost,
   StrapiStaffMember,
   StrapiTestimonial,
   StrapiAcademicProgram,
   StrapiGalleryItem,
   StrapiOpportunity,
   StrapiAcademicSection,
   StrapiAcademicResource,
   StrapiSchoolCalendar,
   StrapiAboutPage,
   StrapiContactInfo,
   StrapiStudentLife,
   StrapiWhyChooseUs,
   StrapiVideoSection,
   StrapiFooter,
   StrapiFooterLink,
   StrapiNavbar,
   StrapiNavItem,
   StrapiFeatureCard,
   StrapiMapSetting,
   StrapiDonation,
   StrapiBankDetail,
   StrapiRichTextBlock,
   StrapiMediaItem,
   StrapiImportantNewsPopup,
   StrapiLoginPage,
   HeroSlide,
   BlogPost,
   StaffMember,
   Testimonial,
   AcademicProgram,
   GalleryItem,
   Opportunity,
   AcademicSection,
   AcademicResource,
   SchoolCalendar,
   AboutPageData,
   ContactInfoData,
   StudentLifeData,
   WhyChooseUsData,
   VideoSectionData,
   FooterData,
   NavbarData,
   MapSettingData,
   DonationData,
   ImportantNewsPopupData,
   LoginPageData,
} from '@/types/strapi';

// ─── Utility ──────────────────────────────────────────────────────────────────

/**
 * Strapi v5 returns media fields as EITHER:
 *   - A single object  { id, url, ... }
 *   - An array         [{ id, url, ... }]
 * This helper handles both shapes.
 */
function mediaUrl(item: StrapiMediaItem | StrapiMediaItem[] | null | undefined): string {
   if (!item) return '';
   // Array shape → take first element
   const media = Array.isArray(item) ? item[0] : item;
   if (!media?.url) return '';
   return getStrapiMediaUrl(media.url);
}


/**
 * Strapi v5 rich-text content is an array of block objects when the field
 * is a "Rich text (Blocks)" type. Convert it to plain text so existing
 * components that expect a string still work.
 */
function richTextToString(content: StrapiRichTextBlock[] | string | null | undefined): string {
   if (!content) return '';
   if (typeof content === 'string') return content;
   // Extract text from each paragraph block
   return content
      .map((block) =>
         block.children
            .filter((c) => c.type === 'text')
            .map((c) => c.text)
            .join('')
      )
      .filter(Boolean)
      .join('\n\n');
}

function formatDate(isoString: string | null | undefined): string {
   if (!isoString) return '';
   try {
      return new Date(isoString).toLocaleDateString('en-US', {
         month: 'short',
         day: 'numeric',
         year: 'numeric',
      });
   } catch {
      return isoString;
   }
}

// ─── Hero Slides ──────────────────────────────────────────────────────────────

export async function fetchHeroSlides(): Promise<HeroSlide[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiHeroSlide>>(
         '/hero-slides?populate[0]=image&populate[1]=cta_primary_label&populate[2]=cta_secondary_label&sort=sort_order:asc'
      );
      return data.data.map((item) => ({
         id: item.id,
         title: item.title,
         subtitle: item.subtitle,
         description: item.description,
         image: mediaUrl(item.image),
         ctaPrimaryLabel: item.cta_primary_label?.text || 'Explore More',
         ctaPrimaryVisible: item.cta_primary_label?.visibled === true,
         ctaSecondaryLabel: item.cta_secondary_label?.text || 'Admissions',
         ctaSecondaryVisible: item.cta_secondary_label?.visibled === true,
      }));
   } catch {
      return [];
   }
}



export async function fetchBlogPosts(params?: {
   page?: number;
   pageSize?: number;
   category?: string;
}): Promise<{ posts: BlogPost[]; total: number }> {
   try {
      const filters =
         params?.category && params.category !== 'All'
            ? `&filters[category][$eq]=${encodeURIComponent(params.category)}`
            : '';
      const pagination = `&pagination[page]=${params?.page ?? 1}&pagination[pageSize]=${params?.pageSize ?? 100}`;

      // We use the [populate]=* syntax for the component to ensure its nested image comes through
      // const populate = `blog-posts?populate[0]=image&populate[1]=breadcrumb_item.image&sort=date:desc`;
      const populate = `populate[0]=image&populate[1]=breadcrumb_item.image`;

      const { data } = await strapi.get<StrapiListResponse<StrapiBlogPost>>(
         `/blog-posts?${populate}&sort=date:desc${filters}${pagination}`
      );

      return {
         posts: data.data.map((item) => ({
            id: item.id,
            title: item.title,
            excerpt: item.excerpt,
            content: richTextToString(item.content),
            date: formatDate(item.date),
            category: item.category,
            // cearchText: item.cearch_text,
            // categoryText: item.category_text,
            author: item.author,
            image: mediaUrl(item.image),
            slug: item.slug || String(item.id),
            // Map the breadcrumb array
            breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
               id: bc.id,
               breadcrumb_title: bc.breadcrumb_title,
               description: bc.description,
               imageUrl: mediaUrl(bc.image),
            })),
         })),
         total: data.meta.pagination.total,
      };
   } catch (err) {
      console.error('[Strapi] fetchBlogPosts error:', err);
      return { posts: [], total: 0 };
   }
}

export async function fetchBlogPostBySlug(slug: string): Promise<BlogPost | null> {
   const populate = `populate[0]=image&populate[1]=breadcrumb_item.image`;

   try {
      // Strategy 1: filter by slug field
      const { data: bySlug } = await strapi.get<StrapiListResponse<StrapiBlogPost>>(
         `/blog-posts?filters[slug][$eq]=${encodeURIComponent(slug)}&${populate}`
      );
      if (bySlug.data.length) return normalizeBlogPost(bySlug.data[0]);
   } catch {
      // ignore, try next strategy
   }

   try {
      // Strategy 2: filter by documentId (Strapi v5 stable identifier)
      const { data: byDocId } = await strapi.get<StrapiListResponse<StrapiBlogPost>>(
         `/blog-posts?filters[documentId][$eq]=${encodeURIComponent(slug)}&${populate}`
      );
      if (byDocId.data.length) return normalizeBlogPost(byDocId.data[0]);
   } catch {
      // ignore, try next strategy
   }

   try {
      // Strategy 3: fall back to numeric id (handles old /blog/4 style URLs in cache)
      if (/^\d+$/.test(slug)) {
         const { data: byId } = await strapi.get<StrapiListResponse<StrapiBlogPost>>(
            `/blog-posts?filters[id][$eq]=${slug}&${populate}`
         );
         if (byId.data.length) return normalizeBlogPost(byId.data[0]);
      }
   } catch {
      // ignore
   }

   console.error(`[Strapi] fetchBlogPostBySlug: no post found for "${slug}"`);
   return null;
}




// ─── Staff Members ───────────────────────────────────────────────────────────
export async function fetchStaffMembers(filter?: {
   featured?: boolean;
   leadership?: boolean;
}): Promise<StaffMember[]> {
   try {
      let filterStr = '';
      if (filter?.featured) filterStr += '&filters[is_featured][$eq]=true';
      if (filter?.leadership) filterStr += '&filters[isLeadership][$eq]=true';

      const query = [
         'populate[image][populate]=*', // Get profile image
         'populate[breadcrumb_item][populate]=*', // Deeply get breadcrumb + its image
         'sort=sort_order:asc'
      ].join('&');

      const { data } = await strapi.get<StrapiListResponse<StrapiStaffMember>>(
         `/staff-members?${query}${filterStr}`
      );
      return data.data.map(normalizeStaffMember);
   } catch (error) {
      console.error("Error fetching staff:", error);
      return [];
   }
}


export async function fetchTestimonials(): Promise<Testimonial[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiTestimonial>>(
         '/testimonials?populate=image'
      );
      return data.data.map((item) => ({
         id: item.id,
         type: item.type,
         quote: item.quote,
         name: item.name,
         role: item.role,
         image: mediaUrl(item.image),
      }));
   } catch {
      return [];
   }
}

// ─── Academic Programs ────────────────────────────────────────────────────────

function normalizeAcademicProgram(item: StrapiAcademicProgram): AcademicProgram {
   return {
      id: item.id,
      title: item.title ?? '',
      slug: item.slug ?? String(item.id),
      category: item.category ?? '',
      subtitle: item.subtitle ?? '',
      description: item.description ?? '',
      description_text: item.description_text ?? '',
      middle_text: item.middle_text ?? '',
      academic_link: item.academic_link ?? [],
      mid_header: item.mid_header ?? '',
      image: mediaUrl(item.image),
      contentImage: mediaUrl(item.content_image) || mediaUrl(item.image),
      sortOrder: item.sort_order ?? 0,
      header: item.header ?? '',
      subheader: item.subheader ?? '',
      highlights: (item.highlights ?? []).map((h) => h.text),
      curriculum: (item.curriculum ?? []).map((c) => ({ subject: c.subject, desc: c.desc ?? '' })),
      breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
         id: bc.id,
         breadcrumb_title: bc.breadcrumb_title,
         description: bc.description,
         imageUrl: mediaUrl(bc.image),
      })),
      // Detail page extras
      prospectusFileUrl: mediaUrl(item.prospectus_file),
      statValue1: item.stat_value_1 ?? '',
      statLabel1: item.stat_label_1 ?? '',
      statValue2: item.stat_value_2 ?? '',
      statLabel2: item.stat_label_2 ?? '',
      statValue3: item.stat_value_3 ?? '',
      statLabel3: item.stat_label_3 ?? '',
   };
}

const ACADEMIC_PROGRAM_POPULATE = [
   'populate[0]=image',
   'populate[1]=content_image',
   'populate[2]=highlights',
   'populate[3]=curriculum',
   'populate[4]=breadcrumb_item.image',
   'populate[5]=prospectus_file',
   'populate[6]=academic_link',
].join('&');

export async function fetchAcademicPrograms(): Promise<AcademicProgram[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiAcademicProgram>>(
         `/academic-programs?${ACADEMIC_PROGRAM_POPULATE}&sort=sort_order:asc`
      );
      return data.data.map(normalizeAcademicProgram);
   } catch {
      return [];
   }
}

export async function fetchAcademicProgramBySlug(slug: string): Promise<AcademicProgram | null> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiAcademicProgram>>(
         `/academic-programs?filters[slug][$eq]=${encodeURIComponent(slug)}&${ACADEMIC_PROGRAM_POPULATE}`
      );
      if (!data.data.length) return null;
      return normalizeAcademicProgram(data.data[0]);
   } catch {
      return null;
   }
}

export async function fetchAcademicProgramSlugs(): Promise<string[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiAcademicProgram>>(
         '/academic-programs?fields[0]=slug&sort=sort_order:asc'
      );
      return data.data.map((item) => item.slug).filter(Boolean);
   } catch {
      return [];
   }
}


// ─── Gallery ──────────────────────────────────────────────────────────────────

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiGalleryItem>>(
         '/gallery-items?populate[0]=src&populate[1]=thumbnail&populate[2]=breadcrumb_item.image'
      );
      return data.data.map((item) => ({
         id: item.id,
         title: item.title,
         type: item.type,
         category: item.category,
         src: mediaUrl(item.src),
         thumbnail: mediaUrl(item.thumbnail) || undefined,
         breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
            id: bc.id,
            breadcrumb_title: bc.breadcrumb_title,
            description: bc.description,
            imageUrl: mediaUrl(bc.image),
         })),
      }));
   } catch {
      return [];
   }
}

// ─── Opportunities ────────────────────────────────────────────────────────────

export async function fetchOpportunities(): Promise<Opportunity[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiOpportunity>>(
         '/opportunities?populate[0]=image&populate[1]=requirements&populate[2]=benefits&populate[3]=breadcrumb_item.image&sort=published_date:desc'
      );
      return data.data.map(normalizeOpportunity);
   } catch {
      return [];
   }
}

export async function fetchOpportunityBySlug(slug: string): Promise<Opportunity | null> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiOpportunity>>(
          `/opportunities?filters[slug][$eq]=${encodeURIComponent(slug)}&populate[0]=image&populate[1]=requirements&populate[2]=benefits&populate[3]=breadcrumb_item.image&populate[4]=apply_now`
      );
      if (!data.data.length) return null;
      return normalizeOpportunity(data.data[0]);
   } catch {
      return null;
   }
}

function normalizeBlogPost(item: StrapiBlogPost): BlogPost {
   return {
      id: item.id,
      title: item.title,
      excerpt: item.excerpt,
      content: richTextToString(item.content),
      date: formatDate(item.date),
      category: item.category,
      // cearchText: item.cearch_text,
      // categoryText: item.category_text,
      author: item.author,
      image: mediaUrl(item.image),
      slug: item.slug || String(item.id),
      // Map the breadcrumb array
      breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
         id: bc.id,
         breadcrumb_title: bc.breadcrumb_title,
         description: bc.description,
         imageUrl: mediaUrl(bc.image),
      })),
   };
}

function normalizeOpportunity(item: StrapiOpportunity): Opportunity {
   return {
      id: item.id,
      index: item.index,
      title: item.title,
      header: item.header,
      subheader: item.subheader,
      description: item.description,
      image: mediaUrl(item.image),
      publishedDate: item.published_date,
      deadline: item.deadline,
      dateNumber: item.date_number,
      slug: item.slug,

      // New fields
      overviewText: item.overview_text,
      admissionReq: item.admission_req,
      readyToApply: item.ready_to_apply,
      dontMiss: item.dont_miss,
      applyNow: item.apply_now ?? null,
      byApplying: item.by_applying,

      // --- New Breadcrumb Mapping ---
      breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
         id: bc.id,
         breadcrumb_title: bc.breadcrumb_title,
         description: bc.description,
         // We use mediaUrl here to handle the nested Strapi image object
         imageUrl: mediaUrl(bc.image),
      })),
      // ------------------------------

      details: {
         intro: item.details_intro,
         // Repeatable components return [{id, text}] — extract the text strings
         requirements: (item.requirements ?? []).map((r) => r.text),
         benefits: (item.benefits ?? []).map((b) => b.text),
         howToApply: item.how_to_apply,
      },
   };
}

// ─── Staff Members Normalization ────────────────────────────────────────────────────────────

function normalizeStaffMember(item: StrapiStaffMember): StaffMember {
   return {
      id: item.id,
      name: item.name,
      role: item.role,
      email: item.email,
      bio: item.bio,
      heading: item.heading,
      image: mediaUrl(item.image),
      isLeadership: item.is_leadership,
      isFeatured: item.is_featured,
      leadText: item.lead_text,
      meetText: item.meet_text,

      // Mapping the breadcrumb component
      breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
         id: bc.id,
         breadcrumb_title: bc.breadcrumb_title,
         description: bc.description,
         imageUrl: mediaUrl(bc.image),
      })),
   };
}
// ─── Academic Sections ────────────────────────────────────────────────────────

export async function fetchAcademicSections(): Promise<AcademicSection[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiAcademicSection>>(
         '/academic-sections?populate[0]=image&populate[1]=details&populate[2]=breadcrumb_item.image&sort=sort_order:asc'
      );
      return data.data.map((item) => ({
         id: item.id,
         sectionId: item.section_id || String(item.id),
         title: item.title,
         content: item.content,
         image: mediaUrl(item.image),
         // details: item.details ?? [],
         details: (item.details ?? []).map((d: { id: number; text: string }) => d.text),
         header: item.header,
         subheader: item.subheader,
         breadcrumb_item: (item.breadcrumb_item ?? []).map((bc) => ({
            id: bc.id,
            breadcrumb_title: bc.breadcrumb_title,
            description: bc.description,
            imageUrl: mediaUrl(bc.image),
         })),
      }));
   } catch {
      return [];
   }
}

export async function fetchAcademicResources(): Promise<AcademicResource[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiAcademicResource>>(
         '/academic-resources?populate=file&sort[0]=sortOrder:asc&sort[1]=createdAt:desc&pagination[pageSize]=100'
      );
      return data.data.map((item) => {
         const f = Array.isArray(item.file) ? item.file[0] : item.file;
         return {
            id: item.id,
            documentId: item.documentId,
            name: item.name,
            description: item.description ?? '',
            category: item.category ?? 'STUDY_GUIDE',
            level: item.level ?? 'ALL_LEVELS',
            academicYear: item.academicYear ?? '',
            pageCount: item.pageCount ?? null,
            sortOrder: item.sortOrder ?? 0,
            fileUrl: mediaUrl(item.file),
            fileName: f?.name ?? item.name,
            fileSize: f?.size ? Math.round(Number(f.size) * 1024) : 0,
            fileMime: f?.mime ?? '',
            createdAt: item.createdAt ?? '',
         };
      });
   } catch {
      return [];
   }
}

// ─── School Calendars ─────────────────────────────────────────────────────────

export async function fetchSchoolCalendars(): Promise<SchoolCalendar[]> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiSchoolCalendar>>(
         '/school-calendars?populate=file&sort=createdAt:desc&pagination[pageSize]=50'
      );
      return data.data.map((item) => {
         const f = Array.isArray(item.file) ? item.file[0] : item.file;
         return {
            id: item.id,
            documentId: item.documentId,
            year: item.year ?? '',
            label: item.label ?? 'Calendrier scolaire',
            level: item.level ?? 'ALL_LEVELS',
            description: item.description ?? '',
            fileUrl: mediaUrl(item.file),
            fileName: f?.name ?? item.label ?? 'Calendrier.pdf',
            fileSize: f?.size ? Math.round(Number(f.size) * 1024) : 0,
            fileMime: f?.mime ?? '',
            createdAt: item.createdAt ?? '',
         };
      });
   } catch {
      return [];
   }
}

// ─── About Page (Single Type) ─────────────────────────────────────────────────

export async function fetchAboutPage(): Promise<AboutPageData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiAboutPage>>(
         '/about-page?populate[0]=history_image&populate[1]=principal_image&populate[2]=values&populate[3]=home_image_1&populate[4]=home_image_2&populate[5]=breadcrumb_item.image'
      );
      if (!data.data) return null;
      const a = data.data;
      return {
         historyTitle: a.history_title,
         historyBody: a.history_body,
         historyImage: mediaUrl(a.history_image),
         stats: {
            students: Number(a.stat_students),
            years: Number(a.stat_years),
            programs: Number(a.stat_programs),
            awards: Number(a.stat_awards),
         },
         missionText: a.mission_text,
         visionText: a.vision_text,

         // New fields
         studentText: a.student_text,
         yearText: a.year_text,
         awardsText: a.awards_text,
         principalText: a.principal_text,
         visText: a.vis_text,
         misText: a.mis_text,
         valueText: a.value_text,
         programText: a.program_text,

         values: a.values ?? [],
         principalName: a.principal_name,
         principalRole: a.principal_role,
         principalMessage: a.principal_message,
         principalImage: mediaUrl(a.principal_image),
         homeHeading: a.home_heading ?? '',
         homeDescription: a.home_description ?? '',
         homeStat: a.home_stat ?? '',
         homeImage1: mediaUrl(a.home_image_1),
         homeImage2: mediaUrl(a.home_image_2),
         breadcrumb_item: (a.breadcrumb_item ?? []).map((bc) => ({
            id: bc.id,
            breadcrumb_title: bc.breadcrumb_title,
            description: bc.description,
            imageUrl: mediaUrl(bc.image),
         })),
      };
   } catch {
      return null;
   }
}

// ─── Contact Info (Single Type) ───────────────────────────────────────────────

export async function fetchContactInfo(): Promise<ContactInfoData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiContactInfo>>(
         '/contact-info?populate[0]=phones&populate[1]=email&populate[2]=social_links&populate[3]=breadcrumb_item.image'
      );
      if (!data.data) return null;
      const c = data.data;
      return {
         address: c.address,
         connectText: c.connect_text,
         connectDis: c.connect_dis,
         phones: (c.phones ?? []).map((p) => String(p.phones)),
         emails: (c.email ?? []).map((e) => e.address),
         officeHours: c.office_hours,
         latitude: c.latitude,
         longitude: c.longitude,
         socialLinks: c.social_links ?? [],
         breadcrumb_item: (c.breadcrumb_item ?? []).map((bc) => ({
            id: bc.id,
            breadcrumb_title: bc.breadcrumb_title,
            description: bc.description,
            imageUrl: mediaUrl(bc.image),
         })),
      };
   } catch {
      return null;
   }
}

// ─── Student Life (Single Type) ───────────────────────────────────────────────

export async function fetchStudentLife(): Promise<StudentLifeData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiStudentLife>>(
         '/student-life-section?populate[0]=image_1&populate[1]=image_2&populate[2]=image_3&populate[3]=image_4'
      );
      if (!data.data) return null;
      const s = data.data;
      return {
         heading: s.heading,
         description: s.description,
         schoolName: s.school_name,
         image1: mediaUrl(s.image_1),
         image2: mediaUrl(s.image_2),
         image3: mediaUrl(s.image_3),
         image4: mediaUrl(s.image_4),
      };
   } catch {
      return null;
   }
}

// ─── Why Choose Us (Single Type) ──────────────────────────────────────────────

export async function fetchWhyChooseUs(): Promise<WhyChooseUsData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiWhyChooseUs>>(
         '/why-choose-us-section?populate=*'
      );
      if (!data.data) return null;
      const w = data.data;
      return {
         subtitle: w.subtitle,
         title: w.title,
         description: w.description,
         image: mediaUrl(w.image),
         cards: (w.cards || []).map((c: StrapiFeatureCard) => ({
            id: c.id,
            icon: c.icon,
            title: c.title,
            description: c.description
         })),
      };
   } catch {
      return null;
   }
}

// ─── Video Section (Single Type) ──────────────────────────────────────────────

export async function fetchVideoSection(): Promise<VideoSectionData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiVideoSection>>(
         '/video-section?populate=*'
      );
      if (!data.data) return null;
      const v = data.data;
      return {
         title: v.title,
         video: mediaUrl(v.video),
         overlaySubtitle: v.overlay_subtitle,
         overlayQuote: v.overlay_quote,
         overlayAuthor: v.overlay_author,
      };
   } catch {
      return null;
   }
}

// ─── Footer (Single Type) ─────────────────────────────────────────────────────

export async function fetchFooter(): Promise<FooterData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiFooter>>(
         '/footer?populate=*'
      );
      if (!data.data) return null;
      const f = data.data;
      return {
         logo: mediaUrl(f.logo),
         title: f.title,
         allRight: f.all_right,
         quickLink: f.quick_link,
         academicLink: f.academic_link,
         subtitle: f.subtitle,
         contactUs: f.contact_us,
         addressText: f.address_text,
         followUs: f.follow_us,
         description: f.description,
         quickLinks: (f.quick_links || []).map((l: StrapiFooterLink) => ({
            id: l.id,
            label: l.label,
            url: l.url
         })),
         academicsLinks: (f.academics_links || []).map((l: StrapiFooterLink) => ({
            id: l.id,
            label: l.label,
            url: l.url
         })),
      };
   } catch {
      return null;
   }
}

// ─── Navbar (Single Type) ─────────────────────────────────────────────────────

export async function fetchNavbar(): Promise<NavbarData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiNavbar>>(
         '/navbar?populate[logo][populate]=*&populate[nav_items][populate]=sub_items'
      );
      if (!data.data) return null;
      const n = data.data;
      return {
         logo: mediaUrl(n.logo),
         title: n.title,
         subtitle: n.subtitle,
         establishmentDate: n.establishment_date,
         navItems: (n.nav_items || []).map((item: StrapiNavItem) => ({
            id: item.id,
            label: item.label,
            url: item.url,
            subItems: (item.sub_items && item.sub_items.length > 0) ? item.sub_items.map(sub => ({
               id: sub.id,
               label: sub.label,
               url: sub.url,
               description: sub.description || null
            })) : null
         }))
      };
   } catch {
      return null;
   }
}

// ─── Map Setting (Single Type) ────────────────────────────────────────────────

export async function fetchMapSetting(): Promise<MapSettingData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiMapSetting>>(
         '/map-setting'
      );
      if (!data.data) return null;
      const m = data.data;
      return {
         schoolName: m.school_name ?? '',
         popupSubtitle: m.popup_subtitle ?? '',
         addressLine: m.address_line ?? '',
         latitude: m.latitude ?? 9.5375,
         longitude: m.longitude ?? -13.67733,
         zoomLevel: m.zoom_level ?? 15,
         directionsLabel: m.directions_label ?? "Obtenir l'itineraire",
         googleMapsUrl: m.google_maps_url ?? `https://maps.google.com/?q=${m.latitude},${m.longitude}`,
         markerPulse: m.marker_pulse ?? true,
         sectionTitle: m.section_title ?? 'Notre Localisation',
         sectionSubtitle: m.section_subtitle ?? '',
      };
   } catch {
      return null;
   }
}

// ─── Donation (Collection Type — fetch first entry) ─────────────────────────────────

export async function fetchDonation(): Promise<DonationData | null> {
   try {
      const { data } = await strapi.get<StrapiListResponse<StrapiDonation>>(
         '/donations?populate[0]=bank_details&pagination[pageSize]=1&sort=id:asc'
      );
      if (!data.data.length) return null;
      const d = data.data[0];
      return {
         header: d.header ?? '',
         description: d.description ?? '',
         bankDetails: (d.bank_details ?? []).map((b: StrapiBankDetail) => ({
            id: b.id,
            bankName: b.bank_name ?? '',
            branchName: b.branch_name ?? '',
            swiftCode: b.swift_code ?? '',
            bankAddress: b.bank_address ?? '',
            accountName: b.account_name ?? '',
            accountNumber: b.account_number ?? '',
            ibanNumber: b.iban_number ?? '',
         })),
      };
   } catch {
      return null;
   }
}

// ─── Important News Popup (Single Type) ──────────────────────────────────────────────

export async function fetchImportantNewsPopup(): Promise<ImportantNewsPopupData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiImportantNewsPopup>>(
         '/important-news-popup?populate=image'
      );
      if (!data.data) return null;
      const p = data.data;
      // If is_active is explicitly set to false, don't show
      if (p.is_active === false) return null;
      const image = mediaUrl(p.image);
      // Only return data if an image is configured
      if (!image) return null;
      return {
         imageUrl: image,
         link: p.link ?? null,
      };
   } catch {
      return null;
   }
}

// ─── Login Page (Single Type) ──────────────────────────────────────────────

export async function fetchLoginPage(): Promise<LoginPageData | null> {
   try {
      const { data } = await strapi.get<StrapiSingleResponse<StrapiLoginPage>>(
         '/login-page?populate=*'
      );
      if (!data.data) return null;
      const p = data.data;
      return {
         logo: mediaUrl(p.logo),
         backgroundImage: mediaUrl(p.background_image),
         title: p.title ?? '',
         description: p.description ?? '',
      };
   } catch {
      return null;
   }
}

