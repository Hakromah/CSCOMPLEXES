/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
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
import MaterialPreviewDialog from '@/components/materials/MaterialPreviewDialog';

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

export default function StudentMaterialsPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeTab, setActiveTab] = useState<'all' | 'classes' | 'general'>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewMaterial, setPreviewMaterial] = useState<LearningMaterial | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [classesRes, matRes] = await Promise.all([
        api.get('/student/classes').catch(() => ({ data: [] })),
        api.get('/student/materials'),
      ]);
      setClasses(Array.isArray(classesRes.data) ? classesRes.data : []);
      setMaterials(Array.isArray(matRes.data) ? matRes.data : []);
    } catch (err) {
      console.error(err);
      toast.error('Impossible de charger vos ressources pédagogiques.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const classMaterials = useMemo(
    () => materials.filter((m) => m.visibility !== 'GENERAL'),
    [materials]
  );

  const generalMaterials = useMemo(
    () => materials.filter((m) => m.visibility === 'GENERAL'),
    [materials]
  );

  const availableSubjects = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of materials) {
      if (m.subject?.id && m.subject?.name) map.set(m.subject.id, m.subject.name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (activeTab === 'general' && m.visibility !== 'GENERAL') return false;
      if (activeTab === 'classes' && m.visibility === 'GENERAL') return false;

      if (selectedClassId !== 'ALL' && m.visibility !== 'GENERAL') {
        const clsList = m.targetClasses || (m.classe ? [m.classe] : []);
        if (!clsList.some((c) => String(c.id) === selectedClassId)) return false;
      }

      if (subjectFilter !== 'ALL' && String(m.subject?.id || '') !== subjectFilter) return false;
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
  }, [materials, activeTab, selectedClassId, subjectFilter, categoryFilter, searchQuery]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    selectedClassId !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedClassId('ALL');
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
      toast.error('Impossible de télécharger ce document.', { id: tid });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 p-3 shrink-0">
              <BookOpen className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Matériel Pédagogique
                </h1>
                <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                  Bibliothèque Élève
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Retrouvez tous les cours, manuels et exercices publiés par vos enseignants ainsi que les ressources générales de l’établissement.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadAll}
            disabled={loading}
            className="h-10 rounded-xl text-xs font-bold gap-1.5 self-start md:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>

        {/* 3-Card KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Total Disponible</span>
              <FolderOpen className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{materials.length}</div>
            <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
              Tous supports confondus
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Cours de mes classes</span>
              <GraduationCap className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{classMaterials.length}</div>
            <div className="text-[11px] text-blue-600 font-bold mt-0.5">
              {classes.length} classe{classes.length > 1 ? 's' : ''} inscrite{classes.length > 1 ? 's' : ''}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Bibliothèque Générale</span>
              <Globe className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{generalMaterials.length}</div>
            <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
              Documents officiels pour toute l’école
            </div>
          </div>
        </div>
      </div>

      {/* Scope Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-4">
        <TabsList className="bg-slate-200/70 p-1 rounded-2xl border border-slate-200 h-auto flex-wrap justify-start">
          <TabsTrigger value="all" className="rounded-xl text-xs font-bold gap-1.5 px-4 py-2 data-[state=active]:bg-white cursor-pointer">
            <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
            Tout afficher ({materials.length})
          </TabsTrigger>
          <TabsTrigger value="classes" className="rounded-xl text-xs font-bold gap-1.5 px-4 py-2 data-[state=active]:bg-white cursor-pointer">
            <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
            Mes classes ({classMaterials.length})
          </TabsTrigger>
          <TabsTrigger value="general" className="rounded-xl text-xs font-bold gap-1.5 px-4 py-2 data-[state=active]:bg-white cursor-pointer">
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            Ressources générales ({generalMaterials.length})
          </TabsTrigger>
        </TabsList>

        {/* Class Chips (if enrolled in multiple classes and not in general-only tab) */}
        {activeTab !== 'general' && classes.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedClassId('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedClassId === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              Toutes mes classes
            </button>
            {classes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedClassId(String(c.id))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedClassId === String(c.id)
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Search & Filters */}
        <Card className="rounded-2xl border border-slate-200 shadow-xs">
          <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un cours, un manuel, un enseignant ou une matière..."
                className="pl-10 h-10 rounded-xl bg-slate-50/70 border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-semibold min-w-[160px]">
                  <SelectValue placeholder="Toutes matières" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toutes matières</SelectItem>
                  {availableSubjects.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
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

        {/* Grid of Resources */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200">
            <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-500">Chargement de la bibliothèque...</p>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 space-y-2">
            <FileText className="w-12 h-12 text-slate-300" />
            <h3 className="text-base font-bold text-slate-900">Aucune ressource disponible</h3>
            <p className="text-xs text-slate-500 max-w-md">
              {hasFilters
                ? 'Essayez de modifier vos filtres de recherche.'
                : 'Les cours et documents publiés par vos professeurs et l’administration apparaîtront automatiquement ici.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMaterials.map((mat) => {
              const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
              const badge = getFileKindBadge(kind);
              const isGeneral = mat.visibility === 'GENERAL';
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
                          clsList.slice(0, 2).map((c) => (
                            <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10px] font-bold">
                              {c.name}
                            </Badge>
                          ))
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-slate-500 shrink-0">
                        {formatFileSize(mat.fileSize)}
                      </span>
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
                      {mat.pageCount ? (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {mat.pageCount} pages
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                      <span className="truncate font-medium">
                        {mat.teacher
                          ? `Prof. ${mat.teacher.name}`
                          : mat.uploadedBy?.name || 'Administration'}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3" />
                        {new Date(mat.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    {mat.uploadedByAdminOnBehalf && (
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        Publié via l’administration pour l’enseignant
                      </div>
                    )}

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
      </Tabs>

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
    </div>
  );
}
