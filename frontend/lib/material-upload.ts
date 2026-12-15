/* eslint-disable @typescript-eslint/no-explicit-any */
import api from '@/lib/api';
import type { LearningMaterial, MaterialCategory, MaterialVisibility } from '@/types/school';

export const MAX_MATERIAL_FILE_SIZE = 512 * 1024 * 1024; // 512 MB
export const CHUNK_SIZE = 768 * 1024; // 750 KB per chunk (safely below default 1 MB proxy limits)
const CONCURRENT_CHUNKS = 3;
const MAX_RETRIES_PER_CHUNK = 4;

export const ACCEPTED_FILE_EXTENSIONS =
  '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.ods,.odp,.rtf,.txt,.csv,.epub,.jpg,.jpeg,.png,.webp,.gif,.svg,.mp4,.webm,.mov,.m4v,.mp3,.wav,.m4a,.ogg,.zip,.rar,.7z';

export const MATERIAL_CATEGORIES_FR: Array<{ value: MaterialCategory; label: string }> = [
  { value: 'COURSE_NOTES', label: 'Support de cours' },
  { value: 'TEXTBOOK', label: 'Manuel / Livre complet' },
  { value: 'EXERCISE', label: 'Exercices & TD' },
  { value: 'EXAM_PREP', label: 'Préparation d’examen' },
  { value: 'SYLLABUS', label: 'Programme & Syllabus' },
  { value: 'ANNOUNCEMENT', label: 'Circulaire / Note officielle' },
  { value: 'ADMINISTRATIVE', label: 'Document administratif' },
  { value: 'OTHER', label: 'Autre ressource' },
];

export function getCategoryLabelFr(category?: string | null): string {
  const found = MATERIAL_CATEGORIES_FR.find((c) => c.value === category);
  return found ? found.label : 'Support de cours';
}

export function getStrapiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_STRAPI_URL || 'https://api.2cscomplexes.com').replace(/\/+$/, '');
}

export function resolveFileUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${getStrapiBaseUrl()}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 o';
  const k = 1024;
  const sizes = ['o', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(i >= 2 ? 2 : 1))} ${sizes[i]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 60) return `${Math.ceil(seconds)} s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.ceil(seconds % 60);
  return `${mins} min ${secs} s`;
}

export type FileKind = 'pdf' | 'word' | 'slides' | 'sheet' | 'image' | 'video' | 'audio' | 'archive' | 'other';

export function getFileKind(fileName?: string | null, fileType?: string | null): FileKind {
  const mime = (fileType || '').toLowerCase();
  const ext = (fileName || '').split('.').pop()?.toLowerCase() || '';

  if (mime.includes('pdf') || ext === 'pdf') return 'pdf';
  if (mime.includes('word') || ['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'word';
  if (mime.includes('presentation') || mime.includes('powerpoint') || ['ppt', 'pptx', 'odp'].includes(ext)) return 'slides';
  if (mime.includes('sheet') || mime.includes('excel') || ['xls', 'xlsx', 'ods', 'csv'].includes(ext)) return 'sheet';
  if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext)) return 'image';
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v'].includes(ext)) return 'video';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg'].includes(ext)) return 'audio';
  if (mime.includes('zip') || mime.includes('rar') || mime.includes('7z') || ['zip', 'rar', '7z'].includes(ext)) return 'archive';
  return 'other';
}

export function getFileKindBadge(kind: FileKind): { label: string; bg: string; text: string; border: string } {
  switch (kind) {
    case 'pdf':
      return { label: 'PDF', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' };
    case 'word':
      return { label: 'DOC', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' };
    case 'slides':
      return { label: 'PPT', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' };
    case 'sheet':
      return { label: 'XLS', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };
    case 'image':
      return { label: 'IMG', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' };
    case 'video':
      return { label: 'VIDÉO', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' };
    case 'audio':
      return { label: 'AUDIO', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' };
    case 'archive':
      return { label: 'ZIP', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' };
    default:
      return { label: 'FICHIER', bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' };
  }
}

/**
 * Lightweight client-side PDF page count estimator.
 * Scans file in 1 MB chunks (up to 60 MB) without loading huge files into a single string.
 */
export async function detectPdfPageCount(file: File): Promise<number | null> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf || file.size > 60 * 1024 * 1024) return null;

  try {
    const decoder = new TextDecoder('latin1');
    const sliceSize = 1024 * 1024;
    let pageMatches = 0;
    let maxPagesCount = 0;
    let carry = '';

    for (let offset = 0; offset < file.size; offset += sliceSize) {
      const slice = file.slice(offset, Math.min(offset + sliceSize, file.size));
      const buf = await slice.arrayBuffer();
      const text = carry + decoder.decode(buf);
      carry = text.slice(-64);

      const pageRegex = /\/Type\s*\/Page\b(?!s)/g;
      const matches = text.match(pageRegex);
      if (matches) pageMatches += matches.length;

      const countRegex = /\/Type\s*\/Pages[\s\S]{0,120}?\/Count\s+(\d+)/g;
      let m: RegExpExecArray | null;
      while ((m = countRegex.exec(text)) !== null) {
        const val = parseInt(m[1], 10);
        if (val > maxPagesCount && val < 10000) maxPagesCount = val;
      }
    }

    if (maxPagesCount > 0) return maxPagesCount;
    if (pageMatches > 0) return pageMatches;
    return null;
  } catch {
    return null;
  }
}

export interface ChunkUploadMetadata {
  title: string;
  description?: string;
  category: MaterialCategory;
  visibility: MaterialVisibility;
  classIds?: number[];
  subjectId?: number | null;
  teacherId?: number | null;
  pageCount?: number | null;
  notifyRecipients?: boolean;
}

export interface UploadProgressState {
  phase: 'initializing' | 'uploading' | 'assembling' | 'completed' | 'cancelled' | 'error';
  percent: number;
  bytesUploaded: number;
  totalBytes: number;
  chunksCompleted: number;
  totalChunks: number;
  speedBytesPerSec: number;
  etaSeconds: number;
  retryNotice?: string | null;
}

/**
 * Resilient chunked uploader designed for large 100+ page school textbooks and unstable connections.
 * Splits files into 750 KB chunks, uploads with concurrency 3, retries failed chunks up to 4 times
 * with exponential backoff, and supports clean cancellation.
 */
export async function uploadMaterialChunked(
  file: File,
  metadata: ChunkUploadMetadata,
  onProgress: (state: UploadProgressState) => void,
  signal?: AbortSignal
): Promise<LearningMaterial> {
  if (file.size > MAX_MATERIAL_FILE_SIZE) {
    throw new Error(`Le fichier dépasse la taille maximale autorisée (${formatFileSize(MAX_MATERIAL_FILE_SIZE)}).`);
  }

  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
  const startedAt = Date.now();
  let uploadId: string | null = null;

  onProgress({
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
    // 1. Initialize server upload session
    const initRes = await api.post(
      '/materials/upload/init',
      {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || 'application/octet-stream',
        totalChunks,
        chunkSize: CHUNK_SIZE,
      },
      { signal }
    );
    uploadId = initRes.data.uploadId;
    if (!uploadId) {
      throw new Error('Impossible d’initialiser la session de transfert.');
    }

    // Track per-chunk bytes for smooth real-time progress bar
    const chunkLoadedBytes = new Array<number>(totalChunks).fill(0);
    let chunksCompleted = 0;
    let nextChunkIndex = 0;
    let activeRetryNotice: string | null = null;

    const emitProgress = () => {
      const bytesUploaded = Math.min(
        file.size,
        chunkLoadedBytes.reduce((a, b) => a + b, 0)
      );
      const elapsedSec = Math.max((Date.now() - startedAt) / 1000, 0.25);
      const speedBytesPerSec = bytesUploaded / elapsedSec;
      const remainingBytes = Math.max(0, file.size - bytesUploaded);
      const etaSeconds = speedBytesPerSec > 0 ? remainingBytes / speedBytesPerSec : 0;
      // Reserve 95% for transfer and 5% for server assembly/storage
      const percent = Math.min(95, Math.round((bytesUploaded / Math.max(file.size, 1)) * 95));

      onProgress({
        phase: 'uploading',
        percent,
        bytesUploaded,
        totalBytes: file.size,
        chunksCompleted,
        totalChunks,
        speedBytesPerSec,
        etaSeconds,
        retryNotice: activeRetryNotice,
      });
    };

    const uploadSingleChunk = async (chunkIndex: number) => {
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const blob = file.slice(start, end);

      let attempt = 0;
      while (attempt <= MAX_RETRIES_PER_CHUNK) {
        if (signal?.aborted) {
          throw new DOMException('Upload cancelled', 'AbortError');
        }
        try {
          const formData = new FormData();
          formData.append('uploadId', uploadId!);
          formData.append('chunkIndex', String(chunkIndex));
          formData.append('chunk', blob, `chunk_${chunkIndex}`);

          await api.post('/materials/upload/chunk', formData, {
            signal,
            timeout: 120000,
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (evt) => {
              const loaded = evt.loaded ? Math.min(evt.loaded, blob.size) : 0;
              chunkLoadedBytes[chunkIndex] = loaded;
              emitProgress();
            },
          });

          chunkLoadedBytes[chunkIndex] = blob.size;
          chunksCompleted += 1;
          activeRetryNotice = null;
          emitProgress();
          return;
        } catch (err: any) {
          if (signal?.aborted || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
            throw err;
          }
          attempt += 1;
          if (attempt > MAX_RETRIES_PER_CHUNK) {
            throw new Error(
              err?.response?.data?.error?.message ||
                `Échec du transfert du segment ${chunkIndex + 1}/${totalChunks} après ${MAX_RETRIES_PER_CHUNK} tentatives.`
            );
          }
          const delayMs = Math.min(1000 * Math.pow(2, attempt - 1), 8000);
          activeRetryNotice = `Connexion instable — nouvelle tentative pour le segment ${chunkIndex + 1}/${totalChunks} (${attempt}/${MAX_RETRIES_PER_CHUNK})…`;
          emitProgress();
          await new Promise((res) => setTimeout(res, delayMs));
        }
      }
    };

    // 2. Upload chunks with bounded worker pool
    const workerCount = Math.min(CONCURRENT_CHUNKS, totalChunks);
    const workers = Array.from({ length: workerCount }, async () => {
      while (true) {
        if (signal?.aborted) {
          throw new DOMException('Upload cancelled', 'AbortError');
        }
        const current = nextChunkIndex;
        if (current >= totalChunks) break;
        nextChunkIndex += 1;
        await uploadSingleChunk(current);
      }
    });

    await Promise.all(workers);

    // 3. Finalize & assemble on server
    onProgress({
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

    const completeRes = await api.post(
      '/materials/upload/complete',
      {
        uploadId,
        ...metadata,
      },
      { signal, timeout: 300000 }
    );

    onProgress({
      phase: 'completed',
      percent: 100,
      bytesUploaded: file.size,
      totalBytes: file.size,
      chunksCompleted: totalChunks,
      totalChunks,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      retryNotice: null,
    });

    return completeRes.data;
  } catch (err: any) {
    if (uploadId) {
      api.post('/materials/upload/abort', { uploadId }).catch(() => {});
    }
    if (signal?.aborted || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
      onProgress({
        phase: 'cancelled',
        percent: 0,
        bytesUploaded: 0,
        totalBytes: file.size,
        chunksCompleted: 0,
        totalChunks,
        speedBytesPerSec: 0,
        etaSeconds: 0,
        retryNotice: null,
      });
      throw new Error('CANCELLED');
    }
    onProgress({
      phase: 'error',
      percent: 0,
      bytesUploaded: 0,
      totalBytes: file.size,
      chunksCompleted: 0,
      totalChunks,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      retryNotice: null,
    });
    throw err;
  }
}

/**
 * Requests a short-lived signed streaming download ticket, increments downloadCount,
 * and triggers native browser download via same-origin streaming proxy (handles 100+ MB files cleanly).
 */
export async function triggerMaterialDownload(
  material: LearningMaterial
): Promise<{ downloadCount?: number }> {
  try {
    const res = await api.post(`/materials/${material.id}/download-ticket`, { inline: false });
    const { ticket, fileUrl, downloadCount } = res.data || {};
    const targetUrl = ticket
      ? `/api/materials/${material.id}/stream?ticket=${encodeURIComponent(ticket)}`
      : resolveFileUrl(fileUrl || material.fileUrl);

    if (targetUrl) {
      const link = document.createElement('a');
      link.href = targetUrl;
      link.setAttribute('download', material.fileName || `${material.title}.pdf`);
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    return { downloadCount };
  } catch {
    // Graceful fallback to direct file URL
    const directUrl = resolveFileUrl(material.fileUrl || material.file?.url);
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
    }
    return {};
  }
}

/**
 * Fetches a same-origin inline preview URL (with HTTP Range streaming support for large 100+ page PDFs).
 * Routing through Next.js `/api/materials/[id]/stream` prevents cross-origin iframe X-Frame-Options errors.
 */
export async function fetchMaterialPreviewUrl(material: LearningMaterial): Promise<string> {
  try {
    const res = await api.post(`/materials/${material.id}/download-ticket`, { inline: true });
    if (res.data?.ticket) {
      return `/api/materials/${material.id}/stream?ticket=${encodeURIComponent(res.data.ticket)}`;
    }
  } catch {
    // fallback below
  }
  const direct = resolveFileUrl(material.fileUrl || material.file?.url);
  if (direct.includes('/uploads/')) {
    return `/api/public-file?path=${encodeURIComponent(direct)}&name=${encodeURIComponent(material.fileName || 'document.pdf')}`;
  }
  return direct;
}
