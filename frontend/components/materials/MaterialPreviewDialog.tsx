'use client';

import React, { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  User,
  Calendar,
  BookOpen,
  Layers,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import { toast } from 'sonner';
import type { LearningMaterial } from '@/types/school';
import {
  fetchMaterialPreviewUrl,
  formatFileSize,
  getCategoryLabelFr,
  getFileKind,
  getFileKindBadge,
  triggerMaterialDownload,
} from '@/lib/material-upload';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface MaterialPreviewDialogProps {
  material: LearningMaterial | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDownloadCountUpdate?: (id: number, count: number) => void;
}

export default function MaterialPreviewDialog({
  material,
  open,
  onOpenChange,
  onDownloadCountUpdate,
}: MaterialPreviewDialogProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open || !material) {
      setPreviewUrl('');
      return;
    }
    let cancelled = false;
    setLoadingUrl(true);
    fetchMaterialPreviewUrl(material)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .finally(() => {
        if (!cancelled) setLoadingUrl(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, material]);

  if (!material) return null;

  const kind = getFileKind(material.fileName || material.fileUrl, material.fileType);
  const badge = getFileKindBadge(kind);
  const isGeneral = material.visibility === 'GENERAL';
  const targetClasses = material.targetClasses || (material.classe ? [material.classe] : []);

  const handleDownload = async () => {
    setDownloading(true);
    const tid = toast.loading('Préparation du téléchargement...');
    try {
      const { downloadCount } = await triggerMaterialDownload(material);
      if (typeof downloadCount === 'number' && onDownloadCountUpdate) {
        onDownloadCountUpdate(material.id, downloadCount);
      }
      toast.success('Téléchargement lancé !', { id: tid });
    } catch {
      toast.error('Impossible de lancer le téléchargement.', { id: tid });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[94vh] flex flex-col p-0 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Top Metadata Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <DialogHeader className="text-left space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={`${badge.bg} ${badge.text} border ${badge.border} text-[10px] font-bold`}>
                {badge.label}
              </Badge>
              {isGeneral ? (
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold gap-1">
                  <Globe className="w-3 h-3" /> Général — Toute l’école
                </Badge>
              ) : (
                targetClasses.slice(0, 4).map((c) => (
                  <Badge key={c.id} className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                    {c.name}
                  </Badge>
                ))
              )}
              {targetClasses.length > 4 && (
                <Badge variant="outline" className="text-[10px] font-bold">
                  +{targetClasses.length - 4} classes
                </Badge>
              )}
              <Badge variant="outline" className="text-[10px] font-semibold">
                {getCategoryLabelFr(material.category)}
              </Badge>
            </div>
            <DialogTitle className="text-lg font-black text-slate-900 dark:text-white truncate">
              {material.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{material.fileName}</span>
              <span>•</span>
              <span className="font-semibold text-slate-700">{formatFileSize(material.fileSize)}</span>
              {material.pageCount ? (
                <>
                  <span>•</span>
                  <span>{material.pageCount} pages</span>
                </>
              ) : null}
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(material.createdAt).toLocaleDateString('fr-FR')}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 shrink-0 pr-6 sm:pr-8">
            {previewUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
                className="rounded-xl h-9 text-xs font-bold gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Nouvel onglet
              </Button>
            )}
            <Button
              size="sm"
              disabled={downloading}
              onClick={handleDownload}
              className="rounded-xl h-9 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Télécharger
            </Button>
          </div>
        </div>

        {/* Attribution / Info Strip */}
        <div className="px-6 py-2.5 bg-slate-50/90 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
          {material.teacher && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              Enseignant : {material.teacher.name}
            </span>
          )}
          {material.uploadedByAdminOnBehalf ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              <ShieldCheck className="w-3 h-3" />
              Publié par l’administration au nom de l’enseignant
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              Publié par : {material.uploadedBy?.name || 'Administration'}
            </span>
          )}
          {material.subject && (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-500" />
              Matière : {material.subject.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            {material.downloadCount || 0} téléchargement{(material.downloadCount || 0) > 1 ? 's' : ''}
          </span>
        </div>

        {material.description && (
          <div className="px-6 py-2.5 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-600 leading-relaxed">
            {material.description}
          </div>
        )}

        {/* Preview Canvas */}
        <div className="flex-1 min-h-[420px] bg-slate-100/80 dark:bg-slate-950 flex items-center justify-center overflow-auto">
          {loadingUrl ? (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="text-xs font-semibold">Chargement de l’aperçu...</p>
            </div>
          ) : !previewUrl ? (
            <div className="text-center p-8 text-slate-500">
              <FileText className="w-12 h-12 mx-auto opacity-30 mb-2" />
              <p className="text-sm font-bold">Fichier introuvable</p>
            </div>
          ) : kind === 'pdf' ? (
            <iframe
              src={previewUrl}
              title={material.title}
              className="w-full h-[65vh] border-0 bg-white"
            />
          ) : kind === 'image' ? (
            <div className="p-6 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={material.title}
                className="max-h-[62vh] max-w-full rounded-2xl shadow-md object-contain bg-white"
              />
            </div>
          ) : kind === 'video' ? (
            <div className="p-6 w-full max-w-3xl">
              <video
                src={previewUrl}
                controls
                className="w-full max-h-[60vh] rounded-2xl bg-black shadow-lg"
              />
            </div>
          ) : kind === 'audio' ? (
            <div className="p-10 w-full max-w-lg bg-white rounded-3xl shadow-sm border border-slate-200 text-center space-y-4">
              <p className="text-sm font-bold text-slate-900">{material.fileName}</p>
              <audio src={previewUrl} controls className="w-full" />
            </div>
          ) : (
            <div className="p-10 max-w-md text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 m-6">
              <div
                className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center font-black text-sm ${badge.bg} ${badge.text} ${badge.border}`}
              >
                {badge.label}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{material.fileName}</h4>
                <p className="text-xs text-slate-500 mt-1">
                  L’aperçu intégré n’est pas disponible pour ce format ({badge.label}). Téléchargez le document pour l’ouvrir sur votre appareil.
                </p>
              </div>
              <Button
                onClick={handleDownload}
                disabled={downloading}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Télécharger ({formatFileSize(material.fileSize)})
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
