import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import { factories } from '@strapi/strapi';

const CHUNK_ROOT = path.join(os.tmpdir(), 'school-material-chunks');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_CATEGORIES = new Set([
  'TEXTBOOK',
  'SYLLABUS',
  'STUDY_GUIDE',
  'ADMISSION',
  'REGULATION',
  'FORM',
  'BROCHURE',
  'OTHER',
]);

const VALID_LEVELS = new Set([
  'ALL_LEVELS',
  'PRESCHOOL',
  'ELEMENTARY',
  'MIDDLE_SCHOOL',
  'HIGH_SCHOOL',
]);

function appendStreamToWriteStream(srcPath: string, destStream: fs.WriteStream): Promise<void> {
  return new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(srcPath);
    readStream.on('error', reject);
    readStream.on('end', resolve);
    readStream.pipe(destStream, { end: false });
  });
}

async function assembleAndUploadFromChunkSession(strapi: any, user: any, uploadId: string, caption: string) {
  if (!UUID_REGEX.test(uploadId)) {
    const err: any = new Error('Invalid upload session ID');
    err.status = 400;
    throw err;
  }

  const sessionDir = path.join(CHUNK_ROOT, uploadId);
  let meta: any;
  try {
    meta = JSON.parse(await fsp.readFile(path.join(sessionDir, 'meta.json'), 'utf8'));
  } catch {
    const err: any = new Error('Upload session expired or not found');
    err.status = 404;
    throw err;
  }

  if (meta.userId !== user.id) {
    const err: any = new Error('Forbidden');
    err.status = 403;
    throw err;
  }

  try {
    const chunkPaths: string[] = [];
    for (let i = 0; i < meta.totalChunks; i++) {
      const p = path.join(sessionDir, `chunk_${String(i).padStart(6, '0')}`);
      await fsp.access(p, fs.constants.R_OK);
      chunkPaths.push(p);
    }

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
    } catch (e) {
      writeStream.destroy();
      throw e;
    }

    const stat = await fsp.stat(assembledPath);
    if (stat.size !== meta.fileSize) {
      const err: any = new Error('File integrity size mismatch');
      err.status = 400;
      throw err;
    }

    const uploadedFiles = await strapi.plugin('upload').service('upload').upload({
      data: { fileInfo: { name: meta.fileName, caption } },
      files: {
        originalFilename: meta.fileName,
        mimetype: meta.fileType || 'application/octet-stream',
        size: stat.size,
        filepath: assembledPath,
      },
    });
    const uploadedFile = Array.isArray(uploadedFiles) ? uploadedFiles[0] : uploadedFiles;
    if (!uploadedFile?.id) {
      const err: any = new Error('Failed to persist file to Strapi Media Library');
      err.status = 500;
      throw err;
    }
    return uploadedFile;
  } finally {
    await fsp.rm(sessionDir, { recursive: true, force: true }).catch(() => {});
  }
}

export default factories.createCoreController('api::academic-resource.academic-resource', ({ strapi }) => ({
  async listPublicAcademic(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');

    const [resources, calendars] = await Promise.all([
      (strapi.documents as any)('api::academic-resource.academic-resource').findMany({
        status: 'published',
        populate: ['file'],
        sort: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      (strapi.documents as any)('api::school-calendar.school-calendar').findMany({
        status: 'published',
        populate: ['file'],
        sort: [{ createdAt: 'desc' }],
      }),
    ]);

    ctx.body = {
      resources: (resources || []).map((r: any) => ({
        id: r.id,
        documentId: r.documentId,
        name: r.name || '',
        description: r.description || '',
        category: r.category || 'STUDY_GUIDE',
        level: r.level || 'ALL_LEVELS',
        academicYear: r.academicYear || '',
        pageCount: r.pageCount || null,
        sortOrder: r.sortOrder ?? 0,
        fileUrl: r.file?.url || '',
        fileName: r.file?.name || r.name || '',
        fileSize: r.file?.size ? Math.round(Number(r.file.size) * 1024) : 0,
        fileMime: r.file?.mime || '',
        createdAt: r.createdAt,
      })),
      calendars: (calendars || []).map((c: any) => ({
        id: c.id,
        documentId: c.documentId,
        year: c.year || '',
        label: c.label || '',
        level: c.level || 'ALL_LEVELS',
        description: c.description || '',
        fileUrl: c.file?.url || '',
        fileName: c.file?.name || c.label || '',
        fileSize: c.file?.size ? Math.round(Number(c.file.size) * 1024) : 0,
        fileMime: c.file?.mime || '',
        createdAt: c.createdAt,
      })),
    };
  },

  async completeResourceUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');

    try {
      const body = ctx.request.body || {};
      const name = String(body.name || '').trim();
      if (!name) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Resource name is required' } };
        return;
      }

      const uploadedFile = await assembleAndUploadFromChunkSession(
        strapi,
        user,
        String(body.uploadId || ''),
        name
      );

      const created = await (strapi.documents as any)('api::academic-resource.academic-resource').create({
        data: {
          name,
          description: String(body.description || '').trim(),
          category: VALID_CATEGORIES.has(body.category) ? body.category : 'STUDY_GUIDE',
          level: VALID_LEVELS.has(body.level) ? body.level : 'ALL_LEVELS',
          academicYear: String(body.academicYear || '').trim(),
          pageCount: body.pageCount && Number(body.pageCount) > 0 ? Math.round(Number(body.pageCount)) : null,
          sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
          file: uploadedFile.id,
        },
        status: 'published',
        populate: ['file'],
      });

      ctx.body = created;
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message || 'Upload failed' } };
    }
  },

  async completeCalendarUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');

    try {
      const body = ctx.request.body || {};
      const year = String(body.year || '').trim();
      const label = String(body.label || '').trim();
      if (!year || !label) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Year and label are required' } };
        return;
      }

      const uploadedFile = await assembleAndUploadFromChunkSession(
        strapi,
        user,
        String(body.uploadId || ''),
        label
      );

      const created = await (strapi.documents as any)('api::school-calendar.school-calendar').create({
        data: {
          year,
          label,
          level: VALID_LEVELS.has(body.level) ? body.level : 'ALL_LEVELS',
          description: String(body.description || '').trim(),
          file: uploadedFile.id,
        },
        status: 'published',
        populate: ['file'],
      });

      ctx.body = created;
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message || 'Upload failed' } };
    }
  },

  async deletePublicResource(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    const documentId = String(ctx.params.documentId || '');
    if (!documentId) return ctx.badRequest('Missing documentId');

    const existing = await (strapi.documents as any)('api::academic-resource.academic-resource').findOne({
      documentId,
      populate: ['file'],
    });
    await (strapi.documents as any)('api::academic-resource.academic-resource').delete({ documentId });
    if (existing?.file?.id) {
      await strapi.plugin('upload').service('upload').remove(existing.file).catch(() => {});
    }
    ctx.body = { deleted: true };
  },

  async deletePublicCalendar(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    const documentId = String(ctx.params.documentId || '');
    if (!documentId) return ctx.badRequest('Missing documentId');

    const existing = await (strapi.documents as any)('api::school-calendar.school-calendar').findOne({
      documentId,
      populate: ['file'],
    });
    await (strapi.documents as any)('api::school-calendar.school-calendar').delete({ documentId });
    if (existing?.file?.id) {
      await strapi.plugin('upload').service('upload').remove(existing.file).catch(() => {});
    }
    ctx.body = { deleted: true };
  },
}));
