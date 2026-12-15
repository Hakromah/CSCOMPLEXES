import fs from 'fs';
import path from 'path';
import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::learning-material.learning-material', ({ strapi }) => ({
  async initUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || !['ADMIN', 'TEACHER'].includes(user.schoolRole)) {
      return ctx.forbidden('Only admins and teachers can upload materials');
    }
    try {
      const service = strapi.service('api::learning-material.learning-material') as any;
      ctx.body = await service.initChunkedUpload(user, ctx.request.body || {});
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async uploadChunk(ctx: any) {
    const user = ctx.state.user;
    if (!user || !['ADMIN', 'TEACHER'].includes(user.schoolRole)) {
      return ctx.forbidden('Only admins and teachers can upload materials');
    }
    try {
      const service = strapi.service('api::learning-material.learning-material') as any;
      const { uploadId, chunkIndex } = ctx.request.body || {};
      const chunkFile = ctx.request.files?.chunk || ctx.request.files?.file;
      ctx.body = await service.saveUploadChunk(user, uploadId, chunkIndex, chunkFile);
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async completeUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || !['ADMIN', 'TEACHER'].includes(user.schoolRole)) {
      return ctx.forbidden('Only admins and teachers can upload materials');
    }
    try {
      const service = strapi.service('api::learning-material.learning-material') as any;
      ctx.body = await service.completeChunkedUpload(user, ctx.request.body || {});
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async abortUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || !['ADMIN', 'TEACHER'].includes(user.schoolRole)) {
      return ctx.forbidden('Forbidden');
    }
    const service = strapi.service('api::learning-material.learning-material') as any;
    ctx.body = await service.abortChunkedUpload(user, ctx.request.body?.uploadId);
  },

  async createDownloadTicket(ctx: any) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized('Authentication required');
    try {
      const service = strapi.service('api::learning-material.learning-material') as any;
      const inline = ctx.query?.inline === '1' || ctx.query?.inline === 'true' || ctx.request.body?.inline === true;
      ctx.body = await service.createDownloadTicket(user, Number(ctx.params.id), inline);
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async streamFile(ctx: any) {
    const materialId = Number(ctx.params.id);
    const ticket = String(ctx.query?.ticket || '');
    const service = strapi.service('api::learning-material.learning-material') as any;

    const verified = await service.verifyDownloadTicket(materialId, ticket);
    if (!verified) {
      ctx.status = 403;
      ctx.body = { error: { message: 'Invalid or expired download link' } };
      return;
    }

    const { material, mode } = verified;
    const fileUrl = material.fileUrl;
    if (!fileUrl) {
      ctx.status = 404;
      ctx.body = { error: { message: 'File not found' } };
      return;
    }

    // Remote provider (e.g. Cloudinary / S3): redirect cleanly
    if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
      ctx.redirect(fileUrl);
      return;
    }

    // Local Strapi upload provider: stream directly from public/uploads with HTTP Range support
    const publicDir = path.resolve(strapi.dirs.static.public);
    const relativeUrl = fileUrl.replace(/^\/+/, '');
    const resolvedPath = path.resolve(publicDir, relativeUrl);

    // Prevent path traversal
    if (!resolvedPath.startsWith(publicDir + path.sep) && resolvedPath !== publicDir) {
      ctx.status = 403;
      ctx.body = { error: { message: 'Invalid file path' } };
      return;
    }

    if (!fs.existsSync(resolvedPath)) {
      ctx.status = 404;
      ctx.body = { error: { message: 'Physical file missing on server' } };
      return;
    }

    const stat = fs.statSync(resolvedPath);
    const totalSize = stat.size;
    const safeName = String(material.fileName || path.basename(resolvedPath)).replace(/["\r\n]/g, '_');
    const encodedName = encodeURIComponent(safeName);

    ctx.remove('X-Frame-Options');
    ctx.set(
      'Content-Security-Policy',
      "frame-ancestors 'self' https://2cscomplexes.com https://www.2cscomplexes.com http://localhost:3000 http://127.0.0.1:3000 http://localhost:3001 http://127.0.0.1:3001"
    );
    ctx.set('Content-Type', material.fileType || 'application/octet-stream');
    ctx.set('Accept-Ranges', 'bytes');
    ctx.set(
      'Content-Disposition',
      `${mode}; filename="${safeName.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encodedName}`
    );
    ctx.set('Cache-Control', 'private, max-age=300');

    const range = ctx.request.headers.range;
    if (range && mode === 'inline') {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;
        if (start <= end && start < totalSize) {
          ctx.status = 206;
          ctx.set('Content-Range', `bytes ${start}-${end}/${totalSize}`);
          ctx.set('Content-Length', String(end - start + 1));
          ctx.body = fs.createReadStream(resolvedPath, { start, end });
          return;
        }
      }
    }

    ctx.set('Content-Length', String(totalSize));
    ctx.body = fs.createReadStream(resolvedPath);
  },
}));
