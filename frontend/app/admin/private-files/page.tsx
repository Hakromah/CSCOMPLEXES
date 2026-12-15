/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderLock,
  HardDrive,
  LayoutGrid,
  LayoutList,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Tag,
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

type VaultFolder =
  | 'ADMINISTRATIVE'
  | 'LEGAL_MINISTRY'
  | 'FINANCE_BUDGET'
  | 'HR_STAFF'
  | 'CONFIDENTIAL_EXAMS'
  | 'STUDENT_RECORDS'
  | 'MEETINGS_REPORTS'
  | 'CONTRACTS'
  | 'OTHER';

type ConfidentialityLevel = 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';

interface VaultDocument {
  id: number;
  title: string;
  description?: string;
  folder: VaultFolder;
  confidentiality: ConfidentialityLevel;
  referenceCode?: string;
  tags?: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  pageCount?: number | null;
  downloadCount: number;
  uploadedBy?: { id: number; name: string } | null;
  createdAt: string;
}

const VAULT_FOLDERS_FR: Array<{ value: VaultFolder; label: string }> = [
  { value: 'ADMINISTRATIVE', label: 'Administration générale' },
  { value: 'LEGAL_MINISTRY', label: 'Ministère & Juridique' },
  { value: 'FINANCE_BUDGET', label: 'Finances & Budgets' },
  { value: 'HR_STAFF', label: 'RH & Personnel' },
  { value: 'CONFIDENTIAL_EXAMS', label: 'Sujets d’examens confidentiels' },
  { value: 'STUDENT_RECORDS', label: 'Dossiers élèves & discipline' },
  { value: 'MEETINGS_REPORTS', label: 'PV & Rapports de direction' },
  { value: 'CONTRACTS', label: 'Contrats & Partenariats' },
  { value: 'OTHER', label: 'Autres archives' },
];

const CONFIDENTIALITY_FR: Record<
  ConfidentialityLevel,
  { label: string; bg: string; text: string; border: string }
> = {
  INTERNAL: {
    label: 'Interne Admin',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
  },
  CONFIDENTIAL: {
    label: 'Confidentiel',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  RESTRICTED: {
    label: 'Strictement réservé',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
  },
};

function getFolderLabel(folder: string): string {
  return VAULT_FOLDERS_FR.find((f) => f.value === folder)?.label || 'Administration';
}

export default function AdminPrivateFilesPage() {
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Upload Dialog State
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [folder, setFolder] = useState<VaultFolder>('ADMINISTRATIVE');
  const [confidentiality, setConfidentiality] = useState<ConfidentialityLevel>('CONFIDENTIAL');
  const [referenceCode, setReferenceCode] = useState('');
  const [tags, setTags] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [detectingPages, setDetectingPages] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview, Edit, Delete State
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [editDoc, setEditDoc] = useState<VaultDocument | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadVault = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/private-files');
      setDocs(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        toast.error('Accès refusé : cet espace est strictement réservé aux administrateurs.');
      } else {
        toast.error('Impossible de charger les archives privées.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  // Fetch same-origin preview URL when opening preview modal
  useEffect(() => {
    if (!previewDoc) {
      setPreviewUrl('');
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    api
      .post(`/admin/private-files/${previewDoc.id}/ticket`, { inline: true })
      .then((res) => {
        if (!cancelled && res.data?.ticket) {
          setPreviewUrl(`/api/admin-vault/${previewDoc.id}/stream?ticket=${encodeURIComponent(res.data.ticket)}`);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error('Impossible de charger l’aperçu du fichier privé.');
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [previewDoc]);

  const stats = useMemo(() => {
    const totalStorage = docs.reduce((s, d) => s + Number(d.fileSize || 0), 0);
    const totalDownloads = docs.reduce((s, d) => s + Number(d.downloadCount || 0), 0);
    const restricted = docs.filter((d) => d.confidentiality === 'RESTRICTED').length;
    const foldersUsed = new Set(docs.map((d) => d.folder)).size;
    return { total: docs.length, totalStorage, totalDownloads, restricted, foldersUsed };
  }, [docs]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((d) => {
      if (folderFilter !== 'ALL' && d.folder !== folderFilter) return false;
      if (levelFilter !== 'ALL' && d.confidentiality !== levelFilter) return false;
      if (q) {
        const hay = [d.title, d.description, d.fileName, d.referenceCode, d.tags, d.uploadedBy?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [docs, folderFilter, levelFilter, searchQuery]);

  const openUpload = () => {
    setTitle('');
    setDescription('');
    setFolder(folderFilter !== 'ALL' ? (folderFilter as VaultFolder) : 'ADMINISTRATIVE');
    setConfidentiality('CONFIDENTIAL');
    setReferenceCode('');
    setTags('');
    setPageCount('');
    setFile(null);
    setProgress(null);
    setUploading(false);
    setUploadOpen(true);
  };

  const handleFilePick = async (picked: File | null) => {
    if (!picked) return;
    if (picked.size > MAX_MATERIAL_FILE_SIZE) {
      toast.error(`Fichier trop volumineux (${formatFileSize(picked.size)}). Limite : 512 Mo.`);
      return;
    }
    setFile(picked);
    if (!title.trim()) {
      setTitle(picked.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim());
    }
    if (picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf')) {
      setDetectingPages(true);
      const p = await detectPdfPageCount(picked);
      setDetectingPages(false);
      setPageCount(p ? String(p) : '');
    } else {
      setPageCount('');
    }
  };

  const handleUploadSubmit = async () => {
    if (!file || !title.trim()) {
      toast.error('Veuillez fournir un titre et sélectionner un fichier.');
      return;
    }

    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const startedAt = Date.now();
    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    let uploadId: string | null = null;

    setProgress({
      phase: 'initializing',
      percent: 0,
      bytesUploaded: 0,
      totalBytes: file.size,
      chunksCompleted: 0,
      totalChunks,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      retryNotice: null,
    });

    try {
      const initRes = await api.post(
        '/admin/private-files/upload/init',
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

      const chunkLoaded = new Array<number>(totalChunks).fill(0);
      let completed = 0;
      let cursor = 0;
      let retryNotice: string | null = null;

      const emit = () => {
        const bytes = Math.min(file.size, chunkLoaded.reduce((a, b) => a + b, 0));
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
            await api.post('/admin/private-files/upload/chunk', fd, {
              signal: controller.signal,
              timeout: 120000,
              headers: { 'Content-Type': 'multipart/form-data' },
              onUploadProgress: (e) => {
                chunkLoaded[idx] = e.loaded ? Math.min(e.loaded, blob.size) : 0;
                emit();
              },
            });
            chunkLoaded[idx] = blob.size;
            completed += 1;
            retryNotice = null;
            emit();
            return;
          } catch (err: any) {
            if (controller.signal.aborted || err?.code === 'ERR_CANCELED') throw err;
            attempt += 1;
            if (attempt > 4) throw err;
            retryNotice = `Connexion instable — nouvelle tentative segment ${idx + 1}/${totalChunks} (${attempt}/4)…`;
            emit();
            await new Promise((r) => setTimeout(r, Math.min(1000 * Math.pow(2, attempt - 1), 8000)));
          }
        }
      };

      const workers = Array.from({ length: Math.min(3, totalChunks) }, async () => {
        while (true) {
          if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
          const next = cursor;
          if (next >= totalChunks) break;
          cursor += 1;
          await sendChunk(next);
        }
      });
      await Promise.all(workers);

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

      await api.post(
        '/admin/private-files/upload/complete',
        {
          uploadId,
          title: title.trim(),
          description: description.trim(),
          folder,
          confidentiality,
          referenceCode: referenceCode.trim(),
          tags: tags.trim(),
          pageCount: pageCount && Number(pageCount) > 0 ? Number(pageCount) : null,
        },
        { signal: controller.signal, timeout: 300000 }
      );

      toast.success('Fichier enregistré dans le coffre privé de l’administration !');
      setUploadOpen(false);
      await loadVault();
    } catch (err: any) {
      if (uploadId) api.post('/admin/private-files/upload/abort', { uploadId }).catch(() => {});
      if (controller.signal.aborted || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        toast.info('Transfert annulé.');
      } else {
        toast.error(err?.response?.data?.error?.message || 'Échec du téléversement.');
      }
    } finally {
      setUploading(false);
      abortRef.current = null;
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    const tid = toast.loading('Préparation du téléchargement sécurisé...');
    try {
      const res = await api.post(`/admin/private-files/${doc.id}/ticket`, { inline: false });
      const { ticket, downloadCount } = res.data || {};
      if (!ticket) throw new Error('No ticket');
      const url = `/api/admin-vault/${doc.id}/stream?ticket=${encodeURIComponent(ticket)}`;
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', doc.fileName || `${doc.title}.pdf`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (typeof downloadCount === 'number') {
        setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, downloadCount } : d)));
      }
      toast.success('Téléchargement lancé !', { id: tid });
    } catch {
      toast.error('Impossible de télécharger ce fichier privé.', { id: tid });
    }
  };

  const handleSaveEdit = async () => {
    if (!editDoc || !editDoc.title.trim()) {
      toast.error('Le titre est obligatoire.');
      return;
    }
    setSavingEdit(true);
    try {
      await api.put(`/admin/private-files/${editDoc.id}`, {
        title: editDoc.title.trim(),
        description: editDoc.description || '',
        folder: editDoc.folder,
        confidentiality: editDoc.confidentiality,
        referenceCode: editDoc.referenceCode || '',
        tags: editDoc.tags || '',
        pageCount: editDoc.pageCount || null,
      });
      toast.success('Archive mise à jour.');
      setEditDoc(null);
      await loadVault();
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const tid = toast.loading('Suppression définitive...');
    try {
      await api.delete(`/admin/private-files/${deleteTarget.id}`);
      toast.success('Fichier supprimé du coffre privé.', { id: tid });
      setDeleteTarget(null);
      await loadVault();
    } catch {
      toast.error('Impossible de supprimer ce fichier.', { id: tid });
    } finally {
      setDeleting(false);
    }
  };

  const previewKind = previewDoc ? getFileKind(previewDoc.fileName, previewDoc.fileType) : 'other';
  const previewBadge = getFileKindBadge(previewKind);

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-slate-900 via-indigo-900 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-slate-900/20 p-3 shrink-0">
              <FolderLock className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Archives Privées Administration
                </h1>
                <Badge className="bg-rose-50 text-rose-700 border border-rose-200 font-bold gap-1">
                  <Lock className="w-3 h-3" /> Accès Admin Uniquement
                </Badge>
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  Stockage Privé Isolé • 500 Mo
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Coffre sécurisé réservé exclusivement à la direction et à l’administration (contrats, finances, dossiers RH, examens confidentiels, actes ministériels). Aucun enseignant, élève ou parent ne peut y accéder.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadVault}
              disabled={loading}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            <Button
              size="sm"
              onClick={openUpload}
              className="h-10 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 px-4 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter un fichier privé
            </Button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Total Fichiers Privés</span>
              <HardDrive className="w-4 h-4 text-slate-700" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.total}</div>
            <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
              Volume : {formatFileSize(stats.totalStorage)}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Strictement Réservés</span>
              <ShieldAlert className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.restricted}</div>
            <div className="text-[11px] text-rose-600 font-bold mt-0.5">
              Haute confidentialité
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Dossiers Actifs</span>
              <Folder className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.foldersUsed}</div>
            <div className="text-[11px] text-amber-600 font-bold mt-0.5">
              Sur {VAULT_FOLDERS_FR.length} catégories
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold">Sécurité Stockage</span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-sm font-black text-emerald-700 mt-2">Hors accès public</div>
            <div className="text-[11px] text-slate-500 font-medium mt-0.5">
              {stats.totalDownloads} téléchargement{stats.totalDownloads > 1 ? 's' : ''} admin
            </div>
          </div>
        </div>
      </div>

      {/* Folder Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFolderFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            folderFilter === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
          }`}
        >
          Tous les dossiers ({docs.length})
        </button>
        {VAULT_FOLDERS_FR.map((f) => {
          const count = docs.filter((d) => d.folder === f.value).length;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setFolderFilter(f.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                folderFilter === f.value
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              {f.label} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <Card className="rounded-2xl border border-slate-200 shadow-xs">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par titre, référence (ARC-...), tags ou nom de fichier..."
              className="pl-10 h-10 rounded-xl bg-slate-50/70 text-xs"
            />
          </div>

          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger className="h-10 rounded-xl text-xs font-semibold md:w-52">
              <SelectValue placeholder="Confidentialité" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tous niveaux</SelectItem>
              <SelectItem value="INTERNAL">Interne Admin</SelectItem>
              <SelectItem value="CONFIDENTIAL">Confidentiel</SelectItem>
              <SelectItem value="RESTRICTED">Strictement réservé</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <Button
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
              className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer ${viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
            >
              <LayoutList className="w-3.5 h-3.5 mr-1" /> Liste
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5 mr-1" /> Cartes
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Documents List */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-9 h-9 animate-spin text-indigo-600" />
          <p className="text-xs font-semibold text-slate-500">Ouverture du coffre privé...</p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <FolderLock className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Aucun document privé</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              Stockez ici les documents confidentiels de la direction (jusqu’à 500 Mo par fichier). Ils sont stockés dans un répertoire isolé, inaccessible au public.
            </p>
          </div>
          <Button
            size="sm"
            onClick={openUpload}
            className="rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 mt-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Ajouter un premier document privé
          </Button>
        </div>
      ) : viewMode === 'table' ? (
        <Card className="rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="text-[11px] font-bold uppercase text-slate-500">Document</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase text-slate-500">Dossier</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase text-slate-500">Confidentialité</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase text-slate-500">Taille & Date</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase text-slate-500 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocs.map((doc) => {
                  const badge = getFileKindBadge(getFileKind(doc.fileName, doc.fileType));
                  const conf = CONFIDENTIALITY_FR[doc.confidentiality] || CONFIDENTIALITY_FR.CONFIDENTIAL;
                  return (
                    <TableRow key={doc.id} className="hover:bg-slate-50/70">
                      <TableCell className="py-3.5">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-[9px] ${badge.bg} ${badge.text} ${badge.border}`}>
                            <FileText className="w-3.5 h-3.5 mb-0.5" />
                            {badge.label}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="text-sm font-bold text-slate-900 hover:text-indigo-600 text-left line-clamp-1 cursor-pointer"
                            >
                              {doc.title}
                            </button>
                            <p className="text-[11px] text-slate-500 truncate max-w-xs">{doc.fileName}</p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {doc.referenceCode && (
                                <Badge variant="outline" className="text-[10px] font-mono font-bold py-0">
                                  {doc.referenceCode}
                                </Badge>
                              )}
                              {doc.pageCount ? (
                                <span className="text-[10px] text-slate-400 font-semibold">{doc.pageCount} pages</span>
                              ) : null}
                              {doc.tags && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                                  <Tag className="w-2.5 h-2.5" /> {doc.tags}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px] font-bold">
                          {getFolderLabel(doc.folder)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${conf.bg} ${conf.text} border ${conf.border} text-[10px] font-bold gap-1`}>
                          <Lock className="w-2.5 h-2.5" /> {conf.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-bold text-slate-800">{formatFileSize(doc.fileSize)}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(doc.createdAt).toLocaleDateString('fr-FR')} • {doc.uploadedBy?.name || 'Admin'}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setPreviewDoc(doc)} className="h-8 w-8 rounded-lg hover:text-indigo-600 cursor-pointer">
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDownload(doc)} className="h-8 w-8 rounded-lg hover:text-emerald-600 cursor-pointer">
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setEditDoc({ ...doc })} className="h-8 w-8 rounded-lg hover:text-blue-600 cursor-pointer">
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(doc)} className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer">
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const badge = getFileKindBadge(getFileKind(doc.fileName, doc.fileType));
            const conf = CONFIDENTIALITY_FR[doc.confidentiality] || CONFIDENTIALITY_FR.CONFIDENTIAL;
            return (
              <Card key={doc.id} className="rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-xs bg-white">
                <CardContent className="p-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge className={`${badge.bg} ${badge.text} border ${badge.border} text-[10px] font-bold`}>
                        {badge.label}
                      </Badge>
                      <Badge className={`${conf.bg} ${conf.text} border ${conf.border} text-[10px] font-bold gap-1`}>
                        <Lock className="w-2.5 h-2.5" /> {conf.label}
                      </Badge>
                    </div>
                    <div className="flex gap-0.5">
                      <Button variant="ghost" size="icon" onClick={() => setEditDoc({ ...doc })} className="h-7 w-7 rounded-lg cursor-pointer">
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(doc)} className="h-7 w-7 rounded-lg text-rose-500 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <h3 onClick={() => setPreviewDoc(doc)} className="font-bold text-sm text-slate-900 hover:text-indigo-600 cursor-pointer line-clamp-2">
                      {doc.title}
                    </h3>
                    {doc.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{doc.description}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[10px] font-bold">{getFolderLabel(doc.folder)}</Badge>
                    {doc.referenceCode && <Badge variant="outline" className="text-[10px] font-mono">{doc.referenceCode}</Badge>}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="font-semibold text-slate-700">{formatFileSize(doc.fileSize)}</span>
                    <span>{new Date(doc.createdAt).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPreviewDoc(doc)} className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer">
                      <Eye className="w-3.5 h-3.5" /> Aperçu
                    </Button>
                    <Button size="sm" onClick={() => handleDownload(doc)} className="flex-1 h-9 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer">
                      <Download className="w-3.5 h-3.5" /> Télécharger
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={(next) => { if (uploading && !next) return; setUploadOpen(next); }}>
        <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl p-0 border border-slate-200 shadow-2xl">
          <div className="px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-indigo-900 text-white">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black text-white">
                    Déposer un document privé (Admin)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-300 mt-0.5">
                    Stocké dans un espace privé non public (jusqu’à 500 Mo). Visible uniquement par l’administration.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold">Titre du document *</Label>
                <Input disabled={uploading} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex : Budget Prévisionnel 2026-2027" className="h-10 rounded-xl" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Dossier d’archivage</Label>
                <Select disabled={uploading} value={folder} onValueChange={(v) => setFolder(v as VaultFolder)}>
                  <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VAULT_FOLDERS_FR.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Niveau de confidentialité</Label>
                <Select disabled={uploading} value={confidentiality} onValueChange={(v) => setConfidentiality(v as ConfidentialityLevel)}>
                  <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INTERNAL">Interne Admin</SelectItem>
                    <SelectItem value="CONFIDENTIAL">Confidentiel</SelectItem>
                    <SelectItem value="RESTRICTED">Strictement réservé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Code référence (facultatif)</Label>
                <Input disabled={uploading} value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="Ex : ARC-2026-014" className="h-10 rounded-xl" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Mots-clés / Tags (facultatif)</Label>
                <Input disabled={uploading} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Ex : ministère, audit, 2026" className="h-10 rounded-xl" />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold">Notes internes</Label>
                <Textarea disabled={uploading} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Informations ou contexte administratif..." className="rounded-xl resize-none" />
              </div>
            </div>

            {/* File Dropzone */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold">Fichier confidentiel *</Label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Jusqu’à 500 Mo • Transfert par segments
                </span>
              </div>

              {!file ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); if (!uploading) setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (!uploading) handleFilePick(e.dataTransfer.files?.[0] || null); }}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                    isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
                  }`}
                >
                  <UploadCloud className="w-9 h-9 text-indigo-600 mb-2" />
                  <p className="text-sm font-bold text-slate-800">Glissez-déposez un fichier ou cliquez pour sélectionner</p>
                  <p className="text-xs text-slate-500 mt-1">PDF, Word, Excel, PowerPoint, Images, Archives ZIP</p>
                  <input ref={fileInputRef} type="file" accept={ACCEPTED_FILE_EXTENSIONS} className="hidden" onChange={(e) => { handleFilePick(e.target.files?.[0] || null); e.target.value = ''; }} />
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{file.name}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span className="font-semibold text-slate-700">{formatFileSize(file.size)}</span>
                        {detectingPages && <Loader2 className="w-3 h-3 animate-spin" />}
                        {!detectingPages && pageCount && <Badge variant="outline" className="text-[10px]">{pageCount} pages</Badge>}
                      </div>
                    </div>
                    {!uploading && (
                      <Button variant="ghost" size="icon" onClick={() => setFile(null)} className="h-8 w-8 rounded-full">
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  {uploading && progress && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-indigo-700 flex items-center gap-1.5">
                          {progress.phase === 'assembling' ? (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Enregistrement sécurisé...</>
                          ) : progress.phase === 'completed' ? (
                            <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Terminé !</>
                          ) : (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Segment {progress.chunksCompleted}/{progress.totalChunks}</>
                          )}
                        </span>
                        <span>{progress.percent}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress.percent}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{formatFileSize(progress.bytesUploaded)} / {formatFileSize(progress.totalBytes)}</span>
                        {progress.speedBytesPerSec > 0 && <span>{formatFileSize(progress.speedBytesPerSec)}/s • {formatDuration(progress.etaSeconds)}</span>}
                      </div>
                      {progress.retryNotice && (
                        <div className="flex items-center gap-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {progress.retryNotice}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
            {uploading ? (
              <Button variant="destructive" onClick={() => abortRef.current?.abort()} className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer">
                <Ban className="w-4 h-4" /> Annuler
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setUploadOpen(false)} className="rounded-xl text-xs font-bold cursor-pointer">Fermer</Button>
                <Button onClick={handleUploadSubmit} disabled={!file || !title.trim()} className="rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer">
                  <Lock className="w-3.5 h-3.5" /> Archiver en privé
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog (Same-Origin Streaming Proxy -> Zero iframe block!) */}
      <Dialog open={Boolean(previewDoc)} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-5xl max-h-[94vh] flex flex-col p-0 rounded-3xl overflow-hidden shadow-2xl">
          {previewDoc && (
            <>
              <div className="px-6 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <DialogHeader className="text-left space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge className={`${previewBadge.bg} ${previewBadge.text} border ${previewBadge.border} text-[10px] font-bold`}>
                      {previewBadge.label}
                    </Badge>
                    <Badge className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold gap-1">
                      <Lock className="w-2.5 h-2.5" /> Archive Privée Admin
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {getFolderLabel(previewDoc.folder)}
                    </Badge>
                  </div>
                  <DialogTitle className="text-lg font-black truncate">{previewDoc.title}</DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    {previewDoc.fileName} • {formatFileSize(previewDoc.fileSize)}
                    {previewDoc.pageCount ? ` • ${previewDoc.pageCount} pages` : ''}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-center gap-2 pr-6">
                  {previewUrl && (
                    <Button variant="outline" size="sm" onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')} className="rounded-xl h-9 text-xs font-bold gap-1.5 cursor-pointer">
                      <ExternalLink className="w-3.5 h-3.5" /> Nouvel onglet
                    </Button>
                  )}
                  <Button size="sm" onClick={() => handleDownload(previewDoc)} className="rounded-xl h-9 bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer">
                    <Download className="w-3.5 h-3.5" /> Télécharger
                  </Button>
                </div>
              </div>

              <div className="flex-1 min-h-[420px] bg-slate-100 flex items-center justify-center overflow-auto">
                {loadingPreview ? (
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                ) : !previewUrl ? (
                  <p className="text-xs text-slate-500">Aperçu indisponible.</p>
                ) : previewKind === 'pdf' ? (
                  <iframe src={previewUrl} title={previewDoc.title} className="w-full h-[66vh] border-0 bg-white" />
                ) : previewKind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewUrl} alt={previewDoc.title} className="max-h-[64vh] max-w-full p-4 object-contain" />
                ) : previewKind === 'video' ? (
                  <video src={previewUrl} controls className="max-h-[62vh] max-w-3xl rounded-2xl m-4" />
                ) : previewKind === 'audio' ? (
                  <audio src={previewUrl} controls className="w-full max-w-md m-6" />
                ) : (
                  <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-3 m-6 max-w-md">
                    <p className="font-bold text-sm">{previewDoc.fileName}</p>
                    <p className="text-xs text-slate-500">Aperçu non supporté pour ce format. Téléchargez le fichier pour le consulter.</p>
                    <Button onClick={() => handleDownload(previewDoc)} className="rounded-xl bg-slate-900 text-white text-xs font-bold gap-1.5">
                      <Download className="w-4 h-4" /> Télécharger
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={Boolean(editDoc)} onOpenChange={(open) => !open && setEditDoc(null)}>
        <DialogContent className="sm:max-w-lg rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-black text-lg">Modifier l’archive privée</DialogTitle>
            <DialogDescription className="text-xs">Mettre à jour les informations sans re-téléverser le fichier.</DialogDescription>
          </DialogHeader>
          {editDoc && (
            <div className="space-y-3.5 mt-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Titre *</Label>
                <Input value={editDoc.title} onChange={(e) => setEditDoc({ ...editDoc, title: e.target.value })} className="h-10 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Dossier</Label>
                  <Select value={editDoc.folder} onValueChange={(v) => setEditDoc({ ...editDoc, folder: v as VaultFolder })}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {VAULT_FOLDERS_FR.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Confidentialité</Label>
                  <Select value={editDoc.confidentiality} onValueChange={(v) => setEditDoc({ ...editDoc, confidentiality: v as ConfidentialityLevel })}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INTERNAL">Interne Admin</SelectItem>
                      <SelectItem value="CONFIDENTIAL">Confidentiel</SelectItem>
                      <SelectItem value="RESTRICTED">Strictement réservé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Référence</Label>
                  <Input value={editDoc.referenceCode || ''} onChange={(e) => setEditDoc({ ...editDoc, referenceCode: e.target.value })} className="h-10 rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Tags</Label>
                  <Input value={editDoc.tags || ''} onChange={(e) => setEditDoc({ ...editDoc, tags: e.target.value })} className="h-10 rounded-xl" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Notes internes</Label>
                <Textarea rows={3} value={editDoc.description || ''} onChange={(e) => setEditDoc({ ...editDoc, description: e.target.value })} className="rounded-xl resize-none" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" onClick={() => setEditDoc(null)} className="rounded-xl text-xs font-bold">Annuler</Button>
                <Button disabled={savingEdit} onClick={handleSaveEdit} className="rounded-xl bg-indigo-600 text-white text-xs font-bold gap-1.5">
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Enregistrer
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-black">Supprimer ce fichier privé ?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Le document confidentiel <strong>« {deleteTarget?.title} »</strong> sera supprimé définitivement du serveur.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-xl text-xs font-bold">Annuler</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} onClick={confirmDelete} className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5">
              {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
