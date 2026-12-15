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
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import type { LearningMaterial } from '@/types/school';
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
} from '@/components/materials/MaterialUploadDialog';
import MaterialPreviewDialog from '@/components/materials/MaterialPreviewDialog';
import MaterialEditDialog from '@/components/materials/MaterialEditDialog';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

export default function TeacherMaterialsPage() {
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [classes, setClasses] = useState<SimpleClassItem[]>([]);
  const [subjects, setSubjects] = useState<SimpleSubjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeTab, setActiveTab] = useState<'my-classes' | 'general'>('my-classes');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Dialogs
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState<LearningMaterial | null>(null);
  const [editMaterial, setEditMaterial] = useState<LearningMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearningMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [matRes, classRes, subjRes] = await Promise.all([
        api.get('/teacher/materials'),
        api.get('/teacher/materials/my-classes'),
        api.get('/teacher/subjects').catch(() => ({ data: [] })),
      ]);
      setMaterials(Array.isArray(matRes.data) ? matRes.data : []);
      setClasses(Array.isArray(classRes.data) ? classRes.data : []);
      setSubjects(Array.isArray(subjRes.data) ? subjRes.data : []);
    } catch (err) {
      console.error(err);
      toast.error('Impossible de charger les ressources pédagogiques.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const myClassMaterials = useMemo(
    () => materials.filter((m) => m.visibility !== 'GENERAL'),
    [materials]
  );

  const generalMaterials = useMemo(
    () => materials.filter((m) => m.visibility === 'GENERAL'),
    [materials]
  );

  const stats = useMemo(() => {
    const adminForMe = myClassMaterials.filter((m) => m.uploadedByAdminOnBehalf).length;
    const totalDownloads = myClassMaterials.reduce((acc, m) => acc + Number(m.downloadCount || 0), 0);
    return {
      myCount: myClassMaterials.length,
      adminForMe,
      generalCount: generalMaterials.length,
      totalDownloads,
    };
  }, [myClassMaterials, generalMaterials]);

  const filteredMaterials = useMemo(() => {
    const base = activeTab === 'general' ? generalMaterials : myClassMaterials;
    const q = searchQuery.trim().toLowerCase();

    return base.filter((m) => {
      if (activeTab === 'my-classes' && classFilter !== 'ALL') {
        const clsList = m.targetClasses || (m.classe ? [m.classe] : []);
        if (!clsList.some((c) => String(c.id) === classFilter)) return false;
      }
      if (subjectFilter !== 'ALL' && String(m.subject?.id || '') !== subjectFilter) return false;
      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;

      if (q) {
        const hay = [
          m.title,
          m.description,
          m.fileName,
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
  }, [activeTab, generalMaterials, myClassMaterials, classFilter, subjectFilter, categoryFilter, searchQuery]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    classFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setClassFilter('ALL');
    setSubjectFilter('ALL');
    setCategoryFilter('ALL');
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
    const tid = toast.loading('Suppression en cours...');
    try {
      await api.delete(`/teacher/materials/${deleteTarget.id}`);
      toast.success('Ressource supprimée avec succès.', { id: tid });
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Action non autorisée.', { id: tid });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* ─── Modern Header Banner ─────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 p-3 shrink-0">
              <BookOpen className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Ressources Pédagogiques
                </h1>
                <Badge className="bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                  Espace Enseignant
                </Badge>
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  Fichiers jusqu’à 500 Mo
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Partagez vos supports de cours, manuels (100+ pages) et exercices avec vos classes. L’administration reçoit automatiquement une copie de chaque publication.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={loading}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            <Button
              size="sm"
              onClick={() => setUploadOpen(true)}
              className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 shadow-sm px-4 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publier un support
            </Button>
          </div>
        </div>

        {/* ─── 4-Card KPI Strip ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Mes Supports</span>
              <GraduationCap className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.myCount}
            </div>
            <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
              Répartis sur {classes.length} classe{classes.length > 1 ? 's' : ''}
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Publiés via Admin</span>
              <ShieldCheck className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.adminForMe}
            </div>
            <div className="text-[11px] text-amber-600 font-bold mt-0.5">
              Ajoutés en votre nom
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Bibliothèque Générale</span>
              <Globe className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.generalCount}
            </div>
            <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
              Documents officiels de l’école
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Téléchargements</span>
              <Download className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalDownloads}
            </div>
            <div className="text-[11px] text-blue-600 font-bold mt-0.5">
              Sur vos supports de classe
            </div>
          </div>
        </div>
      </div>

      {/* ─── Tabs + View Switcher ─────────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="bg-slate-200/70 dark:bg-slate-900/80 p-1 rounded-2xl border border-slate-200 h-auto">
            <TabsTrigger
              value="my-classes"
              className="rounded-xl text-xs font-bold gap-1.5 px-4 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
              Mes supports de classe
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{stats.myCount}</Badge>
            </TabsTrigger>
            <TabsTrigger
              value="general"
              className="rounded-xl text-xs font-bold gap-1.5 px-4 py-2 data-[state=active]:bg-white data-[state=active]:shadow-xs cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              Ressources générales de l’école
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{stats.generalCount}</Badge>
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-1.5 self-end sm:self-auto bg-white p-1 rounded-xl border border-slate-200">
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
          </div>
        </div>

        {/* Filter Bar */}
        <Card className="rounded-2xl border border-slate-200 shadow-xs">
          <CardContent className="p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un support, fichier ou matière..."
                className="pl-10 h-10 rounded-xl bg-slate-50/70 border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {activeTab === 'my-classes' && (
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[155px]">
                    <SelectValue placeholder="Toutes mes classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Toutes mes classes</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[155px]">
                  <SelectValue placeholder="Toutes matières" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toutes matières</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[160px]">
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

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-10 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Effacer
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Listing */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200">
            <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-500">Chargement de vos ressources...</p>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {activeTab === 'general'
                  ? 'Aucune ressource générale publiée pour le moment'
                  : 'Aucun support pédagogique trouvé'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                {activeTab === 'general'
                  ? 'Les documents partagés par l’administration pour l’ensemble de l’établissement apparaîtront ici.'
                  : 'Publiez vos cours, manuels PDF (même 100+ pages) ou exercices pour vos élèves et l’administration.'}
              </p>
            </div>
            {activeTab === 'my-classes' && (
              <Button
                size="sm"
                onClick={() => setUploadOpen(true)}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 mt-2"
              >
                <Plus className="w-4 h-4" /> Publier mon premier support
              </Button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMaterials.map((mat) => {
              const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
              const badge = getFileKindBadge(kind);
              const isGeneral = mat.visibility === 'GENERAL';
              const canManage = !isGeneral && !mat.uploadedByAdminOnBehalf;
              const clsList = mat.targetClasses || (mat.classe ? [mat.classe] : []);

              return (
                <Card
                  key={mat.id}
                  className="rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between bg-white"
                >
                  <CardContent className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge className={`${badge.bg} ${badge.text} border ${badge.border} text-[10px] font-bold`}>
                          {badge.label}
                        </Badge>
                        {isGeneral ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold gap-1">
                            <Globe className="w-3 h-3" /> Général
                          </Badge>
                        ) : (
                          clsList.map((c) => (
                            <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10px] font-bold">
                              {c.name}
                            </Badge>
                          ))
                        )}
                      </div>

                      {canManage && (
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
                      )}
                    </div>

                    <div>
                      <h3
                        onClick={() => setPreviewMaterial(mat)}
                        className="font-bold text-sm text-slate-900 hover:text-indigo-600 cursor-pointer line-clamp-2"
                      >
                        {mat.title}
                      </h3>
                      {mat.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{mat.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] font-semibold">
                        {getCategoryLabelFr(mat.category)}
                      </Badge>
                      {mat.subject && (
                        <Badge className="bg-blue-50 text-blue-700 border-none text-[10px] font-semibold">
                          {mat.subject.name}
                        </Badge>
                      )}
                      {mat.uploadedByAdminOnBehalf && (
                        <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold gap-1">
                          <ShieldCheck className="w-3 h-3" /> Publié par l’admin pour vous
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                      <span className="font-semibold text-slate-700">{formatFileSize(mat.fileSize)}</span>
                      {mat.pageCount ? <span>• {mat.pageCount} pages</span> : null}
                      <span>• {mat.downloadCount || 0} téléch.</span>
                      <span>• {new Date(mat.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>

                    <div className="flex gap-2">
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
        ) : (
          <Card className="rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Document</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Portée / Classes</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500">Taille & Date</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase text-slate-500 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMaterials.map((mat) => {
                    const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
                    const badge = getFileKindBadge(kind);
                    const isGeneral = mat.visibility === 'GENERAL';
                    const canManage = !isGeneral && !mat.uploadedByAdminOnBehalf;
                    const clsList = mat.targetClasses || (mat.classe ? [mat.classe] : []);

                    return (
                      <TableRow key={mat.id} className="hover:bg-slate-50/70">
                        <TableCell className="py-3">
                          <div className="flex items-start gap-3">
                            <div className={`w-9 h-9 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[9px] ${badge.bg} ${badge.text} ${badge.border}`}>
                              <FileText className="w-3.5 h-3.5" />
                              {badge.label}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setPreviewMaterial(mat)}
                                className="text-sm font-bold text-slate-900 hover:text-indigo-600 text-left cursor-pointer"
                              >
                                {mat.title}
                              </button>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <span className="truncate max-w-xs">{mat.fileName}</span>
                                {mat.uploadedByAdminOnBehalf && (
                                  <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold">
                                    Via Admin
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isGeneral ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              Général
                            </Badge>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {clsList.map((c) => (
                                <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border-none text-[10px] font-bold">
                                  {c.name}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-bold text-slate-700">{formatFileSize(mat.fileSize)}</div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(mat.createdAt).toLocaleDateString('fr-FR')} • {mat.downloadCount || 0} téléch.
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => setPreviewMaterial(mat)} className="h-8 w-8 rounded-lg cursor-pointer">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDownload(mat)} className="h-8 w-8 rounded-lg cursor-pointer">
                              <Download className="w-4 h-4" />
                            </Button>
                            {canManage && (
                              <>
                                <Button variant="ghost" size="icon" onClick={() => setEditMaterial(mat)} className="h-8 w-8 rounded-lg cursor-pointer">
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(mat)} className="h-8 w-8 rounded-lg text-rose-500 cursor-pointer">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </Tabs>

      {/* Dialogs */}
      <MaterialUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        mode="TEACHER"
        classes={classes}
        subjects={subjects}
        onSuccess={() => loadData()}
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
        mode="TEACHER"
        classes={classes}
        subjects={subjects}
        onSaved={() => loadData()}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-black">Supprimer ce support ?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500">
              Le document <strong>« {deleteTarget?.title} »</strong> sera supprimé de vos classes.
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
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
