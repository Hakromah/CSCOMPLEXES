"use client"
import React, { useState, useEffect, useRef, useMemo } from 'react';
import StrapiImage from '@/components/StrapiImage';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import {
    FileText,
    CheckCircle,
    Calendar,
    Download,
    Eye,
    Search,
    BookOpen,
    ExternalLink,
    GraduationCap,
    FolderOpen,
    X,
} from 'lucide-react';
import Breadcrumb from '@/components/Breadcrumb';
import type { AcademicSection, AcademicResource, SchoolCalendar } from '@/types/strapi';
import { formatFileSize, getFileKind, getFileKindBadge } from '@/lib/material-upload';

const fallbackSections: AcademicSection[] = [
    {
        id: 1, sectionId: 'elementary', title: 'École primaire',
        content: 'Accent sur l\'alphabétisation, les mathématiques et le développement socio-émotionnel grâce à un apprentissage par l\'investigation.',
        image: '/home/classmate.jpg',
        details: ["Approche d'apprentissage par l'investigation", "Forte concentration sur l'alphabétisation et le calcul", "Environnement sûr et bienveillant"],
        header: "École primaire",
        subheader: "Accent sur l'alphabétisation, les mathématiques et le développement socio-émotionnel grâce à un apprentissage par l'investigation.",
        breadcrumb_item: []
    },
    {
        id: 2, sectionId: 'junior', title: 'Collège',
        content: 'Introduction à des matières spécialisées, aux sciences en laboratoire et aux compétences organisationnelles pour l\'autonomie.',
        image: '/home/intro2.png',
        details: ["Enseignants spécialisés par matière", "Introduction aux sciences en laboratoire", "Développement des compétences organisationnelles"],
        header: "Collège",
        subheader: "Introduction à des matières spécialisées, aux sciences en laboratoire et aux compétences organisationnelles pour l'autonomie.",
        breadcrumb_item: []
    },
    {
        id: 3, sectionId: 'highschool', title: 'Lycée',
        content: 'Cours avancés, parcours d\'excellence et programmes de préparation à l\'université et à la vie active.',
        image: '/home/am1.png',
        details: ["Cours avancés (AP)", "Programmes de préparation à l'université et à la vie active", "Opportunités de leadership"],
        header: "Lycée",
        subheader: "Cours avancés, parcours d'excellence et programmes de préparation à l'université et à la vie active.",
        breadcrumb_item: []
    },
];

const RESOURCE_CATEGORIES: Record<string, string> = {
    TEXTBOOK: 'Manuels & Livres',
    SYLLABUS: 'Programmes & Syllabus',
    STUDY_GUIDE: 'Guides d’étude',
    ADMISSION: 'Admissions',
    REGULATION: 'Règlement intérieur',
    FORM: 'Formulaires',
    BROCHURE: 'Brochures & Prospectus',
    OTHER: 'Autres documents',
};

const SCHOOL_LEVELS: Record<string, string> = {
    ALL_LEVELS: 'Tous niveaux',
    PRESCHOOL: 'Maternelle',
    ELEMENTARY: 'Primaire',
    MIDDLE_SCHOOL: 'Collège',
    HIGH_SCHOOL: 'Lycée',
};

function buildPublicProxyUrl(fileUrl: string, fileName: string, download = false): string {
    if (!fileUrl) return '';
    if (fileUrl.includes('/uploads/')) {
        return `/api/public-file?path=${encodeURIComponent(fileUrl)}&name=${encodeURIComponent(fileName || 'document.pdf')}${download ? '&download=1' : ''}`;
    }
    return fileUrl;
}

interface AcademicPageProps {
    sections?: AcademicSection[];
    resources?: AcademicResource[];
    calendars?: SchoolCalendar[];
}

export default function AcademicPage({ sections: sectionsProp, resources: resourcesProp, calendars: calendarsProp }: AcademicPageProps) {
    const raw = (sectionsProp && sectionsProp.length > 0) ? sectionsProp : fallbackSections;

    const academicSections = useMemo(() => [...raw].sort((a, b) => {
        const aOrder = (a as AcademicSection & { sort_order?: number | null }).sort_order ?? Infinity;
        const bOrder = (b as AcademicSection & { sort_order?: number | null }).sort_order ?? Infinity;
        if (aOrder !== bOrder) return aOrder - bOrder;
        return a.id - b.id;
    }), [raw]);

    const academicBreadcrumb = academicSections.find(s => s.breadcrumb_item && s.breadcrumb_item.length > 0);
    const breadcrumbData = academicBreadcrumb?.breadcrumb_item?.[0];

    const [activeSection, setActiveSection] = useState<string>(String(academicSections[0].id));
    const observerRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

    // Public Resources Filter & Preview state
    const [resourceSearch, setResourceSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
    const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
    const [previewItem, setPreviewItem] = useState<{
        title: string;
        fileUrl: string;
        fileName: string;
        fileSize?: number;
        fileMime?: string;
        subtitle?: string;
    } | null>(null);

    useEffect(() => {
        const observerOptions = {
            root: null,
            rootMargin: '-40% 0px -40% 0px',
            threshold: 0.5
        };

        const observerCallback = (entries: IntersectionObserverEntry[]) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveSection(entry.target.id);
                }
            });
        };

        const observer = new IntersectionObserver(observerCallback, observerOptions);
        Object.values(observerRefs.current).forEach((el) => {
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, [academicSections]);

    const activeImage = academicSections.find(s => String(s.id) === activeSection)?.image || academicSections[0].image;
    const activeData = academicSections.find(s => String(s.id) === activeSection) || academicSections[0];

    const resources = useMemo(() => resourcesProp || [], [resourcesProp]);
    const calendars = useMemo(() => calendarsProp || [], [calendarsProp]);

    const usedCategories = useMemo(() => {
        const set = new Set<string>();
        resources.forEach((r) => set.add(r.category || 'STUDY_GUIDE'));
        return Array.from(set);
    }, [resources]);

    const filteredResources = useMemo(() => {
        const q = resourceSearch.trim().toLowerCase();
        return resources.filter((r) => {
            const cat = r.category || 'STUDY_GUIDE';
            const lvl = r.level || 'ALL_LEVELS';
            if (selectedCategory !== 'ALL' && cat !== selectedCategory) return false;
            if (selectedLevel !== 'ALL' && lvl !== selectedLevel && lvl !== 'ALL_LEVELS') return false;
            if (q) {
                const hay = [r.name, r.description, r.academicYear, r.fileName, RESOURCE_CATEGORIES[cat], SCHOOL_LEVELS[lvl]]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [resources, resourceSearch, selectedCategory, selectedLevel]);

    const previewKind = previewItem ? getFileKind(previewItem.fileName || previewItem.fileUrl, previewItem.fileMime) : 'pdf';
    const previewProxyUrl = previewItem ? buildPublicProxyUrl(previewItem.fileUrl, previewItem.fileName, false) : '';
    const previewDownloadUrl = previewItem ? buildPublicProxyUrl(previewItem.fileUrl, previewItem.fileName, true) : '';

    return (
        <div className="w-full min-h-screen bg-background">
            <Breadcrumb
                title={breadcrumbData?.breadcrumb_title || "Excellence académique"}
                description={breadcrumbData?.description || "Donner aux étudiants les moyens de réussir grâce à une éducation complète et des approches d'apprentissage innovantes"}
                image={breadcrumbData?.imageUrl || "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=2070&auto=format&fit=crop"}
                alt={breadcrumbData?.breadcrumb_title || "Excellence académique"}
            />

            <section className="py-[clamp(25px,3vw,80px)]">
                <div className="container mx-auto max-w-[1920px] px-5 md:px-[clamp(20px,5vw,60px)]">

                    {/* Intro */}
                    <div className="max-w-4xl mb-[clamp(20px,4vw,50px)]">
                        <div className="flex items-center gap-4 mb-[clamp(12px,3vw,25px)]">
                            <div className="h-12 w-1 bg-[#394995]"></div>
                            <h2 className="text-xl md:text-4xl font-bold text-gray-900">Excellence académique</h2>
                        </div>
                        <h3 className="text-md md:text-xl font-semibold mb-4 max-sm:mb-2">
                            {activeData.header || 'Donner aux étudiants les moyens de réussir grâce à une éducation complète et des approches d\'apprentissage innovantes'}
                        </h3>
                        <p className="text-gray-600 leading-relaxed">
                            {activeData.subheader || 'Notre programme est conçu pour répondre aux normes éducatives nationales et aux meilleures pratiques mondiales. Nous mettons en relation les étudiants exceptionnels avec des opportunités de bourses locales et internationales. Les étudiants reçoivent un mentorat et des conseils pour les aider à choisir leurs futures carrières et parcours universitaires.'}
                        </p>
                    </div>

                    <div className="flex flex-col md:flex-row gap-[clamp(20px,3.5vw,50px)] relative">
                        {/* Left Column: Scrollable Content */}
                        <div className="w-full lg:w-1/2 space-y-[clamp(30px,3vw,60px)]">
                            <h2 className="text-[clamp(20px,3vw,32px)] font-bold text-gray-900 mb-[clamp(10px,3vw,26px)] border-b pb-4 max-sm:text-[20px] inline-block">Parcours d&apos;apprentissage</h2>

                            {academicSections.map((section) => (
                                <div
                                    key={String(section.id)}
                                    id={String(section.id)}
                                    ref={el => { if (el) observerRefs.current[String(section.id)] = el; }}
                                    className="scroll-mt-32 h-fit flex flex-col justify-center"
                                >
                                    <div className="border-l-4 border-[#394995] pl-6 py-2 transition-all duration-300">
                                        <h3 className={`text-[clamp(20px,3vw,32px)] font-bold mb-3 ${activeSection === String(section.id) ? 'text-[#394995]' : 'text-gray-900'}`}>
                                            {section.header || section.title}
                                        </h3>
                                        <p className="text-gray-600 text-lg mb-[clamp(15px,3vw,24px)] leading-relaxed">
                                            {section.subheader || section.content}
                                        </p>
                                        <ul className="space-y-3">
                                            {section.details.map((item, i) => (
                                                <li key={i} className="flex items-center gap-3 text-gray-700">
                                                    <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Right Column: Sticky Image */}
                        <div className="hidden md:block w-1/2 relative">
                            <div className="sticky top-32 h-[400px] w-full bg-gray-100 rounded-3xl overflow-hidden shadow-2xl transition-all duration-700 ease-in-out">
                                <StrapiImage
                                    src={activeImage}
                                    alt="Academic Level"
                                    fill
                                    className="object-cover transition-opacity duration-500"
                                    unoptimized
                                />
                                <div className="absolute inset-0 bg-linear-to-t from-black/20 to-transparent pointer-events-none" />
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {/* ─── Modern School Calendars Section ───────────────────────────────────── */}
            <section className="py-12 md:py-16 bg-slate-50 border-t border-slate-200/70">
                <div className="container max-w-7xl mx-auto px-5 md:px-10 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div>
                            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#394995] mb-1.5">
                                <Calendar className="w-4 h-4" /> Planification Officielle
                            </div>
                            <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                Calendriers Scolaires
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">
                                Consultez ou téléchargez les calendriers académiques officiels de l’établissement.
                            </p>
                        </div>
                        <Badge className="bg-blue-50 text-[#394995] border border-blue-200 font-bold w-fit">
                            {calendars.length} calendrier{calendars.length > 1 ? 's' : ''} disponible{calendars.length > 1 ? 's' : ''}
                        </Badge>
                    </div>

                    {calendars.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {calendars.map((cal) => {
                                const dlUrl = buildPublicProxyUrl(cal.fileUrl, cal.fileName || `${cal.label}.pdf`, true);
                                return (
                                    <div
                                        key={cal.id}
                                        className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#394995]/50 shadow-xs hover:shadow-md transition-all p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="flex items-start gap-4 min-w-0">
                                            <div className="px-4 py-3 rounded-2xl bg-gradient-to-tr from-[#394995] to-indigo-600 text-white font-black text-lg shrink-0 shadow-sm text-center min-w-[78px]">
                                                {cal.year || '—'}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-base font-bold text-slate-900 leading-snug">
                                                    {cal.label || 'Calendrier scolaire'}
                                                </h3>
                                                {cal.description && (
                                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cal.description}</p>
                                                )}
                                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                                    {cal.level && SCHOOL_LEVELS[cal.level] && (
                                                        <Badge variant="secondary" className="text-[10px] font-bold">
                                                            {SCHOOL_LEVELS[cal.level]}
                                                        </Badge>
                                                    )}
                                                    {cal.fileSize ? (
                                                        <span className="text-[11px] font-semibold text-slate-400">
                                                            {formatFileSize(cal.fileSize)}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </div>

                                        {cal.fileUrl && (
                                            <div className="flex items-center gap-2 shrink-0">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setPreviewItem({
                                                            title: cal.label || `Calendrier ${cal.year}`,
                                                            fileUrl: cal.fileUrl,
                                                            fileName: cal.fileName || `Calendrier_${cal.year}.pdf`,
                                                            fileSize: cal.fileSize,
                                                            fileMime: cal.fileMime,
                                                            subtitle: `Calendrier Scolaire ${cal.year}`,
                                                        })
                                                    }
                                                    className="h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                                                >
                                                    <Eye className="w-3.5 h-3.5" /> Aperçu
                                                </Button>
                                                <a href={dlUrl} download={cal.fileName || `${cal.label}.pdf`}>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="h-9 rounded-xl bg-[#394995] hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                                                    >
                                                        <Download className="w-3.5 h-3.5" /> Télécharger
                                                    </Button>
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                            Aucun calendrier scolaire publié pour le moment.
                        </div>
                    )}
                </div>
            </section>

            {/* ─── Modern Professionally Organized Academic Resources Library ─────────── */}
            <section className="py-12 md:py-20 bg-white border-t border-slate-200/70">
                <div className="container max-w-7xl mx-auto px-5 md:px-10 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#394995] mb-1.5">
                                <BookOpen className="w-4 h-4" /> Médiathèque Publique
                            </div>
                            <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                Ressources Académiques Utiles
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">
                                Manuels, programmes officiels, guides d’étude, formulaires et brochures mis à disposition des familles et des élèves.
                            </p>
                        </div>
                        <Badge className="bg-indigo-50 text-[#394995] border border-indigo-200 font-bold w-fit">
                            {filteredResources.length} document{filteredResources.length > 1 ? 's' : ''}
                        </Badge>
                    </div>

                    {/* Search & Filters */}
                    {resources.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="relative flex-1">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <Input
                                        value={resourceSearch}
                                        onChange={(e) => setResourceSearch(e.target.value)}
                                        placeholder="Rechercher un manuel, programme, guide ou document..."
                                        className="pl-10 h-10 rounded-xl bg-white border-slate-200 text-xs"
                                    />
                                </div>
                                <select
                                    value={selectedLevel}
                                    onChange={(e) => setSelectedLevel(e.target.value)}
                                    className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#394995]"
                                >
                                    <option value="ALL">Tous les niveaux</option>
                                    {Object.entries(SCHOOL_LEVELS)
                                        .filter(([k]) => k !== 'ALL_LEVELS')
                                        .map(([k, v]) => (
                                            <option key={k} value={k}>{v}</option>
                                        ))}
                                </select>
                                {(resourceSearch || selectedCategory !== 'ALL' || selectedLevel !== 'ALL') && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setResourceSearch('');
                                            setSelectedCategory('ALL');
                                            setSelectedLevel('ALL');
                                        }}
                                        className="h-10 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 gap-1 cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" /> Effacer
                                    </Button>
                                )}
                            </div>

                            {usedCategories.length > 1 && (
                                <div className="flex flex-wrap gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategory('ALL')}
                                        className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                            selectedCategory === 'ALL'
                                                ? 'bg-[#394995] text-white border-[#394995]'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-[#394995]/50'
                                        }`}
                                    >
                                        Toutes catégories ({resources.length})
                                    </button>
                                    {usedCategories.map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                                selectedCategory === cat
                                                    ? 'bg-[#394995] text-white border-[#394995]'
                                                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#394995]/50'
                                            }`}
                                        >
                                            {RESOURCE_CATEGORIES[cat] || cat}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Organized Resource Cards */}
                    {filteredResources.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredResources.map((resource) => {
                                const kind = getFileKind(resource.fileName || resource.fileUrl, resource.fileMime);
                                const badge = getFileKindBadge(kind);
                                const dlUrl = buildPublicProxyUrl(resource.fileUrl, resource.fileName || `${resource.name}.pdf`, true);
                                const catLabel = RESOURCE_CATEGORIES[resource.category || 'STUDY_GUIDE'] || 'Document';
                                const lvlLabel = SCHOOL_LEVELS[resource.level || 'ALL_LEVELS'] || 'Tous niveaux';

                                return (
                                    <div
                                        key={resource.id}
                                        className="bg-white rounded-2xl border border-slate-200 hover:border-[#394995]/60 shadow-xs hover:shadow-lg transition-all p-5 flex flex-col justify-between gap-4 group"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[10px] ${badge.bg} ${badge.text} ${badge.border}`}>
                                                    <FileText className="w-4 h-4 mb-0.5" />
                                                    {badge.label}
                                                </div>
                                                <div className="flex flex-wrap justify-end gap-1.5">
                                                    <Badge variant="outline" className="text-[10px] font-bold">
                                                        {catLabel}
                                                    </Badge>
                                                    <Badge className="bg-blue-50 text-[#394995] border-none text-[10px] font-bold gap-1">
                                                        <GraduationCap className="w-3 h-3" /> {lvlLabel}
                                                    </Badge>
                                                </div>
                                            </div>

                                            <div>
                                                <h3
                                                    onClick={() =>
                                                        resource.fileUrl &&
                                                        setPreviewItem({
                                                            title: resource.name,
                                                            fileUrl: resource.fileUrl,
                                                            fileName: resource.fileName || `${resource.name}.pdf`,
                                                            fileSize: resource.fileSize,
                                                            fileMime: resource.fileMime,
                                                            subtitle: `${catLabel} • ${lvlLabel}`,
                                                        })
                                                    }
                                                    className="font-bold text-base text-slate-900 group-hover:text-[#394995] transition-colors cursor-pointer line-clamp-2"
                                                >
                                                    {resource.name}
                                                </h3>
                                                {resource.description && (
                                                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                                                        {resource.description}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-medium pt-2 border-t border-slate-100">
                                                {resource.fileSize ? (
                                                    <span className="font-bold text-slate-600">{formatFileSize(resource.fileSize)}</span>
                                                ) : null}
                                                {resource.pageCount ? <span>• {resource.pageCount} pages</span> : null}
                                                {resource.academicYear ? <span>• {resource.academicYear}</span> : null}
                                            </div>
                                        </div>

                                        {resource.fileUrl && (
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setPreviewItem({
                                                            title: resource.name,
                                                            fileUrl: resource.fileUrl,
                                                            fileName: resource.fileName || `${resource.name}.pdf`,
                                                            fileSize: resource.fileSize,
                                                            fileMime: resource.fileMime,
                                                            subtitle: `${catLabel} • ${lvlLabel}`,
                                                        })
                                                    }
                                                    className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                                                >
                                                    <Eye className="w-3.5 h-3.5" /> Aperçu
                                                </Button>
                                                <a
                                                    href={dlUrl}
                                                    download={resource.fileName || `${resource.name}.pdf`}
                                                    className="flex-1"
                                                >
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="w-full h-9 rounded-xl bg-[#394995] hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                                                    >
                                                        <Download className="w-3.5 h-3.5" /> Télécharger
                                                    </Button>
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-16 px-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 text-center space-y-2">
                            <FolderOpen className="w-10 h-10 text-slate-300 mx-auto" />
                            <p className="font-bold text-slate-700 text-sm">Aucune ressource disponible pour cette sélection</p>
                            <p className="text-xs text-slate-500">Les documents académiques publiés apparaîtront automatiquement ici.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* ─── Same-Origin Public Preview Modal ─────────────────────────────────── */}
            <Dialog open={Boolean(previewItem)} onOpenChange={(open) => !open && setPreviewItem(null)}>
                <DialogContent className="sm:max-w-5xl max-h-[94vh] flex flex-col p-0 rounded-3xl overflow-hidden shadow-2xl">
                    {previewItem && (
                        <>
                            <div className="px-6 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <DialogHeader className="text-left space-y-1 min-w-0 flex-1">
                                    <DialogTitle className="text-lg font-black text-slate-900 truncate">
                                        {previewItem.title}
                                    </DialogTitle>
                                    <DialogDescription className="text-xs text-slate-500">
                                        {previewItem.subtitle}
                                        {previewItem.fileSize ? ` • ${formatFileSize(previewItem.fileSize)}` : ''}
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="flex items-center gap-2 pr-6">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => window.open(previewProxyUrl, '_blank', 'noopener,noreferrer')}
                                        className="rounded-xl h-9 text-xs font-bold gap-1.5 cursor-pointer"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" /> Nouvel onglet
                                    </Button>
                                    <a href={previewDownloadUrl} download={previewItem.fileName}>
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="rounded-xl h-9 bg-[#394995] hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5" /> Télécharger
                                        </Button>
                                    </a>
                                </div>
                            </div>
                            <div className="flex-1 min-h-[420px] bg-slate-100 flex items-center justify-center overflow-auto">
                                {previewKind === 'pdf' ? (
                                    <iframe
                                        src={previewProxyUrl}
                                        title={previewItem.title}
                                        className="w-full h-[68vh] border-0 bg-white"
                                    />
                                ) : previewKind === 'image' ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={previewProxyUrl}
                                        alt={previewItem.title}
                                        className="max-h-[64vh] max-w-full p-4 object-contain"
                                    />
                                ) : (
                                    <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-3 m-6 max-w-md">
                                        <p className="font-bold text-sm">{previewItem.fileName}</p>
                                        <p className="text-xs text-slate-500">
                                            Téléchargez ce document pour l’ouvrir sur votre appareil.
                                        </p>
                                        <a href={previewDownloadUrl} download={previewItem.fileName}>
                                            <Button className="rounded-xl bg-[#394995] text-white text-xs font-bold gap-1.5">
                                                <Download className="w-4 h-4" /> Télécharger
                                            </Button>
                                        </a>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
