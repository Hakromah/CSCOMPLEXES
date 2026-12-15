import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { factories } from '@strapi/strapi';

const IS_FRENCH = true; // CSCOMPLEXES = French

export const MAX_VAULT_FILE_SIZE = 512 * 1024 * 1024; // 512 MB
export const VAULT_CHUNK_SIZE = 768 * 1024; // 750 KB
const VAULT_CHUNK_ROOT = path.join(os.tmpdir(), 'school-admin-vault-chunks');
const SESSION_TTL_MS = 6 * 60 * 60 * 1000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_FOLDERS = new Set([
  'ADMINISTRATIVE',
  'LEGAL_MINISTRY',
  'FINANCE_BUDGET',
  'HR_STAFF',
  'CONFIDENTIAL_EXAMS',
  'STUDENT_RECORDS',
  'MEETINGS_REPORTS',
  'CONTRACTS',
  'OTHER',
]);

const VALID_CONFIDENTIALITY = new Set(['INTERNAL', 'CONFIDENTIAL', 'RESTRICTED']);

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

function sanitizeFileName(rawName: string): string {
  const base = path.basename(String(rawName || 'document.pdf')).normalize('NFC');
  const cleaned = base
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') return 'document.pdf';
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

function getVaultStorageDir(strapi: any): string {
  // Stored OUTSIDE public/ so strapi::public can NEVER serve private admin files without authentication
  const rootDir = strapi.dirs?.app?.root || process.cwd();
  return path.resolve(rootDir, 'private-storage', 'admin-vault');
}

function getVaultSecret(strapi: any): string {
  const keys = strapi.config.get('server.app.keys');
  const base = Array.isArray(keys) && keys.length > 0 ? keys.join(':') : 'school-admin-vault-fallback';
  return crypto.createHash('sha256').update(`admin-private-vault-ticket:${base}`).digest('hex');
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

async function cleanupStaleVaultChunks() {
  try {
    await fsp.mkdir(VAULT_CHUNK_ROOT, { recursive: true });
    const entries = await fsp.readdir(VAULT_CHUNK_ROOT, { withFileTypes: true });
    const now = Date.now();
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dirPath = path.join(VAULT_CHUNK_ROOT, entry.name);
      try {
        const stat = await fsp.stat(dirPath);
        if (now - stat.mtimeMs > SESSION_TTL_MS) {
          await fsp.rm(dirPath, { recursive: true, force: true });
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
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

function serializeVaultDoc(doc: any) {
  if (!doc) return null;
  return {
    id: doc.id,
    title: doc.title,
    description: doc.description || '',
    folder: VALID_FOLDERS.has(doc.folder) ? doc.folder : 'ADMINISTRATIVE',
    confidentiality: VALID_CONFIDENTIALITY.has(doc.confidentiality)
      ? doc.confidentiality
      : 'CONFIDENTIAL',
    referenceCode: doc.referenceCode || '',
    tags: doc.tags || '',
    fileName: doc.fileName,
    fileSize: Number(doc.fileSize || 0),
    fileType: inferMimeFromName(doc.fileName, doc.fileType),
    pageCount: doc.pageCount ? Number(doc.pageCount) : null,
    downloadCount: Number(doc.downloadCount || 0),
    uploadedBy: doc.uploadedBy
      ? {
          id: doc.uploadedBy.id,
          name: formatUserDisplayName(doc.uploadedBy),
          username: doc.uploadedBy.username || null,
          userId: doc.uploadedBy.userId || null,
        }
      : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export default factories.createCoreService('api::admin-private-document.admin-private-document' as any, ({ strapi }) => ({
  serializeDoc(doc: any) {
    return serializeVaultDoc(doc);
  },

  async listDocuments() {
    const rows = (await (strapi.entityService.findMany as any)(
      'api::admin-private-document.admin-private-document',
      {
        populate: ['uploadedBy'],
        sort: [{ createdAt: 'desc' }],
      }
    )) as any[];
    return (rows || []).map((r: any) => serializeVaultDoc(r));
  },

  async getVaultStats() {
    const rows = (await (strapi.entityService.findMany as any)(
      'api::admin-private-document.admin-private-document',
      {
        populate: ['uploadedBy'],
        sort: [{ createdAt: 'desc' }],
      }
    )) as any[];
    const docs = (rows || []).map((r: any) => serializeVaultDoc(r));
    const byFolder: Record<string, number> = {};
    let totalStorageBytes = 0;
    let totalDownloads = 0;
    let restrictedCount = 0;
    let confidentialCount = 0;

    for (const d of docs) {
      byFolder[d.folder] = (byFolder[d.folder] || 0) + 1;
      totalStorageBytes += Number(d.fileSize || 0);
      totalDownloads += Number(d.downloadCount || 0);
      if (d.confidentiality === 'RESTRICTED') restrictedCount++;
      else if (d.confidentiality === 'CONFIDENTIAL') confidentialCount++;
    }

    return {
      totalFiles: docs.length,
      totalStorageBytes,
      totalDownloads,
      restrictedCount,
      confidentialCount,
      activeFolders: Object.keys(byFolder).length,
      byFolder,
    };
  },

  async initUpload(
    user: any,
    payload: {
      fileName: string;
      fileSize: number;
      fileType?: string;
      totalChunks: number;
      chunkSize?: number;
    }
  ) {
    if (!user || user.schoolRole !== 'ADMIN') {
      const err: any = new Error('Forbidden: ADMIN role required');
      err.status = 403;
      throw err;
    }

    const fileName = sanitizeFileName(payload.fileName);
    const fileSize = Number(payload.fileSize);
    const totalChunks = Number(payload.totalChunks);
    const chunkSize = Number(payload.chunkSize || VAULT_CHUNK_SIZE);

    if (!fileName || !Number.isFinite(fileSize) || fileSize <= 0) {
      const err: any = new Error(IS_FRENCH ? 'Fichier invalide ou vide.' : 'Invalid or empty file.');
      err.status = 400;
      throw err;
    }
    if (fileSize > MAX_VAULT_FILE_SIZE) {
      const err: any = new Error(
        IS_FRENCH ? 'Le fichier dépasse la limite de 512 Mo.' : 'File exceeds the 512 MB limit.'
      );
      err.status = 413;
      throw err;
    }
    const ext = path.extname(fileName).toLowerCase();
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
      const err: any = new Error(
        IS_FRENCH ? `Format de fichier non autorisé (${ext}).` : `Unsupported file extension (${ext}).`
      );
      err.status = 400;
      throw err;
    }
    if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 2000) {
      const err: any = new Error('Invalid chunk count');
      err.status = 400;
      throw err;
    }

    cleanupStaleVaultChunks().catch(() => {});

    const uploadId = crypto.randomUUID();
    const sessionDir = path.join(VAULT_CHUNK_ROOT, uploadId);
    await fsp.mkdir(sessionDir, { recursive: true });

    const meta = {
      uploadId,
      userId: user.id,
      fileName,
      fileSize,
      fileType: inferMimeFromName(fileName, payload.fileType),
      totalChunks,
      chunkSize,
      createdAt: Date.now(),
    };
    await fsp.writeFile(path.join(sessionDir, 'meta.json'), JSON.stringify(meta), 'utf8');

    return { uploadId, chunkSize, maxFileSize: MAX_VAULT_FILE_SIZE };
  },

  async saveChunk(user: any, uploadId: string, chunkIndexRaw: any, rawChunkFile: any) {
    if (!user || user.schoolRole !== 'ADMIN') {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }
    if (!uploadId || !UUID_REGEX.test(uploadId)) {
      const err: any = new Error('Invalid upload session ID');
      err.status = 400;
      throw err;
    }

    const sessionDir = path.join(VAULT_CHUNK_ROOT, uploadId);
    let meta: any;
    try {
      meta = JSON.parse(await fsp.readFile(path.join(sessionDir, 'meta.json'), 'utf8'));
    } catch {
      const err: any = new Error(IS_FRENCH ? 'Session expirée ou introuvable.' : 'Upload session expired or not found.');
      err.status = 404;
      throw err;
    }

    if (meta.userId !== user.id) {
      const err: any = new Error('Forbidden');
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
      const err: any = new Error('Missing chunk payload');
      err.status = 400;
      throw err;
    }

    const destPath = path.join(sessionDir, `chunk_${String(chunkIndex).padStart(6, '0')}`);
    await moveFileSafely(srcPath, destPath);
    const stat = await fsp.stat(destPath);

    return { ok: true, uploadId, chunkIndex, receivedSize: stat.size };
  },

  async completeUpload(user: any, body: any) {
    if (!user || user.schoolRole !== 'ADMIN') {
      const err: any = new Error('Forbidden: ADMIN role required');
      err.status = 403;
      throw err;
    }
    const uploadId = String(body.uploadId || '');
    if (!UUID_REGEX.test(uploadId)) {
      const err: any = new Error('Invalid upload session ID');
      err.status = 400;
      throw err;
    }

    const title = String(body.title || '').trim();
    if (!title) {
      const err: any = new Error(IS_FRENCH ? 'Le titre du document est obligatoire.' : 'Document title is required.');
      err.status = 400;
      throw err;
    }

    const sessionDir = path.join(VAULT_CHUNK_ROOT, uploadId);
    let meta: any;
    try {
      meta = JSON.parse(await fsp.readFile(path.join(sessionDir, 'meta.json'), 'utf8'));
    } catch {
      const err: any = new Error(IS_FRENCH ? 'Session expirée ou introuvable.' : 'Upload session expired or not found.');
      err.status = 404;
      throw err;
    }

    if (meta.userId !== user.id) {
      const err: any = new Error('Forbidden');
      err.status = 403;
      throw err;
    }

    const vaultDir = getVaultStorageDir(strapi);
    await fsp.mkdir(vaultDir, { recursive: true });

    const ext = path.extname(meta.fileName || '').toLowerCase() || '.bin';
    const storedFileName = `${crypto.randomUUID()}${ext}`;
    const finalPath = path.join(vaultDir, storedFileName);

    try {
      const chunkPaths: string[] = [];
      for (let i = 0; i < meta.totalChunks; i++) {
        const p = path.join(sessionDir, `chunk_${String(i).padStart(6, '0')}`);
        try {
          await fsp.access(p, fs.constants.R_OK);
        } catch {
          const err: any = new Error(
            IS_FRENCH ? `Segment manquant (${i + 1}/${meta.totalChunks}).` : `Missing chunk (${i + 1}/${meta.totalChunks}).`
          );
          err.status = 400;
          throw err;
        }
        chunkPaths.push(p);
      }

      const writeStream = fs.createWriteStream(finalPath);
      try {
        for (const chunkPath of chunkPaths) {
          await appendStreamToWriteStream(chunkPath, writeStream);
        }
        await new Promise<void>((resolve, reject) => {
          writeStream.end(() => resolve());
          writeStream.on('error', reject);
        });
      } catch (e) {
        writeStream.destroy();
        await fsp.unlink(finalPath).catch(() => {});
        throw e;
      }

      const stat = await fsp.stat(finalPath);
      if (stat.size !== meta.fileSize) {
        await fsp.unlink(finalPath).catch(() => {});
        const err: any = new Error(
          IS_FRENCH ? 'Intégrité du fichier non conforme.' : 'File integrity size mismatch.'
        );
        err.status = 400;
        throw err;
      }

      const folder = VALID_FOLDERS.has(body.folder) ? body.folder : 'ADMINISTRATIVE';
      const confidentiality = VALID_CONFIDENTIALITY.has(body.confidentiality)
        ? body.confidentiality
        : 'CONFIDENTIAL';

      const created = await (strapi.entityService.create as any)(
        'api::admin-private-document.admin-private-document',
        {
          data: {
            title,
            description: String(body.description || '').trim(),
            folder,
            confidentiality,
            referenceCode: String(body.referenceCode || '').trim(),
            tags: String(body.tags || '').trim(),
            fileName: meta.fileName,
            storedFileName,
            fileSize: String(stat.size),
            fileType: meta.fileType,
            pageCount: body.pageCount && Number(body.pageCount) > 0 ? Math.round(Number(body.pageCount)) : null,
            downloadCount: 0,
            uploadedBy: user.id,
          },
          populate: ['uploadedBy'],
        }
      );

      return serializeVaultDoc(created);
    } finally {
      await fsp.rm(sessionDir, { recursive: true, force: true }).catch(() => {});
    }
  },

  async abortUpload(user: any, uploadId: string) {
    if (!user || user.schoolRole !== 'ADMIN') return { aborted: false };
    if (!uploadId || !UUID_REGEX.test(uploadId)) return { aborted: true };
    const sessionDir = path.join(VAULT_CHUNK_ROOT, uploadId);
    await fsp.rm(sessionDir, { recursive: true, force: true }).catch(() => {});
    return { aborted: true };
  },

  async updateDocument(id: number, body: any) {
    const existing = await strapi.entityService.findOne(
      'api::admin-private-document.admin-private-document' as any,
      id
    );
    if (!existing) {
      const err: any = new Error('Document not found');
      err.status = 404;
      throw err;
    }

    const data: any = {};
    if (body.title !== undefined) {
      const clean = String(body.title).trim();
      if (!clean) {
        const err: any = new Error(IS_FRENCH ? 'Le titre est obligatoire.' : 'Title is required.');
        err.status = 400;
        throw err;
      }
      data.title = clean;
    }
    if (body.description !== undefined) data.description = String(body.description || '').trim();
    if (body.folder !== undefined && VALID_FOLDERS.has(body.folder)) data.folder = body.folder;
    if (body.confidentiality !== undefined && VALID_CONFIDENTIALITY.has(body.confidentiality)) {
      data.confidentiality = body.confidentiality;
    }
    if (body.referenceCode !== undefined) data.referenceCode = String(body.referenceCode || '').trim();
    if (body.tags !== undefined) data.tags = String(body.tags || '').trim();
    if (body.pageCount !== undefined) {
      data.pageCount = body.pageCount && Number(body.pageCount) > 0 ? Math.round(Number(body.pageCount)) : null;
    }

    const updated = await (strapi.entityService.update as any)(
      'api::admin-private-document.admin-private-document',
      id,
      {
        data,
        populate: ['uploadedBy'],
      }
    );
    return serializeVaultDoc(updated);
  },

  async deleteDocument(id: number) {
    const existing = (await strapi.entityService.findOne(
      'api::admin-private-document.admin-private-document' as any,
      id
    )) as any;
    if (!existing) {
      const err: any = new Error('Document not found');
      err.status = 404;
      throw err;
    }

    await strapi.entityService.delete('api::admin-private-document.admin-private-document' as any, id);

    if (existing.storedFileName) {
      const vaultDir = getVaultStorageDir(strapi);
      const targetPath = path.resolve(vaultDir, path.basename(existing.storedFileName));
      if (targetPath.startsWith(vaultDir + path.sep)) {
        await fsp.unlink(targetPath).catch(() => {});
      }
    }
    return { deleted: true, id };
  },

  async createVaultTicket(user: any, id: number, inline = false) {
    if (!user || user.schoolRole !== 'ADMIN') {
      const err: any = new Error('Forbidden: ADMIN role required');
      err.status = 403;
      throw err;
    }
    const doc = (await (strapi.entityService.findOne as any)(
      'api::admin-private-document.admin-private-document',
      id,
      { populate: ['uploadedBy'] }
    )) as any;
    if (!doc) {
      const err: any = new Error('Document not found');
      err.status = 404;
      throw err;
    }

    let downloadCount = Number(doc.downloadCount || 0);
    if (!inline) {
      downloadCount += 1;
      await (strapi.entityService.update as any)(
        'api::admin-private-document.admin-private-document',
        id,
        { data: { downloadCount } }
      ).catch(() => {});
    }

    const exp = Date.now() + 5 * 60 * 1000;
    const mode = inline ? 'inline' : 'attachment';
    const payloadStr = `vault:${id}:${mode}:${exp}`;
    const sig = crypto.createHmac('sha256', getVaultSecret(strapi)).update(payloadStr).digest('hex');
    const ticket = Buffer.from(`${payloadStr}:${sig}`).toString('base64url');

    return {
      ticket,
      streamPath: `/api/admin/private-files/${id}/stream?ticket=${encodeURIComponent(ticket)}`,
      fileName: doc.fileName,
      fileType: inferMimeFromName(doc.fileName, doc.fileType),
      fileSize: Number(doc.fileSize || 0),
      downloadCount,
    };
  },

  async verifyVaultTicket(id: number, ticket: string) {
    if (!ticket) return null;
    try {
      const decoded = Buffer.from(ticket, 'base64url').toString('utf8');
      const parts = decoded.split(':');
      if (parts.length !== 5 || parts[0] !== 'vault') return null;
      const [, idStr, mode, expStr, sig] = parts;
      if (Number(idStr) !== Number(id)) return null;
      if (mode !== 'inline' && mode !== 'attachment') return null;
      if (Date.now() > Number(expStr)) return null;

      const expectedSig = crypto
        .createHmac('sha256', getVaultSecret(strapi))
        .update(`vault:${idStr}:${mode}:${expStr}`)
        .digest('hex');

      const sigBuf = Buffer.from(sig, 'hex');
      const expBuf = Buffer.from(expectedSig, 'hex');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }

      const doc = (await strapi.entityService.findOne(
        'api::admin-private-document.admin-private-document' as any,
        id
      )) as any;
      if (!doc || !doc.storedFileName) return null;

      const vaultDir = getVaultStorageDir(strapi);
      const filePath = path.resolve(vaultDir, path.basename(doc.storedFileName));
      if (!filePath.startsWith(vaultDir + path.sep)) return null;

      return { doc: serializeVaultDoc(doc), filePath, mode };
    } catch {
      return null;
    }
  },
}));
