/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Loader2,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import type { LearningMaterial } from '@/types/school';
import {
  formatFileSize,
  getCategoryLabelFr,
  getFileKind,
  getFileKindBadge,
  triggerMaterialDownload,
} from '@/lib/material-upload';
import MaterialPreviewDialog from '@/components/materials/MaterialPreviewDialog';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function ChildMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [scopeTab, setScopeTab] = useState<'all' | 'class' | 'general'>('all');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewMaterial, setPreviewMaterial] = useState<LearningMaterial | null>(null);

  useEffect(() => {
    api
      .get(`/parent/children/${id}/materials`)
      .then((r) => setMaterials(Array.isArray(r.data) ? r.data : []))
      .catch(() => setMaterials([]))
      .finally(() => setLoading(false));
  }, [id]);

  const subjects = useMemo(() => {
    return ['ALL', ...Array.from(new Set(materials.map((m) => m.subject?.name).filter(Boolean) as string[]))];
  }, [materials]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (scopeTab === 'general' && m.visibility !== 'GENERAL') return false;
      if (scopeTab === 'class' && m.visibility === 'GENERAL') return false;
      if (subjectFilter !== 'ALL' && m.subject?.name !== subjectFilter) return false;
      if (q) {
        const hay = [m.title, m.description, m.fileName, m.teacher?.name, m.subject?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, scopeTab, subjectFilter, searchQuery]);

  const handleDownload = async (mat: LearningMaterial) => {
    const tid = toast.loading('Préparation du téléchargement...');
    try {
      await triggerMaterialDownload(mat);
      toast.success('Téléchargement lancé !', { id: tid });
    } catch {
      toast.error('Impossible de télécharger ce document.', { id: tid });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium mb-1.5">
              <Link href="/parent/children" className="hover:text-indigo-600">Mes Enfants</Link>
              <span>/</span>
              <Link href={`/parent/children/${id}`} className="hover:text-indigo-600">Profil</Link>
              <span>/</span>
              <span className="text-slate-700 font-semibold">Matériel pédagogique</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900">Ressources Pédagogiques</h1>
            <p className="text-xs text-slate-500 mt-1">
              {filtered.length} document{filtered.length > 1 ? 's' : ''} disponible{filtered.length > 1 ? 's' : ''} pour l’élève (supports de classe et bibliothèque générale).
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-3 border-t border-slate-100">
          <Tabs value={scopeTab} onValueChange={(v) => setScopeTab(v as any)}>
            <TabsList className="bg-slate-100 p-1 rounded-xl">
              <TabsTrigger value="all" className="text-xs font-bold rounded-lg cursor-pointer">
                Tout ({materials.length})
              </TabsTrigger>
              <TabsTrigger value="class" className="text-xs font-bold rounded-lg cursor-pointer">
                Classe ({materials.filter((m) => m.visibility !== 'GENERAL').length})
              </TabsTrigger>
              <TabsTrigger value="general" className="text-xs font-bold rounded-lg cursor-pointer">
                Général ({materials.filter((m) => m.visibility === 'GENERAL').length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher..."
                className="pl-8 h-9 rounded-xl text-xs"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-200 rounded-xl px-3 h-9 bg-white focus:outline-none focus:border-indigo-500"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'Toutes matières' : s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center py-16 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400 gap-2">
          <BookOpen className="w-12 h-12 opacity-30" />
          <p className="font-bold text-slate-700 text-sm">Aucune ressource disponible</p>
          <p className="text-xs">Les documents publiés par les enseignants et l’administration apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((mat) => {
            const kind = getFileKind(mat.fileName || mat.fileUrl, mat.fileType);
            const badge = getFileKindBadge(kind);
            const isGeneral = mat.visibility === 'GENERAL';

            return (
              <div
                key={mat.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-indigo-300 transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[10px] ${badge.bg} ${badge.text} ${badge.border}`}
                >
                  <FileText className="w-4 h-4 mb-0.5" />
                  {badge.label}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3
                      onClick={() => setPreviewMaterial(mat)}
                      className="font-bold text-sm text-slate-900 hover:text-indigo-600 cursor-pointer truncate"
                    >
                      {mat.title}
                    </h3>
                    {isGeneral ? (
                      <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold gap-1">
                        <Globe className="w-2.5 h-2.5" /> Général
                      </Badge>
                    ) : (
                      (mat.targetClasses || (mat.classe ? [mat.classe] : [])).slice(0, 2).map((c) => (
                        <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border-none text-[10px] font-bold">
                          {c.name}
                        </Badge>
                      ))
                    )}
                    {mat.subject && (
                      <Badge className="bg-blue-50 text-blue-700 border-none text-[10px] font-semibold">
                        {mat.subject.name}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] font-semibold">
                      {getCategoryLabelFr(mat.category)}
                    </Badge>
                  </div>

                  {mat.description && (
                    <p className="text-xs text-slate-500 line-clamp-1">{mat.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-600">{formatFileSize(mat.fileSize)}</span>
                    {mat.pageCount ? <span>• {mat.pageCount} pages</span> : null}
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3 h-3" />
                      {mat.teacher?.name || mat.uploadedBy?.name || 'Administration'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(mat.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewMaterial(mat)}
                    className="h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Aperçu
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDownload(mat)}
                    className="h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Télécharger
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MaterialPreviewDialog
        material={previewMaterial}
        open={Boolean(previewMaterial)}
        onOpenChange={(open) => !open && setPreviewMaterial(null)}
      />
    </div>
  );
}
