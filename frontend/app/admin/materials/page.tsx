/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  HardDrive,
  LayoutGrid,
  LayoutList,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import type { LearningMaterial, MaterialAnalytics, MaterialVisibility } from '@/types/school';
import {
  MATERIAL_CATEGORIES_FR,
  formatFileSize,
  getCategoryLabelFr,
  getFileKind,
  getFileKindBadge,
  triggerMaterialDownload,
} from '@/lib/material-upload';
import MaterialUploadDialog, {
  SimpleClassItem,
  SimpleSubjectItem,
  SimpleTeacherItem,
} from '@/components/materials/MaterialUploadDialog';
import MaterialPreviewDialog from '@/components/materials/MaterialPreviewDialog';
import MaterialEditDialog from '@/components/materials/MaterialEditDialog';
import PublicAcademicManager from '@/components/materials/PublicAcademicManager';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

function normalizeList<T>(raw: any): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.data)) return raw.data;
  return [];
}

export default function AdminMaterialsPage() {
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [analytics, setAnalytics] = useState<MaterialAnalytics | null>(null);
  const [classes, setClasses] = useState<SimpleClassItem[]>([]);
  const [teachers, setTeachers] = useState<SimpleTeacherItem[]>([]);
  const [subjects, setSubjects] = useState<SimpleSubjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & View State
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [teacherFilter, setTeacherFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [classSearch, setClassSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Dialogs
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDefaultScope, setUploadDefaultScope] = useState<MaterialVisibility>('GENERAL');
  const [uploadDefaultClassId, setUploadDefaultClassId] = useState<number | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<LearningMaterial | null>(null);
  const [editMaterial, setEditMaterial] = useState<LearningMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearningMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [matRes, analyticsRes, classesRes, usersRes, subjectsRes] = await Promise.all([
        api.get('/admin/materials'),
        api.get('/admin/materials/analytics').catch(() => ({ data: null })),
        api.get('/admin/classes').catch(() => ({ data: [] })),
        api.get('/admin/users?role=TEACHER').catch(() => ({ data: [] })),
        api.get('/admin/subjects').catch(() => ({ data: [] })),
      ]);

      setMaterials(normalizeList<LearningMaterial>(matRes.data));
      setAnalytics(analyticsRes.data || null);
      setClasses(normalizeList<SimpleClassItem>(classesRes.data));
      setTeachers(
        normalizeList<SimpleTeacherItem>(usersRes.data).filter(
          (u: any) => !u.schoolRole || u.schoolRole === 'TEACHER'
        )
      );
      setSubjects(normalizeList<SimpleSubjectItem>(subjectsRes.data));
    } catch (err) {
      console.error(err);
      toast.error('Impossible de synchroniser la bibliothèque pédagogique.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Derived counters (fallback safely even if analytics endpoint failed)
  const stats = useMemo(() => {
    const total = materials.length;
    const general = materials.filter((m) => m.visibility === 'GENERAL').length;
    const teacherSubmitted = materials.filter(
      (m) => m.uploadedBy?.schoolRole === 'TEACHER'
    ).length;
    const adminOnBehalf = materials.filter((m) => m.uploadedByAdminOnBehalf).length;
    const totalDownloads = materials.reduce((acc, m) => acc + Number(m.downloadCount || 0), 0);
    const totalStorage = materials.reduce((acc, m) => acc + Number(m.fileSize || 0), 0);
    const activeTeachers = new Set(
      materials
        .map((m) => m.teacher?.id || (m.uploadedBy?.schoolRole === 'TEACHER' ? m.uploadedBy.id : null))
        .filter(Boolean)
    ).size;

    return {
      total: analytics?.totalMaterials ?? total,
      general: analytics?.generalCount ?? general,
      teacherSubmitted: analytics?.teacherUploadsCount ?? teacherSubmitted,
      adminOnBehalf: analytics?.adminOnBehalfCount ?? adminOnBehalf,
      totalDownloads: analytics?.totalDownloads ?? totalDownloads,
      totalStorage: analytics?.totalStorageBytes ?? totalStorage,
      activeTeachers: analytics?.activeTeachersCount ?? activeTeachers,
    };
  }, [materials, analytics]);

  // Filtered materials for the main listing tabs
  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (activeTab === 'general' && m.visibility !== 'GENERAL') return false;
      if (activeTab === 'teachers' && m.uploadedBy?.schoolRole !== 'TEACHER') return false;
      if (activeTab === 'on-behalf' && !m.uploadedByAdminOnBehalf) return false;

      if (classFilter !== 'ALL') {
        const clsList = m.targetClasses || (m.classe ? [m.classe] : []);
        if (!clsList.some((c) => String(c.id) === classFilter)) return false;
      }

      if (teacherFilter !== 'ALL') {
        const tid = m.teacher?.id || (m.uploadedBy?.schoolRole === 'TEACHER' ? m.uploadedBy.id : null);
        if (String(tid) !== teacherFilter) return false;
      }

      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;

      if (q) {
        const hay = [
          m.title,
          m.description,
          m.fileName,
          m.teacher?.name,
          m.uploadedBy?.name,
          m.subject?.name,
          ...(m.targetClasses || []).map((c) => c.name),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [materials, activeTab, classFilter, teacherFilter, categoryFilter, searchQuery]);

  // Class coverage rows
  const classCoverageRows = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    const rows =
      analytics?.byClass && analytics.byClass.length > 0
        ? analytics.byClass
        : classes.map((c) => {
            const matched = materials.filter((m) =>
              (m.targetClasses || (m.classe ? [m.classe] : [])).some((tc) => tc.id === c.id)
            );
            return {
              classId: c.id,
              className: c.name,
              grade: c.grade || null,
              materialCount: matched.length,
              downloads: matched.reduce((s, m) => s + Number(m.downloadCount || 0), 0),
              totalBytes: matched.reduce((s, m) => s + Number(m.fileSize || 0), 0),
            };
          });

    return rows
      .filter((r) => !q || r.className.toLowerCase().includes(q) || (r.grade || '').toLowerCase().includes(q))
      .sort((a, b) => b.materialCount - a.materialCount || a.className.localeCompare(b.className));
  }, [analytics, classes, materials, classSearch]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    classFilter !== 'ALL' ||
    teacherFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setClassFilter('ALL');
    setTeacherFilter('ALL');
    setCategoryFilter('ALL');
  };

  const openUploadModal = (scope: MaterialVisibility, classId: number | null = null) => {
    setUploadDefaultScope(scope);
    setUploadDefaultClassId(classId);
    setUploadOpen(true);
  };

  const handleDownload = async (mat: LearningMaterial) => {
    const tid = toast.loading('Préparation du téléchargement...');
    try {
      const { downloadCount } = await triggerMaterialDownload(mat);
      if (typeof downloadCount === 'number') {
        setMaterials((prev) =>
          prev.map((m) => (m.id === mat.id ? { ...m, downloadCount } : m))
        );
      }
      toast.success('Téléchargement lancé !', { id: tid });
    } catch {
      toast.error('Impossible de télécharger ce fichier.', { id: tid });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const tid = toast.loading('Suppression de la ressource...');
    try {
      await api.delete(`/admin/materials/${deleteTarget.id}`);
      toast.success('Ressource supprimée définitivement.', { id: tid });
      setDeleteTarget(null);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Impossible de supprimer cette ressource.', {
        id: tid,
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* ─── Modern Top Header Banner ─────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 p-3 shrink-0">
              <FolderOpen className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Bibliothèque & Matériel Pédagogique
                </h1>
                <Badge className="bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 font-bold border border-indigo-200">
                  Administration
                </Badge>
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  Jusqu’à 500 Mo / fichier
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Publiez des ressources générales pour toute l’école, téléversez au nom d’un enseignant pour ses classes, et supervisez tous les supports soumis par le corps professoral.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadAll}
              disabled={loading}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 border-slate-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openUploadModal('CLASS_SPECIFIC')}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 border-indigo-200 text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              Publier pour un enseignant
            </Button>
            <Button
              size="sm"
              onClick={() => openUploadModal('GENERAL')}
              className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 shadow-sm px-4 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publier une ressource
            </Button>
          </div>
        </div>

        {/* ─── Clean 4-Card Metrics Strip ──────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Total Ressources</span>
              <HardDrive className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.total}
            </div>
            <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
              Stockage utilisé : {formatFileSize(stats.totalStorage)}
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Ressources Générales</span>
              <Globe className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.general}
            </div>
            <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
              Accessibles à toute l’école
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Supports Enseignants</span>
              <GraduationCap className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.teacherSubmitted}
            </div>
            <div className="text-[11px] text-blue-600 font-bold mt-0.5">
              {stats.activeTeachers} prof{stats.activeTeachers > 1 ? 's' : ''} actifs • {stats.adminOnBehalf} via admin
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Téléchargements</span>
              <Download className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalDownloads}
            </div>
            <div className="text-[11px] text-amber-600 font-bold mt-0.5">
              Consultations & récupérations
            </div>
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ─────────────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <TabsList className="bg-slate-200/70 dark:bg-slate-900/80 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 h-auto flex-wrap justify-start">
            <TabsTrigger value="all" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
              Toutes
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{materials.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="general" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              Général
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{stats.general}</Badge>
            </TabsTrigger>
            <TabsTrigger value="teachers" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
              Reçues des enseignants
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{stats.teacherSubmitted}</Badge>
            </TabsTrigger>
            <TabsTrigger value="on-behalf" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              Publiées pour profs
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{stats.adminOnBehalf}</Badge>
            </TabsTrigger>
            <TabsTrigger value="classes" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <Users className="w-3.5 h-3.5 text-slate-600" />
              Couverture par classe ({classes.length})
            </TabsTrigger>
            <TabsTrigger value="public-academic" className="rounded-xl text-xs font-bold gap-1.5 px-3.5 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer">
              <BookOpen className="w-3.5 h-3.5 text-violet-600" />
              Site Public (/academic)
            </TabsTrigger>
          </TabsList>

          {activeTab !== 'classes' && activeTab !== 'public-academic' && (
            <div className="flex items-center gap-1.5 self-end xl:self-auto bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <Button
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
                className={`h-8 px-3 rounded-lg text-xs font-bold gap-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" /> Liste
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className={`h-8 px-3 rounded-lg text-xs font-bold gap-1.5 cursor-pointer ${
                  viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Cartes
              </Button>
            </div>
          )}
        </div>

        {/* ─── MAIN RESOURCES VIEW (All / General / Teacher Uploads / On Behalf) ── */}
        {activeTab !== 'classes' && activeTab !== 'public-academic' && (
          <div className="space-y-4">
            {/* Search & Multi-Facet Filter Bar */}
            <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher par titre, nom de fichier, enseignant, classe ou matière..."
                    className="pl-10 h-10 rounded-xl bg-slate-50/70 border-slate-200 text-xs font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-auto">
                  <Select value={classFilter} onValueChange={setClassFilter}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[160px]">
                      <SelectValue placeholder="Toutes les classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Toutes les classes</SelectItem>
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={teacherFilter} onValueChange={setTeacherFilter}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[170px]">
                      <SelectValue placeholder="Tous les enseignants" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Tous les enseignants</SelectItem>
                      {teachers.map((t) => {
                        const name = `${t.firstName || ''} ${t.lastName || ''}`.trim() || t.username || t.email;
                        return (
                          <SelectItem key={t.id} value={String(t.id)}>
                            {name}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>

                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[165px]">
                      <SelectValue placeholder="Toutes catégories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Toutes catégories</SelectItem>
                      {MATERIAL_CATEGORIES_FR.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetFilters}
                    className="h-10 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 gap-1 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" /> Réinitialiser
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Materials Content */}
            {loading ? (
              <div className="py-24 flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200">
                <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
                <p className="text-xs font-semibold text-slate-500">Chargement de la bibliothèque...</p>
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Aucune ressource trouvée
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md">
                    {hasActiveFilters
                      ? 'Aucun document ne correspond aux filtres sélectionnés. Essayez d’élargir votre recherche.'
                      : 'Commencez par publier une ressource générale pour toute l’école ou un support pour un enseignant et sa classe.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {hasActiveFilters ? (
                    <Button variant="outline" size="sm" onClick={resetFilters} className="rounded-xl text-xs font-bold">
                      Effacer les filtres
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        onClick={() => openUploadModal('GENERAL')}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5" /> Publier une ressource générale
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openUploadModal('CLASS_SPECIFIC')}
                        className="rounded-xl text-xs font-bold gap-1.5"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Publier pour un enseignant
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ) : viewMode === 'table' ? (
              <Card className="rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50/90 dark:bg-slate-900/80">
                      <TableRow>
                        <TableHead className="text-[11px] font-bold uppercase tracking-wider text-slate-500 w-[34%]">
                          Document
                        </TableHead>
                        <TableHead className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Portée / Classes
                        </TableHead>
                        <TableHead className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Enseignant & Source
                        </TableHead>
                        <TableHead className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Taille & Date
                        </TableHead>
                        <TableHead className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMaterials.map((mat) => {
                        const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
                        const badge = getFileKindBadge(kind);
                        const isGeneral = mat.visibility === 'GENERAL';
                        const clsList = mat.targetClasses || (mat.classe ? [mat.classe] : []);

                        return (
                          <TableRow key={mat.id} className="hover:bg-slate-50/70 transition-colors">
                            <TableCell className="py-3.5">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[9px] ${badge.bg} ${badge.text} ${badge.border}`}
                                >
                                  <FileText className="w-3.5 h-3.5 mb-0.5" />
                                  {badge.label}
                                </div>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewMaterial(mat)}
                                    className="text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-600 text-left line-clamp-1 cursor-pointer"
                                    title={mat.title}
                                  >
                                    {mat.title}
                                  </button>
                                  <p className="text-[11px] text-slate-500 truncate max-w-xs" title={mat.fileName}>
                                    {mat.fileName}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    <Badge variant="outline" className="text-[10px] font-semibold py-0 px-1.5">
                                      {getCategoryLabelFr(mat.category)}
                                    </Badge>
                                    {mat.subject && (
                                      <Badge className="bg-blue-50 text-blue-700 border-none text-[10px] font-semibold py-0 px-1.5">
                                        {mat.subject.name}
                                      </Badge>
                                    )}
                                    {mat.pageCount ? (
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        {mat.pageCount} pages
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5">
                              {isGeneral ? (
                                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold gap-1">
                                  <Globe className="w-3 h-3" /> Général (Toute l’école)
                                </Badge>
                              ) : (
                                <div className="flex flex-wrap gap-1 max-w-[200px]">
                                  {clsList.slice(0, 3).map((c) => (
                                    <Badge
                                      key={c.id}
                                      className="bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10px] font-bold"
                                    >
                                      {c.name}
                                    </Badge>
                                  ))}
                                  {clsList.length > 3 && (
                                    <Badge variant="outline" className="text-[10px] font-bold">
                                      +{clsList.length - 3}
                                    </Badge>
                                  )}
                                  {clsList.length === 0 && (
                                    <span className="text-xs text-slate-400">Aucune classe</span>
                                  )}
                                </div>
                              )}
                            </TableCell>

                            <TableCell className="py-3.5">
                              <div className="space-y-1">
                                {mat.teacher ? (
                                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {mat.teacher.name}
                                  </p>
                                ) : (
                                  <p className="text-xs font-bold text-slate-700">
                                    {mat.uploadedBy?.name || 'Administration'}
                                  </p>
                                )}
                                {mat.uploadedByAdminOnBehalf ? (
                                  <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold gap-1">
                                    <ShieldCheck className="w-2.5 h-2.5" /> Via Admin
                                  </Badge>
                                ) : mat.uploadedBy?.schoolRole === 'TEACHER' ? (
                                  <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                                    Soumis par enseignant
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[10px] font-semibold">
                                    Administration
                                  </Badge>
                                )}
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {formatFileSize(mat.fileSize)}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {new Date(mat.createdAt).toLocaleDateString('fr-FR')}
                              </div>
                              <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                                {mat.downloadCount || 0} téléch.
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Aperçu"
                                  onClick={() => setPreviewMaterial(mat)}
                                  className="h-8 w-8 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Télécharger"
                                  onClick={() => handleDownload(mat)}
                                  className="h-8 w-8 rounded-lg text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Modifier"
                                  onClick={() => setEditMaterial(mat)}
                                  className="h-8 w-8 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Supprimer"
                                  onClick={() => setDeleteTarget(mat)}
                                  className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            ) : (
              /* Grid View */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredMaterials.map((mat) => {
                  const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
                  const badge = getFileKindBadge(kind);
                  const isGeneral = mat.visibility === 'GENERAL';
                  const clsList = mat.targetClasses || (mat.classe ? [mat.classe] : []);

                  return (
                    <Card
                      key={mat.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between bg-white dark:bg-slate-900"
                    >
                      <CardContent className="p-5 space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge className={`${badge.bg} ${badge.text} border ${badge.border} text-[10px] font-bold`}>
                              {badge.label}
                            </Badge>
                            {isGeneral ? (
                              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold gap-1">
                                <Globe className="w-3 h-3" /> Général
                              </Badge>
                            ) : (
                              clsList.slice(0, 2).map((c) => (
                                <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10px] font-bold">
                                  {c.name}
                                </Badge>
                              ))
                            )}
                            {clsList.length > 2 && (
                              <Badge variant="outline" className="text-[10px] font-bold">
                                +{clsList.length - 2}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditMaterial(mat)}
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-indigo-600 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(mat)}
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div>
                          <h3
                            onClick={() => setPreviewMaterial(mat)}
                            className="font-bold text-sm text-slate-900 dark:text-white hover:text-indigo-600 cursor-pointer line-clamp-2"
                          >
                            {mat.title}
                          </h3>
                          {mat.description && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{mat.description}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-1">
                          <span className="font-semibold text-slate-700">{formatFileSize(mat.fileSize)}</span>
                          {mat.pageCount ? <span>• {mat.pageCount} pages</span> : null}
                          <span>• {mat.downloadCount || 0} téléch.</span>
                          <span>• {new Date(mat.createdAt).toLocaleDateString('fr-FR')}</span>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                          <div className="truncate text-slate-600 font-medium">
                            {mat.teacher ? `Prof : ${mat.teacher.name}` : `Par : ${mat.uploadedBy?.name || 'Admin'}`}
                          </div>
                          {mat.uploadedByAdminOnBehalf && (
                            <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold shrink-0">
                              Via Admin
                            </Badge>
                          )}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewMaterial(mat)}
                            className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Aperçu
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleDownload(mat)}
                            className="flex-1 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> Télécharger
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: CLASS COVERAGE (Clean Table Replacing Old Cluttered Grid) ──── */}
        <TabsContent value="classes" className="space-y-4">
          <Card className="rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  Répartition des ressources par classe
                </h2>
                <p className="text-xs text-slate-500">
                  Identifiez rapidement les classes disposant de supports et publiez directement dans une classe.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder="Filtrer une classe..."
                  className="pl-9 h-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/80">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Classe</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Documents</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Volume</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Téléchargements</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classCoverageRows.map((row) => (
                    <TableRow key={row.classId} className="hover:bg-slate-50/70">
                      <TableCell className="font-bold text-sm text-slate-900 dark:text-white">
                        {row.className}
                        {row.grade && (
                          <span className="ml-2 text-xs font-normal text-slate-400">({row.grade})</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            row.materialCount > 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                              : 'bg-slate-100 text-slate-500 border-none font-semibold'
                          }
                        >
                          {row.materialCount} document{row.materialCount > 1 ? 's' : ''}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-600">
                        {formatFileSize(row.totalBytes)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-600">
                        {row.downloads}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setClassFilter(String(row.classId));
                              setActiveTab('all');
                            }}
                            className="h-8 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5 mr-1" /> Voir
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => openUploadModal('CLASS_SPECIFIC', row.classId)}
                            className="h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" /> Publier
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* ─── TAB: PUBLIC /ACADEMIC RESOURCES & CALENDARS ────────────────────── */}
        <TabsContent value="public-academic" className="space-y-4">
          <PublicAcademicManager />
        </TabsContent>
      </Tabs>

      {/* ─── Dialogs ─────────────────────────────────────────────────────────── */}
      <MaterialUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        mode="ADMIN"
        defaultScope={uploadDefaultScope}
        defaultClassId={uploadDefaultClassId}
        classes={classes}
        teachers={teachers}
        subjects={subjects}
        onSuccess={() => loadAll()}
      />

      <MaterialPreviewDialog
        material={previewMaterial}
        open={Boolean(previewMaterial)}
        onOpenChange={(open) => !open && setPreviewMaterial(null)}
        onDownloadCountUpdate={(id, count) => {
          setMaterials((prev) =>
            prev.map((m) => (m.id === id ? { ...m, downloadCount: count } : m))
          );
        }}
      />

      <MaterialEditDialog
        material={editMaterial}
        open={Boolean(editMaterial)}
        onOpenChange={(open) => !open && setEditMaterial(null)}
        mode="ADMIN"
        classes={classes}
        teachers={teachers}
        subjects={subjects}
        onSaved={() => loadAll()}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-black text-slate-900">
              Supprimer cette ressource ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500">
              Le document <strong>« {deleteTarget?.title} »</strong> et son fichier associé seront définitivement supprimés et ne seront plus accessibles aux utilisateurs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-xl text-xs font-bold">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={confirmDelete}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5"
            >
              {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
