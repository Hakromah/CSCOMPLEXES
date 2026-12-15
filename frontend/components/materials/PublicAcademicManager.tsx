/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  Globe,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import {
  ACCEPTED_FILE_EXTENSIONS,
  CHUNK_SIZE,
  MAX_MATERIAL_FILE_SIZE,
  UploadProgressState,
  detectPdfPageCount,
  formatDuration,
  formatFileSize,
  getFileKind,
  getFileKindBadge,
  resolveFileUrl,
} from '@/lib/material-upload';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const RESOURCE_CATEGORIES = [
  { value: 'TEXTBOOK', label: 'Manuels & Livres' },
  { value: 'SYLLABUS', label: 'Programmes & Syllabus' },
  { value: 'STUDY_GUIDE', label: 'Guides d’étude' },
  { value: 'ADMISSION', label: 'Admissions' },
  { value: 'REGULATION', label: 'Règlement intérieur' },
  { value: 'FORM', label: 'Formulaires' },
  { value: 'BROCHURE', label: 'Brochures & Prospectus' },
  { value: 'OTHER', label: 'Autres documents' },
];

const SCHOOL_LEVELS = [
  { value: 'ALL_LEVELS', label: 'Tous niveaux' },
  { value: 'PRESCHOOL', label: 'Maternelle' },
  { value: 'ELEMENTARY', label: 'Primaire' },
  { value: 'MIDDLE_SCHOOL', label: 'Collège' },
  { value: 'HIGH_SCHOOL', label: 'Lycée' },
];

export default function PublicAcademicManager() {
  const [resources, setResources] = useState<any[]>([]);
  const [calendars, setCalendars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [uploadKind, setUploadKind] = useState<'resource' | 'calendar' | null>(null);
  const [name, setName] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('TEXTBOOK');
  const [level, setLevel] = useState('ALL_LEVELS');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [pageCount, setPageCount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/public-academic');
      setResources(res.data?.resources || []);
      setCalendars(res.data?.calendars || []);
    } catch {
      toast.error('Impossible de charger les documents de la page académique publique.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (kind: 'resource' | 'calendar') => {
    setUploadKind(kind);
    setName('');
    setYear(String(new Date().getFullYear()));
    setDescription('');
    setCategory('TEXTBOOK');
    setLevel('ALL_LEVELS');
    setAcademicYear('2026-2027');
    setPageCount('');
    setFile(null);
    setProgress(null);
    setUploading(false);
  };

  const handleFilePick = async (picked: File | null) => {
    if (!picked) return;
    if (picked.size > MAX_MATERIAL_FILE_SIZE) {
      toast.error('Fichier trop volumineux (max 512 Mo).');
      return;
    }
    setFile(picked);
    if (!name.trim()) {
      setName(picked.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim());
    }
    if (picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf')) {
      const pages = await detectPdfPageCount(picked);
      setPageCount(pages ? String(pages) : '');
    } else {
      setPageCount('');
    }
  };

  const handleUpload = async () => {
    if (!file || !name.trim() || (uploadKind === 'calendar' && !year.trim())) {
      toast.error('Veuillez remplir tous les champs obligatoires et sélectionner un fichier.');
      return;
    }

    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const startedAt = Date.now();
    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    let uploadId: string | null = null;

    try {
      const initRes = await api.post(
        '/materials/upload/init',
        {
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || 'application/octet-stream',
          totalChunks,
          chunkSize: CHUNK_SIZE,
        },
        { signal: controller.signal }
      );
      uploadId = initRes.data.uploadId;

      const loaded = new Array<number>(totalChunks).fill(0);
      let completed = 0;
      let cursor = 0;
      let retryNotice: string | null = null;

      const emit = () => {
        const bytes = Math.min(file.size, loaded.reduce((a, b) => a + b, 0));
        const elapsed = Math.max((Date.now() - startedAt) / 1000, 0.25);
        const speed = bytes / elapsed;
        setProgress({
          phase: 'uploading',
          percent: Math.min(95, Math.round((bytes / Math.max(file.size, 1)) * 95)),
          bytesUploaded: bytes,
          totalBytes: file.size,
          chunksCompleted: completed,
          totalChunks,
          speedBytesPerSec: speed,
          etaSeconds: speed > 0 ? Math.max(0, file.size - bytes) / speed : 0,
          retryNotice,
        });
      };

      const sendChunk = async (idx: number) => {
        const blob = file.slice(idx * CHUNK_SIZE, Math.min((idx + 1) * CHUNK_SIZE, file.size));
        let attempt = 0;
        while (attempt <= 4) {
          if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
          try {
            const fd = new FormData();
            fd.append('uploadId', uploadId!);
            fd.append('chunkIndex', String(idx));
            fd.append('chunk', blob, `chunk_${idx}`);
            await api.post('/materials/upload/chunk', fd, {
              signal: controller.signal,
              timeout: 120000,
              headers: { 'Content-Type': 'multipart/form-data' },
              onUploadProgress: (e) => {
                loaded[idx] = e.loaded ? Math.min(e.loaded, blob.size) : 0;
                emit();
              },
            });
            loaded[idx] = blob.size;
            completed += 1;
            retryNotice = null;
            emit();
            return;
          } catch (err: any) {
            if (controller.signal.aborted || err?.code === 'ERR_CANCELED') throw err;
            attempt += 1;
            if (attempt > 4) throw err;
            retryNotice = `Nouvelle tentative segment ${idx + 1}/${totalChunks} (${attempt}/4)…`;
            emit();
            await new Promise((r) => setTimeout(r, Math.min(1000 * Math.pow(2, attempt - 1), 8000)));
          }
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(3, totalChunks) }, async () => {
          while (true) {
            if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
            const next = cursor;
            if (next >= totalChunks) break;
            cursor += 1;
            await sendChunk(next);
          }
        })
      );

      setProgress({
        phase: 'assembling',
        percent: 97,
        bytesUploaded: file.size,
        totalBytes: file.size,
        chunksCompleted: totalChunks,
        totalChunks,
        speedBytesPerSec: 0,
        etaSeconds: 0,
        retryNotice: null,
      });

      if (uploadKind === 'resource') {
        await api.post(
          '/admin/public-academic/complete-resource',
          {
            uploadId,
            name: name.trim(),
            description: description.trim(),
            category,
            level,
            academicYear: academicYear.trim(),
            pageCount: pageCount && Number(pageCount) > 0 ? Number(pageCount) : null,
          },
          { signal: controller.signal, timeout: 300000 }
        );
        toast.success('Ressource publiée sur la page publique /academic !');
      } else {
        await api.post(
          '/admin/public-academic/complete-calendar',
          {
            uploadId,
            year: year.trim(),
            label: name.trim(),
            level,
            description: description.trim(),
          },
          { signal: controller.signal, timeout: 300000 }
        );
        toast.success('Calendrier publié sur la page publique /academic !');
      }

      setUploadKind(null);
      await loadData();
    } catch (err: any) {
      if (uploadId) api.post('/materials/upload/abort', { uploadId }).catch(() => {});
      if (controller.signal.aborted || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        toast.info('Transfert annulé.');
      } else {
        toast.error(err?.response?.data?.error?.message || 'Échec de la publication.');
      }
    } finally {
      setUploading(false);
      abortRef.current = null;
    }
  };

  const handleDelete = async (kind: 'resource' | 'calendar', documentId: string) => {
    if (!confirm('Supprimer définitivement cet élément de la page publique /academic ?')) return;
    try {
      await api.delete(`/admin/public-academic/${kind}/${documentId}`);
      toast.success('Supprimé avec succès.');
      await loadData();
    } catch {
      toast.error('Impossible de supprimer cet élément.');
    }
  };

  const buildProxy = (url: string, fname: string, dl = false) => {
    const full = resolveFileUrl(url);
    if (full.includes('/uploads/')) {
      return `/api/public-file?path=${encodeURIComponent(full)}&name=${encodeURIComponent(fname || 'document.pdf')}${dl ? '&download=1' : ''}`;
    }
    return full;
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center bg-white rounded-3xl border border-slate-200">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Globe className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs text-indigo-950">
            <p className="font-bold text-sm">Gestion directe de la page publique « /academic » (synchronisée avec Strapi Content Manager)</p>
            <p className="text-indigo-800/80 mt-0.5">
              Publiez ici vos manuels volumineux (jusqu’à 500 Mo / 100+ pages) et calendriers scolaires organisés par catégorie et niveau — sans limite de taille.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={() => openModal('calendar')} className="rounded-xl bg-white text-xs font-bold gap-1.5 cursor-pointer">
            <Calendar className="w-3.5 h-3.5" /> + Calendrier scolaire
          </Button>
          <Button size="sm" onClick={() => openModal('resource')} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> + Ressource académique
          </Button>
        </div>
      </div>

      {/* Calendars */}
      <div className="space-y-3">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-indigo-600" /> Calendriers Scolaires ({calendars.length})
        </h3>
        {calendars.length === 0 ? (
          <p className="text-xs text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200 p-6 text-center">
            Aucun calendrier publié.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {calendars.map((cal) => (
              <Card key={cal.documentId || cal.id} className="rounded-2xl border border-slate-200 bg-white">
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 font-black text-sm shrink-0">
                      {cal.year}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{cal.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {SCHOOL_LEVELS.find((l) => l.value === cal.level)?.label || 'Tous niveaux'} • {formatFileSize(cal.fileSize)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {cal.fileUrl && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => window.open(buildProxy(cal.fileUrl, cal.fileName), '_blank')} className="h-8 w-8 rounded-lg cursor-pointer">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <a href={buildProxy(cal.fileUrl, cal.fileName, true)} download={cal.fileName}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg cursor-pointer">
                            <Download className="w-4 h-4" />
                          </Button>
                        </a>
                      </>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleDelete('calendar', cal.documentId)} className="h-8 w-8 rounded-lg text-rose-500 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Academic Resources */}
      <div className="space-y-3">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" /> Ressources Académiques Publiques ({resources.length})
        </h3>
        {resources.length === 0 ? (
          <p className="text-xs text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200 p-6 text-center">
            Aucune ressource publique publiée.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {resources.map((r) => {
              const badge = getFileKindBadge(getFileKind(r.fileName || r.fileUrl, r.fileMime));
              return (
                <Card key={r.documentId || r.id} className="rounded-2xl border border-slate-200 bg-white">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge className={`${badge.bg} ${badge.text} border ${badge.border} text-[10px] font-bold`}>
                          {badge.label}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-semibold">
                          {RESOURCE_CATEGORIES.find((c) => c.value === r.category)?.label || 'Document'}
                        </Badge>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete('resource', r.documentId)} className="h-7 w-7 rounded-lg text-rose-500 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-900 line-clamp-1">{r.name}</p>
                      {r.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.description}</p>}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                      <span>{SCHOOL_LEVELS.find((l) => l.value === r.level)?.label || 'Tous niveaux'}</span>
                      <span className="font-semibold text-slate-700">
                        {formatFileSize(r.fileSize)}{r.pageCount ? ` • ${r.pageCount} p.` : ''}
                      </span>
                    </div>
                    {r.fileUrl && (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => window.open(buildProxy(r.fileUrl, r.fileName), '_blank')} className="flex-1 h-8 rounded-lg text-xs font-bold gap-1 cursor-pointer">
                          <Eye className="w-3.5 h-3.5" /> Aperçu
                        </Button>
                        <a href={buildProxy(r.fileUrl, r.fileName, true)} download={r.fileName} className="flex-1">
                          <Button size="sm" className="w-full h-8 rounded-lg bg-indigo-600 text-white text-xs font-bold gap-1 cursor-pointer">
                            <Download className="w-3.5 h-3.5" /> Télécharger
                          </Button>
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Chunked Upload Modal */}
      <Dialog open={Boolean(uploadKind)} onOpenChange={(open) => { if (uploading && !open) return; if (!open) setUploadKind(null); }}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-black text-lg">
              {uploadKind === 'calendar' ? 'Publier un calendrier scolaire (/academic)' : 'Publier une ressource académique publique (/academic)'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Transfert haute capacité jusqu’à 500 Mo par segments — publié instantanément sur la page publique et visible dans Strapi Content Manager.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 mt-2">
            {uploadKind === 'calendar' && (
              <div className="space-y-1">
                <Label className="text-xs font-bold">Année *</Label>
                <Input disabled={uploading} value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026-2027" className="h-10 rounded-xl" />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs font-bold">{uploadKind === 'calendar' ? 'Libellé du calendrier *' : 'Nom du document *'}</Label>
              <Input disabled={uploading} value={name} onChange={(e) => setName(e.target.value)} placeholder={uploadKind === 'calendar' ? 'Ex : Calendrier Scolaire 2026-2027' : 'Ex : Programme Officiel Lycée 2026'} className="h-10 rounded-xl" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {uploadKind === 'resource' && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Catégorie</Label>
                  <Select disabled={uploading} value={category} onValueChange={setCategory}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {RESOURCE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-bold">Niveau scolaire</Label>
                <Select disabled={uploading} value={level} onValueChange={setLevel}>
                  <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SCHOOL_LEVELS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {uploadKind === 'resource' && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Année académique</Label>
                  <Input disabled={uploading} value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="2026-2027" className="h-10 rounded-xl" />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Description (facultatif)</Label>
              <Textarea disabled={uploading} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl resize-none" />
            </div>

            {!file ? (
              <div
                onClick={() => !uploading && inputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 p-6 text-center cursor-pointer"
              >
                <UploadCloud className="w-8 h-8 text-indigo-600 mb-2" />
                <p className="text-xs font-bold text-slate-800">Cliquez pour sélectionner un document (jusqu’à 500 Mo)</p>
                <input ref={inputRef} type="file" accept={ACCEPTED_FILE_EXTENSIONS} className="hidden" onChange={(e) => { handleFilePick(e.target.files?.[0] || null); e.target.value = ''; }} />
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{file.name}</p>
                      <p className="text-[11px] text-slate-500">{formatFileSize(file.size)}{pageCount ? ` • ${pageCount} pages` : ''}</p>
                    </div>
                  </div>
                  {!uploading && (
                    <Button variant="ghost" size="icon" onClick={() => setFile(null)} className="h-7 w-7 rounded-full"><X className="w-3.5 h-3.5" /></Button>
                  )}
                </div>

                {uploading && progress && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>{progress.phase === 'assembling' ? 'Finalisation...' : `Segment ${progress.chunksCompleted}/${progress.totalChunks}`}</span>
                      <span>{progress.percent}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress.percent}%` }} />
                    </div>
                    {progress.speedBytesPerSec > 0 && (
                      <p className="text-[10px] text-slate-500">
                        {formatFileSize(progress.bytesUploaded)} / {formatFileSize(progress.totalBytes)} • {formatDuration(progress.etaSeconds)}
                      </p>
                    )}
                    {progress.retryNotice && (
                      <p className="text-[10px] text-amber-700 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> {progress.retryNotice}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t">
              {uploading ? (
                <Button variant="destructive" onClick={() => abortRef.current?.abort()} className="rounded-xl text-xs font-bold gap-1.5">
                  <Ban className="w-3.5 h-3.5" /> Annuler
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => setUploadKind(null)} className="rounded-xl text-xs font-bold">Fermer</Button>
                  <Button onClick={handleUpload} disabled={!file || !name.trim()} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                    Publier sur /academic
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
