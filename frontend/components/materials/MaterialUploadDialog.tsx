/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UploadCloud,
  Globe,
  UserCheck,
  FileText,
  X,
  Check,
  Search,
  Loader2,
  AlertTriangle,
  BookOpen,
  ShieldCheck,
  Sparkles,
  Users,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import {
  ACCEPTED_FILE_EXTENSIONS,
  MAX_MATERIAL_FILE_SIZE,
  MATERIAL_CATEGORIES_FR,
  UploadProgressState,
  detectPdfPageCount,
  formatDuration,
  formatFileSize,
  getFileKind,
  getFileKindBadge,
  uploadMaterialChunked,
} from '@/lib/material-upload';
import type { LearningMaterial, MaterialCategory, MaterialVisibility } from '@/types/school';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface SimpleClassItem {
  id: number;
  name: string;
  grade?: string | null;
  subjects?: Array<{ id: number; name: string; code?: string | null }>;
  students?: any[];
}

export interface SimpleTeacherItem {
  id: number;
  userId?: string | null;
  username?: string;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  email?: string;
}

export interface SimpleSubjectItem {
  id: number;
  name: string;
  code?: string | null;
}

interface MaterialUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'ADMIN' | 'TEACHER';
  defaultScope?: MaterialVisibility;
  defaultClassId?: number | null;
  classes: SimpleClassItem[];
  teachers?: SimpleTeacherItem[];
  subjects: SimpleSubjectItem[];
  onSuccess: (created: LearningMaterial) => void;
}

function getTeacherDisplayName(t: SimpleTeacherItem): string {
  const full = `${t.firstName || ''} ${t.lastName || ''}`.trim();
  return full || t.name || t.username || t.email || `Enseignant #${t.id}`;
}

export default function MaterialUploadDialog({
  open,
  onOpenChange,
  mode,
  defaultScope = 'GENERAL',
  defaultClassId = null,
  classes,
  teachers = [],
  subjects,
  onSuccess,
}: MaterialUploadDialogProps) {
  const [visibility, setVisibility] = useState<MaterialVisibility>(
    mode === 'ADMIN' ? defaultScope : 'CLASS_SPECIFIC'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('COURSE_NOTES');
  const [selectedClassIds, setSelectedClassIds] = useState<number[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('NONE');
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(null);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherClasses, setTeacherClasses] = useState<SimpleClassItem[]>([]);
  const [loadingTeacherClasses, setLoadingTeacherClasses] = useState(false);
  const [showAllSchoolClasses, setShowAllSchoolClasses] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<string>('');
  const [detectingPages, setDetectingPages] = useState(false);
  const [notifyRecipients, setNotifyRecipients] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync defaults when dialog opens
  useEffect(() => {
    if (!open) return;
    setVisibility(mode === 'ADMIN' ? defaultScope : 'CLASS_SPECIFIC');
    if (defaultClassId) {
      setSelectedClassIds([defaultClassId]);
      if (mode === 'ADMIN') setVisibility('CLASS_SPECIFIC');
    } else if (mode === 'TEACHER' && classes.length === 1) {
      setSelectedClassIds([classes[0].id]);
    } else {
      setSelectedClassIds([]);
    }
    setTitle('');
    setDescription('');
    setCategory(mode === 'ADMIN' && defaultScope === 'GENERAL' ? 'ADMINISTRATIVE' : 'COURSE_NOTES');
    setSelectedSubjectId('NONE');
    setSelectedTeacherId(null);
    setTeacherSearch('');
    setTeacherClasses([]);
    setShowAllSchoolClasses(false);
    setFile(null);
    setPageCount('');
    setNotifyRecipients(true);
    setProgress(null);
    setUploading(false);
  }, [open, mode, defaultScope, defaultClassId, classes]);

  // Load selected teacher's assigned classes when Admin picks a teacher
  useEffect(() => {
    if (mode !== 'ADMIN' || !selectedTeacherId) {
      setTeacherClasses([]);
      return;
    }
    let cancelled = false;
    setLoadingTeacherClasses(true);
    api
      .get(`/admin/teachers/${selectedTeacherId}/classes`)
      .then((res) => {
        if (cancelled) return;
        const list: SimpleClassItem[] = Array.isArray(res.data) ? res.data : [];
        setTeacherClasses(list);
        if (list.length > 0) {
          setSelectedClassIds(list.length === 1 ? [list[0].id] : []);
          setShowAllSchoolClasses(false);
        } else {
          setShowAllSchoolClasses(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTeacherClasses([]);
          setShowAllSchoolClasses(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTeacherClasses(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, selectedTeacherId]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) => {
      const name = getTeacherDisplayName(t).toLowerCase();
      const uid = (t.userId || '').toLowerCase();
      const email = (t.email || '').toLowerCase();
      return name.includes(q) || uid.includes(q) || email.includes(q);
    });
  }, [teachers, teacherSearch]);

  const selectedTeacherObj = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  // Classes displayed for selection
  const displayedClasses = useMemo(() => {
    if (mode === 'TEACHER') return classes;
    if (selectedTeacherId && !showAllSchoolClasses) {
      return teacherClasses;
    }
    return classes;
  }, [mode, classes, selectedTeacherId, showAllSchoolClasses, teacherClasses]);

  // Prioritize subjects taught in the selected classes
  const prioritizedSubjects = useMemo(() => {
    const classSource = mode === 'TEACHER' ? classes : teacherClasses.length > 0 ? teacherClasses : classes;
    const matched = new Map<number, SimpleSubjectItem>();
    for (const cls of classSource) {
      if (selectedClassIds.length === 0 || selectedClassIds.includes(cls.id)) {
        for (const s of cls.subjects || []) {
          if (s?.id && !matched.has(s.id)) matched.set(s.id, s);
        }
      }
    }
    const assigned = Array.from(matched.values());
    const others = subjects.filter((s) => !matched.has(s.id));
    return { assigned, others };
  }, [mode, classes, teacherClasses, selectedClassIds, subjects]);

  const handleFileSelect = async (picked: File | null) => {
    if (!picked) return;
    if (picked.size > MAX_MATERIAL_FILE_SIZE) {
      toast.error(
        `Fichier trop volumineux (${formatFileSize(picked.size)}). Limite maximale : ${formatFileSize(MAX_MATERIAL_FILE_SIZE)}.`
      );
      return;
    }
    setFile(picked);
    if (!title.trim()) {
      const cleanName = picked.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setTitle(cleanName);
    }

    if (picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf')) {
      setDetectingPages(true);
      const pages = await detectPdfPageCount(picked);
      setDetectingPages(false);
      if (pages && pages > 0) {
        setPageCount(String(pages));
      } else {
        setPageCount('');
      }
    } else {
      setPageCount('');
    }
  };

  const toggleClass = (id: number) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllDisplayed = () => {
    const ids = displayedClasses.map((c) => c.id);
    if (ids.length === 0) return;
    const allSelected = ids.every((id) => selectedClassIds.includes(id));
    setSelectedClassIds(allSelected ? [] : ids);
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error('Veuillez sélectionner un fichier à publier.');
      return;
    }
    if (!title.trim()) {
      toast.error('Veuillez saisir un titre pour la ressource.');
      return;
    }
    if (visibility === 'CLASS_SPECIFIC' && selectedClassIds.length === 0) {
      toast.error('Veuillez sélectionner au moins une classe cible.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setUploading(true);

    try {
      const created = await uploadMaterialChunked(
        file,
        {
          title: title.trim(),
          description: description.trim(),
          category,
          visibility,
          classIds: visibility === 'CLASS_SPECIFIC' ? selectedClassIds : [],
          subjectId: selectedSubjectId !== 'NONE' ? Number(selectedSubjectId) : null,
          teacherId: mode === 'ADMIN' && visibility === 'CLASS_SPECIFIC' ? selectedTeacherId : null,
          pageCount: pageCount && Number(pageCount) > 0 ? Number(pageCount) : null,
          notifyRecipients,
        },
        (state) => setProgress(state),
        controller.signal
      );

      toast.success(
        visibility === 'GENERAL'
          ? 'Ressource générale publiée pour toute l’école !'
          : mode === 'ADMIN' && selectedTeacherObj
            ? `Ressource publiée au nom de ${getTeacherDisplayName(selectedTeacherObj)} !`
            : 'Ressource publiée et transmise à l’administration avec succès !'
      );
      onSuccess(created);
      onOpenChange(false);
    } catch (err: any) {
      if (err?.message === 'CANCELLED') {
        toast.info('Téléversement annulé.');
      } else {
        const msg =
          err?.response?.data?.error?.message ||
          err?.message ||
          'Échec du téléversement. Vérifiez votre connexion et réessayez.';
        toast.error(msg);
      }
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const fileKind = file ? getFileKind(file.name, file.type) : 'pdf';
  const fileBadge = getFileKindBadge(fileKind);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (uploading && !next) return; // prevent accidental backdrop close during large upload
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl p-0 border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Top Banner Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-indigo-50/40 dark:from-slate-900 dark:to-slate-900">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {mode === 'ADMIN' ? 'Publier une ressource pédagogique' : 'Partager un support de cours'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Transfert haute capacité jusqu’à 500 Mo (manuels 100+ pages, PDF, cours, exercices) avec reprise automatique par segments.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-5">
          {/* ADMIN MODE: 2-Card Audience Selector */}
          {mode === 'ADMIN' && (
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Destination de la ressource
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setVisibility('GENERAL');
                    setSelectedTeacherId(null);
                    setSelectedClassIds([]);
                  }}
                  className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    visibility === 'GENERAL'
                      ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/20 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        visibility === 'GENERAL'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                    </div>
                    {visibility === 'GENERAL' && (
                      <Badge className="bg-emerald-600 text-white text-[10px] font-bold">Sélectionné</Badge>
                    )}
                  </div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    Général (Toute l’école)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Accessible à tous les élèves, enseignants, parents et à l’administration.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setVisibility('CLASS_SPECIFIC')}
                  className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    visibility === 'CLASS_SPECIFIC'
                      ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/20 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        visibility === 'CLASS_SPECIFIC'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <UserCheck className="w-4 h-4" />
                    </div>
                    {visibility === 'CLASS_SPECIFIC' && (
                      <Badge className="bg-indigo-600 text-white text-[10px] font-bold">Sélectionné</Badge>
                    )}
                  </div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    Enseignant & Classe spécifique
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Publier au nom d’un enseignant (problème d’accès ou de connexion) ou pour une classe précise.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* TEACHER MODE: Info Banner */}
          {mode === 'TEACHER' && (
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-blue-900">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <span className="font-bold">Diffusion automatique :</span> cette ressource sera immédiatement accessible aux élèves des classes choisies et transmise à l’administration pour suivi pédagogique.
              </div>
            </div>
          )}

          {/* ADMIN: Teacher Picker (when CLASS_SPECIFIC) */}
          {mode === 'ADMIN' && visibility === 'CLASS_SPECIFIC' && (
            <div className="space-y-2.5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                  Enseignant concerné (facultatif — recommandé si publication au nom du prof)
                </Label>
                {selectedTeacherId && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setSelectedTeacherId(null);
                      setShowAllSchoolClasses(false);
                    }}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Retirer
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  disabled={uploading}
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Rechercher un enseignant par nom, matricule ou e-mail..."
                  className="pl-9 h-10 bg-white dark:bg-slate-950 rounded-xl text-xs"
                />
              </div>

              <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {filteredTeachers.length === 0 ? (
                  <p className="col-span-full text-xs text-slate-400 text-center py-3">
                    Aucun enseignant trouvé.
                  </p>
                ) : (
                  filteredTeachers.map((t) => {
                    const isSelected = selectedTeacherId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={uploading}
                        onClick={() => setSelectedTeacherId(isSelected ? null : t.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{getTeacherDisplayName(t)}</p>
                          <p className={`text-[10px] truncate ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                            {t.userId || t.email || `ID #${t.id}`}
                          </p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              {selectedTeacherObj && (
                <div className="flex items-center gap-2 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Publié au nom de <strong>{getTeacherDisplayName(selectedTeacherObj)}</strong> — apparaîtra aussi dans son espace enseignant.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Target Classes Selection (when CLASS_SPECIFIC) */}
          {visibility === 'CLASS_SPECIFIC' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Classes cibles <span className="text-rose-500">*</span>
                  {selectedClassIds.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {selectedClassIds.length} sélectionnée{selectedClassIds.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </Label>
                <div className="flex items-center gap-3">
                  {mode === 'ADMIN' && selectedTeacherId && (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => setShowAllSchoolClasses((prev) => !prev)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {showAllSchoolClasses
                        ? `Afficher uniquement les classes de l’enseignant (${teacherClasses.length})`
                        : `Afficher toutes les classes (${classes.length})`}
                    </button>
                  )}
                  {displayedClasses.length > 1 && (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={handleSelectAllDisplayed}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Tout sélectionner
                    </button>
                  )}
                </div>
              </div>

              {loadingTeacherClasses ? (
                <div className="flex items-center gap-2 text-xs text-slate-500 py-4 justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  Chargement des classes de l’enseignant...
                </div>
              ) : displayedClasses.length === 0 ? (
                <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <span>
                    {mode === 'ADMIN' && selectedTeacherId
                      ? 'Cet enseignant n’a pas encore de classe assignée.'
                      : 'Aucune classe disponible.'}
                  </span>
                  {mode === 'ADMIN' && selectedTeacherId && !showAllSchoolClasses && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowAllSchoolClasses(true)}
                      className="h-7 text-xs rounded-lg"
                    >
                      Voir toutes les classes
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2.5 bg-slate-50/70 dark:bg-slate-900/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  {displayedClasses.map((cls) => {
                    const active = selectedClassIds.includes(cls.id);
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        disabled={uploading}
                        onClick={() => toggleClass(cls.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{cls.name}</span>
                        {cls.grade && (
                          <span className={`text-[10px] ${active ? 'text-indigo-200' : 'text-slate-400'}`}>
                            ({cls.grade})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Core Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Titre de la ressource <span className="text-rose-500">*</span>
              </Label>
              <Input
                disabled={uploading}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Manuel complet de Mathématiques — Chapitres 1 à 12"
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Catégorie
              </Label>
              <Select
                disabled={uploading}
                value={category}
                onValueChange={(v) => setCategory(v as MaterialCategory)}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MATERIAL_CATEGORIES_FR.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                Matière (facultatif)
              </Label>
              <Select
                disabled={uploading}
                value={selectedSubjectId}
                onValueChange={setSelectedSubjectId}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Toutes / Générale" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Aucune matière spécifique</SelectItem>
                  {prioritizedSubjects.assigned.length > 0 && (
                    <>
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-indigo-600">
                        Matières assignées
                      </div>
                      {prioritizedSubjects.assigned.map((s) => (
                        <SelectItem key={`a-${s.id}`} value={String(s.id)}>
                          {s.name} {s.code ? `(${s.code})` : ''}
                        </SelectItem>
                      ))}
                    </>
                  )}
                  {prioritizedSubjects.others.length > 0 && (
                    <>
                      {prioritizedSubjects.assigned.length > 0 && (
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">
                          Autres matières
                        </div>
                      )}
                      {prioritizedSubjects.others.map((s) => (
                        <SelectItem key={`o-${s.id}`} value={String(s.id)}>
                          {s.name} {s.code ? `(${s.code})` : ''}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Description & consignes pédagogiques
              </Label>
              <Textarea
                disabled={uploading}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Décrivez le contenu du document, les chapitres couverts ou les consignes pour les élèves..."
                className="rounded-xl resize-none"
              />
            </div>
          </div>

          {/* Large File Drag-and-Drop Zone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Fichier à téléverser <span className="text-rose-500">*</span>
              </Label>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Jusqu’à 500 Mo • 100+ pages supportées
              </span>
            </div>

            {!file ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!uploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (uploading) return;
                  const dropped = e.dataTransfer.files?.[0] || null;
                  handleFileSelect(dropped);
                }}
                onClick={() => !uploading && fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/70'
                    : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50/80 dark:hover:bg-slate-900'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  Glissez-déposez votre document ici ou cliquez pour parcourir
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  PDF, Word (DOCX), PowerPoint (PPTX), Excel (XLSX), Images, Audio, Vidéo, ZIP
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  Transfert découpé automatiquement en petits segments pour résister aux connexions lentes ou instables.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_EXTENSIONS}
                  className="hidden"
                  onChange={(e) => {
                    handleFileSelect(e.target.files?.[0] || null);
                    e.target.value = '';
                  }}
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[10px] ${fileBadge.bg} ${fileBadge.text} ${fileBadge.border}`}
                    >
                      <FileText className="w-4 h-4 mb-0.5" />
                      {fileBadge.label}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate" title={file.name}>
                        {file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {formatFileSize(file.size)}
                        </span>
                        {detectingPages && (
                          <span className="inline-flex items-center gap-1 text-indigo-600">
                            <Loader2 className="w-3 h-3 animate-spin" /> Analyse des pages...
                          </span>
                        )}
                        {!detectingPages && pageCount && (
                          <Badge variant="outline" className="text-[10px] font-bold bg-white">
                            {pageCount} pages
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  {!uploading && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setFile(null);
                        setPageCount('');
                      }}
                      className="h-8 w-8 rounded-full text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                {/* Optional editable page count */}
                {!uploading && (
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-200/70">
                    <Label className="text-[11px] font-semibold text-slate-500 shrink-0">
                      Nombre de pages (facultatif) :
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={5000}
                      value={pageCount}
                      onChange={(e) => setPageCount(e.target.value)}
                      placeholder="Ex : 120"
                      className="h-8 w-28 text-xs rounded-lg bg-white"
                    />
                  </div>
                )}

                {/* Live Resilient Chunked Upload Progress Bar */}
                {uploading && progress && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                        {progress.phase === 'assembling' ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Assemblage et enregistrement final sur le serveur...
                          </>
                        ) : progress.phase === 'completed' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Transfert terminé !
                          </>
                        ) : (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Transfert sécurisé — Segment {progress.chunksCompleted}/{progress.totalChunks}
                          </>
                        )}
                      </span>
                      <span className="font-black text-slate-900">{progress.percent}%</span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-600 to-blue-500 transition-all duration-300 rounded-full"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                      <span>
                        {formatFileSize(progress.bytesUploaded)} / {formatFileSize(progress.totalBytes)}
                      </span>
                      {progress.phase === 'uploading' && progress.speedBytesPerSec > 0 && (
                        <span>
                          {formatFileSize(progress.speedBytesPerSec)}/s • Temps restant :{' '}
                          {formatDuration(progress.etaSeconds)}
                        </span>
                      )}
                    </div>

                    {progress.retryNotice && (
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{progress.retryNotice}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notify Recipients Option */}
          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              id="notify-recipients"
              disabled={uploading}
              checked={notifyRecipients}
              onCheckedChange={(checked) => setNotifyRecipients(Boolean(checked))}
            />
            <Label
              htmlFor="notify-recipients"
              className="text-xs font-medium text-slate-600 cursor-pointer"
            >
              {visibility === 'GENERAL'
                ? 'Envoyer une notification aux élèves et enseignants lors de la publication'
                : 'Notifier les élèves concernés dès la publication'}
            </Label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
          {uploading ? (
            <Button
              type="button"
              variant="destructive"
              onClick={handleCancelUpload}
              className="rounded-xl h-10 px-5 text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              Annuler le transfert
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl h-10 px-5 text-xs font-bold cursor-pointer"
              >
                Fermer
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={!file || !title.trim() || (visibility === 'CLASS_SPECIFIC' && selectedClassIds.length === 0)}
                className="rounded-xl h-10 px-6 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2 shadow-sm cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                Publier la ressource
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
