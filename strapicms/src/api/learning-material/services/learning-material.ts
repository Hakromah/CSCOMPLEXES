import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { factories } from '@strapi/strapi';

const IS_FRENCH = true; // CSCOMPLEXES = French

export const MAX_MATERIAL_FILE_SIZE = 512 * 1024 * 1024; // 512 MB
export const DEFAULT_CHUNK_SIZE = 768 * 1024; // 750 KB (safely under default 1 MB Nginx limits)
const CHUNK_ROOT = path.join(os.tmpdir(), 'school-material-chunks');
const SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_CATEGORIES = new Set([
  'COURSE_NOTES',
  'TEXTBOOK',
  'EXERCISE',
  'EXAM_PREP',
  'SYLLABUS',
  'ANNOUNCEMENT',
  'ADMINISTRATIVE',
  'OTHER',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
  '.odt', '.ods', '.odp', '.rtf', '.txt', '.csv', '.epub',
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg',
  '.mp4', '.webm', '.mov', '.m4v',
  '.mp3', '.wav', '.m4a', '.ogg',
  '.zip', '.rar', '.7z',
]);

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.rtf': 'application/rtf',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.epub': 'application/epub+zip',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
};

export const MATERIAL_POPULATE = [
  'classe',
  'targetClasses',
  'subject',
  'uploadedBy',
  'teacher',
  'file',
] as const;

function sanitizeFileName(rawName: string): string {
  const base = path.basename(String(rawName || 'document.pdf')).normalize('NFC');
  const cleaned = base
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'document.pdf';
  }
  return cleaned.slice(0, 220);
}

function inferMimeFromName(fileName: string, provided?: string | null): string {
  if (provided && provided !== 'application/octet-stream') return provided;
  const ext = path.extname(fileName || '').toLowerCase();
  return MIME_BY_EXT[ext] || provided || 'application/octet-stream';
}

function formatUserDisplayName(user: any): string {
  if (!user) return '';
  const full = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return full || user.name || user.username || user.email || '';
}

function parseNumberList(raw: any): number[] {
  if (!raw) return [];
  let arr: any[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        arr = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        arr = trimmed.split(',');
      }
    } else if (trimmed.includes(',')) {
      arr = trimmed.split(',');
    } else if (trimmed.length > 0) {
      arr = [trimmed];
    }
  } else {
    arr = [raw];
  }
  return Array.from(
    new Set(
      arr
        .map((v) => Number(typeof v === 'object' && v !== null ? v.id : v))
        .filter((n) => Number.isInteger(n) && n > 0)
    )
  );
}

function formatBytesHuman(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function getTicketSecret(strapi: any): string {
  const keys = strapi.config.get('server.app.keys');
  const base = Array.isArray(keys) && keys.length > 0 ? keys.join(':') : 'school-materials-fallback-secret';
  return crypto.createHash('sha256').update(`material-download-ticket:${base}`).digest('hex');
}

async function moveFileSafely(src: string, dest: string) {
  try {
    await fsp.rename(src, dest);
  } catch (err: any) {
    if (err?.code === 'EXDEV') {
      await fsp.copyFile(src, dest);
      await fsp.unlink(src).catch(() => {});
    } else {
      throw err;
    }
  }
}

async function cleanupStaleChunkSessions() {
  try {
    await fsp.mkdir(CHUNK_ROOT, { recursive: true });
    const entries = await fsp.readdir(CHUNK_ROOT, { withFileTypes: true });
    const now = Date.now();
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dirPath = path.join(CHUNK_ROOT, entry.name);
      try {
        const stat = await fsp.stat(dirPath);
        if (now - stat.mtimeMs > SESSION_TTL_MS) {
          await fsp.rm(dirPath, { recursive: true, force: true });
        }
      } catch {
        // ignore individual cleanup errors
      }
    }
  } catch {
    // ignore cleanup errors
  }
}

function appendStreamToWriteStream(srcPath: string, destStream: fs.WriteStream): Promise<void> {
  return new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(srcPath);
    readStream.on('error', reject);
    readStream.on('end', resolve);
    readStream.pipe(destStream, { end: false });
  });
}

export default factories.createCoreService('api::learning-material.learning-material', ({ strapi }) => ({
  /**
   * Consistent DTO serializer for Admin, Teacher, Student, and Parent consumers.
   */
  serializeMaterial(m: any) {
    if (!m) return null;

    // Merge targetClasses (M2M) and legacy classe (M2O) without duplicates
    const classMap = new Map<number, { id: number; name: string; grade: string | null }>();
    if (Array.isArray(m.targetClasses)) {
      for (const c of m.targetClasses) {
        if (c?.id && !classMap.has(c.id)) {
          classMap.set(c.id, { id: c.id, name: c.name, grade: c.grade || null });
        }
      }
    }
    if (m.classe?.id && !classMap.has(m.classe.id)) {
      classMap.set(m.classe.id, {
        id: m.classe.id,
        name: m.classe.name,
        grade: m.classe.grade || null,
      });
    }
    const targetClasses = Array.from(classMap.values());

    const visibility: 'GENERAL' | 'CLASS_SPECIFIC' =
      m.visibility === 'GENERAL'
        ? 'GENERAL'
        : m.visibility === 'CLASS_SPECIFIC'
          ? 'CLASS_SPECIFIC'
          : targetClasses.length > 0
            ? 'CLASS_SPECIFIC'
            : 'GENERAL';

    const fileUrl = m.file?.url || m.fileUrl || null;
    const rawFileName =
      m.fileName ||
      m.file?.name ||
      (fileUrl ? decodeURIComponent(String(fileUrl).split('/').pop() || '') : '') ||
      m.title ||
      'document';

    const storedBytes = m.fileSize !== undefined && m.fileSize !== null ? Number(m.fileSize) : 0;
    const mediaBytes = m.file?.size ? Math.round(Number(m.file.size) * 1024) : 0;
    const fileSize = storedBytes > 0 ? storedBytes : mediaBytes;

    const fileType = inferMimeFromName(rawFileName, m.fileType || m.file?.mime || null);

    const uploadedBy = m.uploadedBy
      ? {
          id: m.uploadedBy.id,
          name: formatUserDisplayName(m.uploadedBy),
          firstName: m.uploadedBy.firstName || null,
          lastName: m.uploadedBy.lastName || null,
          username: m.uploadedBy.username || null,
          userId: m.uploadedBy.userId || null,
          schoolRole: m.uploadedBy.schoolRole || null,
        }
      : null;

    // Resolve teacher attribution (explicit teacher relation, or fallback to uploadedBy if teacher)
    const rawTeacher =
      m.teacher || (m.uploadedBy?.schoolRole === 'TEACHER' ? m.uploadedBy : null);
    const teacher = rawTeacher
      ? {
          id: rawTeacher.id,
          name: formatUserDisplayName(rawTeacher),
          firstName: rawTeacher.firstName || null,
          lastName: rawTeacher.lastName || null,
          username: rawTeacher.username || null,
          userId: rawTeacher.userId || null,
          email: rawTeacher.email || null,
        }
      : null;

    const uploadedByAdminOnBehalf =
      Boolean(m.uploadedByAdminOnBehalf) ||
      Boolean(
        uploadedBy?.schoolRole === 'ADMIN' &&
          teacher &&
          teacher.id !== uploadedBy.id
      );

    return {
      id: m.id,
      title: m.title,
      description: m.description || '',
      category: VALID_CATEGORIES.has(m.category) ? m.category : 'COURSE_NOTES',
      visibility,
      fileUrl,
      fileName: rawFileName,
      fileSize,
      fileType,
      pageCount: m.pageCount ? Number(m.pageCount) : null,
      downloadCount: Number(m.downloadCount || 0),
      uploadedByAdminOnBehalf,
      isActive: m.isActive !== false,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      classe: targetClasses[0] || null,
      className: targetClasses.map((c) => c.name).join(', ') || null,
      targetClasses,
      subject: m.subject
        ? {
            id: m.subject.id,
            name: m.subject.name,
            code: m.subject.code || null,
          }
        : null,
      uploadedBy,
      teacher,
      file: m.file
        ? {
            id: m.file.id,
            url: m.file.url,
            name: m.file.name,
            mime: m.file.mime,
            size: m.file.size,
            ext: m.file.ext,
          }
        : null,
    };
  },

  /**
   * Deduplicates material records by ID and sorts newest first.
   */
  deduplicateAndSerialize(records: any[]) {
    const map = new Map<number, any>();
    for (const item of records || []) {
      if (item?.id && !map.has(item.id)) {
        map.set(item.id, this.serializeMaterial(item));
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  },

  /**
   * Returns all class IDs assigned to a teacher (via school-class.teachers or teacher-assignment).
   */
  async getTeacherAssignedClassIds(teacherId: number): Promise<number[]> {
    const ids = new Set<number>();
    try {
      const classes = (await strapi.entityService.findMany('api::school-class.school-class', {
        filters: { teachers: { id: teacherId } },
      })) as any[];
      for (const c of classes || []) {
        if (c?.id) ids.add(Number(c.id));
      }
    } catch {
      // fallback
    }
    try {
      const assignments = (await (strapi.entityService.findMany as any)(
        'api::teacher-assignment.teacher-assignment',
        {
          filters: { teacher: { id: teacherId } },
          populate: ['classe'],
        }
      )) as any[];
      for (const a of assignments || []) {
        if (a?.classe?.id) ids.add(Number(a.classe.id));
      }
    } catch {
      // ignore if teacher-assignment empty
    }
    return Array.from(ids);
  },

  /**
   * Step 1 of Chunked Upload: initialize session directory and validate file constraints.
   */
  async initChunkedUpload(
    user: any,
    payload: {
      fileName: string;
      fileSize: number;
      fileType?: string;
      totalChunks: number;
      chunkSize?: number;
    }
  ) {
    if (!user || !['ADMIN', 'TEACHER'].includes(user.schoolRole)) {
      const err: any = new Error('Forbidden: only admins and teachers can upload materials');
      err.status = 403;
      throw err;
    }

    const fileName = sanitizeFileName(payload.fileName);
    const fileSize = Number(payload.fileSize);
    const totalChunks = Number(payload.totalChunks);
    const chunkSize = Number(payload.chunkSize || DEFAULT_CHUNK_SIZE);

    if (!fileName || !Number.isFinite(fileSize) || fileSize <= 0) {
      const err: any = new Error(IS_FRENCH ? 'Fichier invalide ou vide.' : 'Invalid or empty file.');
      err.status = 400;
      throw err;
    }
    if (fileSize > MAX_MATERIAL_FILE_SIZE) {
      const err: any = new Error(
        IS_FRENCH
          ? `Le fichier dépasse la limite maximale autorisée de ${formatBytesHuman(MAX_MATERIAL_FILE_SIZE)}.`
          : `File exceeds the maximum allowed size of ${formatBytesHuman(MAX_MATERIAL_FILE_SIZE)}.`
      );
      err.status = 413;
      throw err;
    }
    const ext = path.extname(fileName).toLowerCase();
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
      const err: any = new Error(
        IS_FRENCH
          ? `Format de fichier non autorisé (${ext}). Utilisez PDF, Word, PowerPoint, Excel, Images, Audio, Vidéo ou Archive.`
          : `Unsupported file type (${ext}). Please upload PDF, Word, PowerPoint, Excel, Images, Audio, Video, or Archive files.`
      );
      err.status = 400;
      throw err;
    }
    if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 2000) {
      const err: any = new Error('Invalid chunk count.');
      err.status = 400;
      throw err;
    }

    // Fire-and-forget cleanup of old abandoned uploads
    cleanupStaleChunkSessions().catch(() => {});

    const uploadId = crypto.randomUUID();
    const sessionDir = path.join(CHUNK_ROOT, uploadId);
    await fsp.mkdir(sessionDir, { recursive: true });

    const meta = {
      uploadId,
      userId: user.id,
      userRole: user.schoolRole,
      fileName,
      fileSize,
      fileType: inferMimeFromName(fileName, payload.fileType),
      totalChunks,
      chunkSize,
      createdAt: Date.now(),
    };
    await fsp.writeFile(path.join(sessionDir, 'meta.json'), JSON.stringify(meta), 'utf8');

    return {
      uploadId,
      chunkSize,
      maxFileSize: MAX_MATERIAL_FILE_SIZE,
    };
  },

  /**
   * Step 2 of Chunked Upload: persist a single chunk safely on disk.
   */
  async saveUploadChunk(user: any, uploadId: string, chunkIndexRaw: any, rawChunkFile: any) {
    if (!uploadId || !UUID_REGEX.test(uploadId)) {
      const err: any = new Error('Invalid upload session ID');
      err.status = 400;
      throw err;
    }

    const sessionDir = path.join(CHUNK_ROOT, uploadId);
    const metaPath = path.join(sessionDir, 'meta.json');
    let meta: any;
    try {
      meta = JSON.parse(await fsp.readFile(metaPath, 'utf8'));
    } catch {
      const err: any = new Error(
        IS_FRENCH
          ? 'Session de téléversement expirée ou introuvable.'
          : 'Upload session expired or not found.'
      );
      err.status = 404;
      throw err;
    }

    if (meta.userId !== user.id) {
      const err: any = new Error('Forbidden: upload session belongs to another user');
      err.status = 403;
      throw err;
    }

    const chunkIndex = Number(chunkIndexRaw);
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= meta.totalChunks) {
      const err: any = new Error('Invalid chunk index');
      err.status = 400;
      throw err;
    }

    const fileObj = Array.isArray(rawChunkFile) ? rawChunkFile[0] : rawChunkFile;
    const srcPath = fileObj?.filepath || fileObj?.path;
    if (!srcPath) {
      const err: any = new Error('Missing chunk binary payload');
      err.status = 400;
      throw err;
    }

    const chunkFileName = `chunk_${String(chunkIndex).padStart(6, '0')}`;
    const destPath = path.join(sessionDir, chunkFileName);
    await moveFileSafely(srcPath, destPath);
    const stat = await fsp.stat(destPath);

    return {
      ok: true,
      uploadId,
      chunkIndex,
      receivedSize: stat.size,
    };
  },

  /**
   * Step 3 of Chunked Upload: assemble chunks, persist to Strapi Media Library, create Learning Material & notify.
   */
  async completeChunkedUpload(user: any, body: any) {
    const uploadId = String(body.uploadId || '');
    if (!UUID_REGEX.test(uploadId)) {
      const err: any = new Error('Invalid upload session ID');
      err.status = 400;
      throw err;
    }

    const sessionDir = path.join(CHUNK_ROOT, uploadId);
    const metaPath = path.join(sessionDir, 'meta.json');
    let meta: any;
    try {
      meta = JSON.parse(await fsp.readFile(metaPath, 'utf8'));
    } catch {
      const err: any = new Error(
        IS_FRENCH
          ? 'Session de téléversement expirée ou introuvable.'
          : 'Upload session expired or not found.'
      );
      err.status = 404;
      throw err;
    }

    if (meta.userId !== user.id) {
      const err: any = new Error('Forbidden: upload session belongs to another user');
      err.status = 403;
      throw err;
    }

    try {
      // Verify all chunks exist before assembling
      const chunkPaths: string[] = [];
      for (let i = 0; i < meta.totalChunks; i++) {
        const p = path.join(sessionDir, `chunk_${String(i).padStart(6, '0')}`);
        try {
          await fsp.access(p, fs.constants.R_OK);
        } catch {
          const err: any = new Error(
            IS_FRENCH
              ? `Morceau de fichier manquant (${i + 1}/${meta.totalChunks}). Veuillez réessayer.`
              : `Missing file chunk (${i + 1}/${meta.totalChunks}). Please retry.`
          );
          err.status = 400;
          throw err;
        }
        chunkPaths.push(p);
      }

      // Stream-assemble chunks in exact order into assembled file
      const assembledPath = path.join(sessionDir, `assembled_${Date.now()}_${meta.fileName}`);
      const writeStream = fs.createWriteStream(assembledPath);

      try {
        for (const chunkPath of chunkPaths) {
          await appendStreamToWriteStream(chunkPath, writeStream);
        }
        await new Promise<void>((resolve, reject) => {
          writeStream.end(() => resolve());
          writeStream.on('error', reject);
        });
      } catch (assembleErr) {
        writeStream.destroy();
        throw assembleErr;
      }

      const assembledStat = await fsp.stat(assembledPath);
      if (assembledStat.size !== meta.fileSize) {
        const err: any = new Error(
          IS_FRENCH
            ? `Intégrité du fichier compromise (${assembledStat.size} octets reçus sur ${meta.fileSize}).`
            : `File integrity mismatch (${assembledStat.size} bytes received of ${meta.fileSize}).`
        );
        err.status = 400;
        throw err;
      }

      return await this.persistMaterialRecord(user, body, {
        originalFilename: meta.fileName,
        mimetype: meta.fileType,
        size: assembledStat.size,
        filepath: assembledPath,
      });
    } finally {
      await fsp.rm(sessionDir, { recursive: true, force: true }).catch(() => {});
    }
  },

  /**
   * Abort and clean up an in-progress chunked upload.
   */
  async abortChunkedUpload(user: any, uploadId: string) {
    if (!uploadId || !UUID_REGEX.test(uploadId)) return { aborted: true };
    const sessionDir = path.join(CHUNK_ROOT, uploadId);
    try {
      const meta = JSON.parse(await fsp.readFile(path.join(sessionDir, 'meta.json'), 'utf8'));
      if (meta.userId !== user.id && user.schoolRole !== 'ADMIN') {
        return { aborted: false };
      }
    } catch {
      return { aborted: true };
    }
    await fsp.rm(sessionDir, { recursive: true, force: true }).catch(() => {});
    return { aborted: true };
  },

  /**
   * Direct single-request multipart upload support (for legacy/mobile clients or small files).
   */
  async createMaterialFromMultipart(user: any, body: any, files: any) {
    const rawFile = files?.file || files?.files;
    const fileObj = Array.isArray(rawFile) ? rawFile[0] : rawFile;
    if (!fileObj) {
      const err: any = new Error(IS_FRENCH ? 'Aucun fichier fourni.' : 'No file provided.');
      err.status = 400;
      throw err;
    }
    const filepath = fileObj.filepath || fileObj.path;
    const originalFilename = sanitizeFileName(fileObj.originalFilename || fileObj.name || 'document.pdf');
    const mimetype = inferMimeFromName(originalFilename, fileObj.mimetype || fileObj.type);
    const size = Number(fileObj.size || (filepath ? (await fsp.stat(filepath)).size : 0));

    if (size > MAX_MATERIAL_FILE_SIZE) {
      if (filepath) await fsp.unlink(filepath).catch(() => {});
      const err: any = new Error(
        IS_FRENCH
          ? `Le fichier dépasse la limite maximale autorisée de ${formatBytesHuman(MAX_MATERIAL_FILE_SIZE)}.`
          : `File exceeds the maximum allowed size of ${formatBytesHuman(MAX_MATERIAL_FILE_SIZE)}.`
      );
      err.status = 413;
      throw err;
    }

    try {
      return await this.persistMaterialRecord(user, body, {
        originalFilename,
        mimetype,
        size,
        filepath,
      });
    } finally {
      if (filepath) {
        await fsp.unlink(filepath).catch(() => {});
      }
    }
  },

  /**
   * Shared core persistence: validates roles/classes/teacher, uploads file to Strapi Media Library,
   * saves learning-material record, and dispatches non-blocking notifications.
   */
  async persistMaterialRecord(
    user: any,
    body: any,
    fileDescriptor: {
      originalFilename: string;
      mimetype: string;
      size: number;
      filepath: string;
    }
  ) {
    const isAdmin = user.schoolRole === 'ADMIN';
    const isTeacher = user.schoolRole === 'TEACHER';

    if (!isAdmin && !isTeacher) {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }

    const title = String(body.title || '').trim();
    if (!title) {
      const err: any = new Error(
        IS_FRENCH ? 'Le titre de la ressource est obligatoire.' : 'Material title is required.'
      );
      err.status = 400;
      throw err;
    }

    const description = String(body.description || '').trim();
    const category = VALID_CATEGORIES.has(body.category) ? body.category : 'COURSE_NOTES';
    const subjectId = body.subjectId ? Number(body.subjectId) : null;
    const pageCount = body.pageCount && Number(body.pageCount) > 0 ? Math.round(Number(body.pageCount)) : null;
    const notifyRecipients = body.notifyRecipients !== false && body.notifyRecipients !== 'false';

    let visibility: 'GENERAL' | 'CLASS_SPECIFIC' = 'CLASS_SPECIFIC';
    let targetClassIds = parseNumberList(body.classIds ?? body.targetClasses ?? body.classe);
    let resolvedTeacherId: number | null = null;
    let uploadedByAdminOnBehalf = false;

    if (isTeacher) {
      // Teachers always upload to their own assigned classes; Admin receives automatically
      visibility = 'CLASS_SPECIFIC';
      resolvedTeacherId = user.id;
      uploadedByAdminOnBehalf = false;

      if (targetClassIds.length === 0) {
        const err: any = new Error(
          IS_FRENCH
            ? 'Veuillez sélectionner au moins une classe.'
            : 'Please select at least one target class.'
        );
        err.status = 400;
        throw err;
      }

      const allowedClassIds = await this.getTeacherAssignedClassIds(user.id);
      const unauthorized = targetClassIds.filter((id) => !allowedClassIds.includes(id));
      if (unauthorized.length > 0) {
        const err: any = new Error(
          IS_FRENCH
            ? 'Vous ne pouvez publier des ressources que dans vos classes assignées.'
            : 'You can only upload materials to your assigned classes.'
        );
        err.status = 403;
        throw err;
      }
    } else {
      // ADMIN
      visibility = body.visibility === 'GENERAL' ? 'GENERAL' : 'CLASS_SPECIFIC';

      if (visibility === 'GENERAL') {
        targetClassIds = [];
        resolvedTeacherId = null;
        uploadedByAdminOnBehalf = false;
      } else {
        if (targetClassIds.length === 0) {
          const err: any = new Error(
            IS_FRENCH
              ? 'Veuillez sélectionner au moins une classe pour une ressource de classe.'
              : 'Please select at least one class for a class-specific material.'
          );
          err.status = 400;
          throw err;
        }
        if (body.teacherId) {
          const tId = Number(body.teacherId);
          if (Number.isInteger(tId) && tId > 0) {
            const teacherUser = (await strapi.entityService.findOne(
              'plugin::users-permissions.user',
              tId
            )) as any;
            if (!teacherUser) {
              const err: any = new Error(
                IS_FRENCH ? 'Enseignant sélectionné introuvable.' : 'Selected teacher not found.'
              );
              err.status = 404;
              throw err;
            }
            resolvedTeacherId = teacherUser.id;
            uploadedByAdminOnBehalf = teacherUser.id !== user.id;
          }
        }
      }
    }

    // Upload file via Strapi Upload plugin (streams directly to local disk or configured cloud provider)
    const uploadedFiles = await strapi.plugin('upload').service('upload').upload({
      data: {
        fileInfo: {
          name: fileDescriptor.originalFilename,
          caption: title,
        },
      },
      files: {
        originalFilename: fileDescriptor.originalFilename,
        mimetype: fileDescriptor.mimetype,
        size: fileDescriptor.size,
        filepath: fileDescriptor.filepath,
      },
    });

    const uploadedFile = Array.isArray(uploadedFiles) ? uploadedFiles[0] : uploadedFiles;
    if (!uploadedFile?.id) {
      const err: any = new Error(
        IS_FRENCH ? 'Échec de l\'enregistrement du fichier sur le serveur.' : 'Failed to store uploaded file.'
      );
      err.status = 500;
      throw err;
    }

    const created = (await (strapi.entityService.create as any)('api::learning-material.learning-material', {
      data: {
        title,
        description,
        category,
        visibility,
        file: uploadedFile.id,
        fileUrl: uploadedFile.url,
        fileName: fileDescriptor.originalFilename,
        fileSize: String(fileDescriptor.size),
        fileType: uploadedFile.mime || fileDescriptor.mimetype,
        pageCount,
        downloadCount: 0,
        uploadedByAdminOnBehalf,
        isActive: true,
        classe: targetClassIds[0] || null,
        targetClasses: targetClassIds,
        subject: subjectId && subjectId > 0 ? subjectId : null,
        uploadedBy: user.id,
        teacher: resolvedTeacherId,
      },
      populate: [...MATERIAL_POPULATE],
    })) as any;

    const serialized = this.serializeMaterial(created);

    // Non-blocking notifications so upload completion returns immediately
    this.dispatchMaterialNotifications(user, serialized, notifyRecipients).catch((err: any) => {
      strapi.log.warn(`[learning-material] Notification dispatch warning: ${err?.message}`);
    });

    return serialized;
  },

  /**
   * Sends relevant notifications:
   * - Teacher upload -> always notifies ADMINs so Admin receives it immediately + notifies target class students.
   * - Admin upload on behalf of Teacher -> notifies the Teacher + target class students.
   * - Admin General upload -> optionally notifies students & teachers.
   */
  async dispatchMaterialNotifications(actor: any, material: any, notifyRecipients: boolean) {
    const notifService = strapi.entityService;
    const actorName = formatUserDisplayName(actor);
    const classNames = (material.targetClasses || []).map((c: any) => c.name).join(', ');
    const sizeLabel = formatBytesHuman(material.fileSize);

    const createNotif = (recipientId: number, title: string, body: string, actionUrl: string) =>
      (notifService.create as any)('api::school-notification.school-notification', {
        data: {
          title,
          body,
          type: material.visibility === 'GENERAL' ? 'ANNOUNCEMENT' : 'HOMEWORK',
          priority: 'NORMAL',
          recipient: recipientId,
          sender: actor.id,
          isRead: false,
          actionUrl,
          metadata: { materialId: material.id, visibility: material.visibility },
        },
      }).catch(() => {});

    const recipientJobs: Array<Promise<any>> = [];
    const notifiedIds = new Set<number>([actor.id]);

    // 1. Teacher uploaded -> ALWAYS notify all Admins!
    if (actor.schoolRole === 'TEACHER') {
      const admins = (await strapi.entityService.findMany('plugin::users-permissions.user', {
        filters: { schoolRole: 'ADMIN' },
      })) as any[];
      for (const admin of admins || []) {
        if (!admin?.id || notifiedIds.has(admin.id)) continue;
        notifiedIds.add(admin.id);
        recipientJobs.push(
          createNotif(
            admin.id,
            IS_FRENCH ? `Nouvelle ressource d'enseignant` : `New Teacher Material Received`,
            IS_FRENCH
              ? `${actorName} a publié « ${material.title} » (${sizeLabel}) pour ${classNames || 'sa classe'}.`
              : `${actorName} uploaded "${material.title}" (${sizeLabel}) for ${classNames || 'their class'}.`,
            '/admin/materials'
          )
        );
      }
    }

    // 2. Admin uploaded on behalf of Teacher -> notify that Teacher!
    if (material.uploadedByAdminOnBehalf && material.teacher?.id && !notifiedIds.has(material.teacher.id)) {
      notifiedIds.add(material.teacher.id);
      recipientJobs.push(
        createNotif(
          material.teacher.id,
          IS_FRENCH ? `Ressource publiée pour votre classe` : `Material Uploaded on Your Behalf`,
          IS_FRENCH
            ? `L'administration a publié « ${material.title} » (${sizeLabel}) en votre nom pour ${classNames}.`
            : `Administration uploaded "${material.title}" (${sizeLabel}) on your behalf for ${classNames}.`,
          '/teacher/materials'
        )
      );
    }

    if (!notifyRecipients) {
      await Promise.all(recipientJobs);
      return;
    }

    // 3. Target audience notifications
    if (material.visibility === 'GENERAL') {
      const users = (await strapi.entityService.findMany('plugin::users-permissions.user', {
        filters: { schoolRole: { $in: ['STUDENT', 'TEACHER'] } },
      })) as any[];
      for (const u of users || []) {
        if (!u?.id || notifiedIds.has(u.id)) continue;
        notifiedIds.add(u.id);
        const url = u.schoolRole === 'TEACHER' ? '/teacher/materials' : '/student/materials';
        recipientJobs.push(
          createNotif(
            u.id,
            IS_FRENCH ? `Nouvelle ressource générale disponible` : `New General School Resource`,
            IS_FRENCH
              ? `L'administration a partagé « ${material.title} » (${sizeLabel}) dans la bibliothèque générale.`
              : `Administration published "${material.title}" (${sizeLabel}) to the general school library.`,
            url
          )
        );
      }
    } else if (material.targetClasses?.length > 0) {
      const targetIds = material.targetClasses.map((c: any) => c.id);
      const classes = (await strapi.entityService.findMany('api::school-class.school-class', {
        filters: { id: { $in: targetIds } },
        populate: ['students'],
      })) as any[];
      for (const cls of classes || []) {
        for (const student of cls.students || []) {
          if (!student?.id || notifiedIds.has(student.id)) continue;
          notifiedIds.add(student.id);
          const teacherLabel = material.teacher?.name || actorName;
          recipientJobs.push(
            createNotif(
              student.id,
              IS_FRENCH ? `Nouveau support de cours` : `New Course Material Available`,
              IS_FRENCH
                ? `« ${material.title} » (${sizeLabel}) a été ajouté pour ${cls.name} (${teacherLabel}).`
                : `"${material.title}" (${sizeLabel}) has been published for ${cls.name} (${teacherLabel}).`,
              '/student/materials'
            )
          );
        }
      }
    }

    // Batch execution in chunks of 25 to avoid DB pool exhaustion
    for (let i = 0; i < recipientJobs.length; i += 25) {
      await Promise.all(recipientJobs.slice(i, i + 25));
    }
  },

  /**
   * Update material metadata (Admin can update any; Teacher can update their own uploads).
   */
  async updateMaterialMetadata(user: any, materialId: number, body: any) {
    const existing = (await (strapi.entityService.findOne as any)(
      'api::learning-material.learning-material',
      materialId,
      { populate: [...MATERIAL_POPULATE] }
    )) as any;

    if (!existing) {
      const err: any = new Error('Material not found');
      err.status = 404;
      throw err;
    }

    const isAdmin = user.schoolRole === 'ADMIN';
    const isOwnerTeacher =
      user.schoolRole === 'TEACHER' &&
      (existing.uploadedBy?.id === user.id ||
        (existing.teacher?.id === user.id && !existing.uploadedByAdminOnBehalf));

    if (!isAdmin && !isOwnerTeacher) {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }

    const updateData: any = {};
    if (body.title !== undefined) {
      const cleanTitle = String(body.title).trim();
      if (!cleanTitle) {
        const err: any = new Error(IS_FRENCH ? 'Le titre ne peut pas être vide.' : 'Title cannot be empty.');
        err.status = 400;
        throw err;
      }
      updateData.title = cleanTitle;
    }
    if (body.description !== undefined) updateData.description = String(body.description || '').trim();
    if (body.category !== undefined && VALID_CATEGORIES.has(body.category)) {
      updateData.category = body.category;
    }
    if (body.pageCount !== undefined) {
      updateData.pageCount = body.pageCount && Number(body.pageCount) > 0 ? Math.round(Number(body.pageCount)) : null;
    }
    if (body.subjectId !== undefined) {
      updateData.subject = body.subjectId && Number(body.subjectId) > 0 ? Number(body.subjectId) : null;
    }

    if (isAdmin) {
      if (body.visibility !== undefined) {
        updateData.visibility = body.visibility === 'GENERAL' ? 'GENERAL' : 'CLASS_SPECIFIC';
      }
      const nextVisibility = updateData.visibility || existing.visibility || 'CLASS_SPECIFIC';

      if (nextVisibility === 'GENERAL') {
        updateData.targetClasses = [];
        updateData.classe = null;
        updateData.teacher = null;
        updateData.uploadedByAdminOnBehalf = false;
      } else {
        if (body.classIds !== undefined || body.targetClasses !== undefined) {
          const classIds = parseNumberList(body.classIds ?? body.targetClasses);
          if (classIds.length === 0) {
            const err: any = new Error(
              IS_FRENCH ? 'Sélectionnez au moins une classe.' : 'Select at least one class.'
            );
            err.status = 400;
            throw err;
          }
          updateData.targetClasses = classIds;
          updateData.classe = classIds[0];
        }
        if (body.teacherId !== undefined) {
          const tId = body.teacherId ? Number(body.teacherId) : null;
          updateData.teacher = tId && tId > 0 ? tId : null;
          updateData.uploadedByAdminOnBehalf = Boolean(
            tId && tId > 0 && existing.uploadedBy?.schoolRole === 'ADMIN' && tId !== existing.uploadedBy?.id
          );
        }
      }
    } else {
      // Teacher editing own material
      if (body.classIds !== undefined || body.targetClasses !== undefined) {
        const classIds = parseNumberList(body.classIds ?? body.targetClasses);
        if (classIds.length === 0) {
          const err: any = new Error(
            IS_FRENCH ? 'Sélectionnez au moins une classe.' : 'Select at least one class.'
          );
          err.status = 400;
          throw err;
        }
        const allowedClassIds = await this.getTeacherAssignedClassIds(user.id);
        if (classIds.some((id) => !allowedClassIds.includes(id))) {
          const err: any = new Error('Forbidden: class not assigned to you');
          err.status = 403;
          throw err;
        }
        updateData.targetClasses = classIds;
        updateData.classe = classIds[0];
      }
    }

    const updated = await (strapi.entityService.update as any)(
      'api::learning-material.learning-material',
      materialId,
      {
        data: updateData,
        populate: [...MATERIAL_POPULATE],
      }
    );
    return this.serializeMaterial(updated);
  },

  /**
   * Safely deletes a material record and cleans up the Strapi Upload media file if unreferenced.
   */
  async deleteMaterialSafe(user: any, materialId: number) {
    const existing = (await (strapi.entityService.findOne as any)(
      'api::learning-material.learning-material',
      materialId,
      { populate: ['uploadedBy', 'teacher', 'file'] }
    )) as any;

    if (!existing) {
      const err: any = new Error('Material not found');
      err.status = 404;
      throw err;
    }

    const isAdmin = user.schoolRole === 'ADMIN';
    const isOwnerTeacher =
      user.schoolRole === 'TEACHER' && existing.uploadedBy?.id === user.id;

    if (!isAdmin && !isOwnerTeacher) {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }

    const mediaFile = existing.file;

    await strapi.entityService.delete('api::learning-material.learning-material', materialId);

    // Only delete the physical media file if no other learning-material still points to it
    if (mediaFile?.id) {
      try {
        const stillReferenced = (await strapi.entityService.findMany(
          'api::learning-material.learning-material',
          {
            filters: { file: { id: mediaFile.id } },
          }
        )) as any[];
        if (!stillReferenced || stillReferenced.length === 0) {
          await strapi.plugin('upload').service('upload').remove(mediaFile);
        }
      } catch (err: any) {
        strapi.log.warn(`[learning-material] Media cleanup warning: ${err?.message}`);
      }
    }

    return { deleted: true, id: materialId };
  },

  /**
   * Checks whether an authenticated user is authorized to access/download a material.
   */
  async canUserAccessMaterial(user: any, material: any): Promise<boolean> {
    if (!user || !material) return false;
    if (user.schoolRole === 'ADMIN') return true;

    const serialized = this.serializeMaterial(material);
    if (serialized.visibility === 'GENERAL') return true;

    const targetClassIds = (serialized.targetClasses || []).map((c: any) => Number(c.id));

    if (user.schoolRole === 'TEACHER') {
      if (serialized.uploadedBy?.id === user.id || serialized.teacher?.id === user.id) {
        return true;
      }
      const assigned = await this.getTeacherAssignedClassIds(user.id);
      return targetClassIds.some((id: number) => assigned.includes(id));
    }

    if (user.schoolRole === 'STUDENT') {
      const classes = (await strapi.entityService.findMany('api::school-class.school-class', {
        filters: { students: { id: user.id } },
      })) as any[];
      const studentClassIds = (classes || []).map((c: any) => Number(c.id));
      return targetClassIds.some((id: number) => studentClassIds.includes(id));
    }

    if (user.schoolRole === 'PARENT') {
      const relations = (await strapi.db
        .query('api::parent-student-relation.parent-student-relation')
        .findMany({
          where: { parent: { id: user.id } },
          populate: ['student'],
        })) as any[];
      const childIds = (relations || []).map((r: any) => r.student?.id).filter(Boolean);
      if (childIds.length === 0) return false;
      const classes = (await strapi.db.query('api::school-class.school-class').findMany({
        where: { students: { id: { $in: childIds } } },
        select: ['id'],
      })) as any[];
      const childClassIds = (classes || []).map((c: any) => Number(c.id));
      return targetClassIds.some((id: number) => childClassIds.includes(id));
    }

    return false;
  },

  /**
   * Issues a short-lived HMAC-signed download/preview ticket and increments downloadCount on downloads.
   */
  async createDownloadTicket(user: any, materialId: number, inline = false) {
    const material = (await (strapi.entityService.findOne as any)(
      'api::learning-material.learning-material',
      materialId,
      { populate: [...MATERIAL_POPULATE] }
    )) as any;

    if (!material) {
      const err: any = new Error('Material not found');
      err.status = 404;
      throw err;
    }

    const allowed = await this.canUserAccessMaterial(user, material);
    if (!allowed) {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }

    let downloadCount = Number(material.downloadCount || 0);
    if (!inline) {
      downloadCount += 1;
      await (strapi.entityService.update as any)(
        'api::learning-material.learning-material',
        materialId,
        {
          data: { downloadCount },
        }
      ).catch(() => {});
    }

    const exp = Date.now() + 5 * 60 * 1000; // 5 minutes
    const mode = inline ? 'inline' : 'attachment';
    const payloadStr = `${materialId}:${mode}:${exp}`;
    const sig = crypto
      .createHmac('sha256', getTicketSecret(strapi))
      .update(payloadStr)
      .digest('hex');
    const ticket = Buffer.from(`${payloadStr}:${sig}`).toString('base64url');

    const serialized = this.serializeMaterial({ ...material, downloadCount });
    return {
      ticket,
      streamPath: `/api/materials/${materialId}/stream?ticket=${encodeURIComponent(ticket)}`,
      fileUrl: serialized.fileUrl,
      fileName: serialized.fileName,
      fileSize: serialized.fileSize,
      fileType: serialized.fileType,
      downloadCount,
    };
  },

  /**
   * Verifies an HMAC download ticket and returns the material + disposition mode.
   */
  async verifyDownloadTicket(materialId: number, ticket: string) {
    if (!ticket) return null;
    try {
      const decoded = Buffer.from(ticket, 'base64url').toString('utf8');
      const parts = decoded.split(':');
      if (parts.length !== 4) return null;
      const [idStr, mode, expStr, sig] = parts;
      if (Number(idStr) !== Number(materialId)) return null;
      if (mode !== 'inline' && mode !== 'attachment') return null;
      if (Date.now() > Number(expStr)) return null;

      const expectedSig = crypto
        .createHmac('sha256', getTicketSecret(strapi))
        .update(`${idStr}:${mode}:${expStr}`)
        .digest('hex');

      const sigBuf = Buffer.from(sig, 'hex');
      const expBuf = Buffer.from(expectedSig, 'hex');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }

      const material = (await (strapi.entityService.findOne as any)(
        'api::learning-material.learning-material',
        materialId,
        { populate: [...MATERIAL_POPULATE] }
      )) as any;

      if (!material) return null;
      return { material: this.serializeMaterial(material), mode };
    } catch {
      return null;
    }
  },
}));
