import fs from 'fs';
import path from 'path';
import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::admin-private-document.admin-private-document' as any, ({ strapi }) => ({
  async list(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    const service = strapi.service('api::admin-private-document.admin-private-document') as any;
    ctx.body = await service.listDocuments();
  },

  async stats(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    const service = strapi.service('api::admin-private-document.admin-private-document') as any;
    ctx.body = await service.getVaultStats();
  },

  async initUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      ctx.body = await service.initUpload(user, ctx.request.body || {});
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async uploadChunk(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      const { uploadId, chunkIndex } = ctx.request.body || {};
      const chunkFile = ctx.request.files?.chunk || ctx.request.files?.file;
      ctx.body = await service.saveChunk(user, uploadId, chunkIndex, chunkFile);
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async completeUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      ctx.body = await service.completeUpload(user, ctx.request.body || {});
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async abortUpload(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    const service = strapi.service('api::admin-private-document.admin-private-document') as any;
    ctx.body = await service.abortUpload(user, ctx.request.body?.uploadId);
  },

  async updateDoc(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      ctx.body = await service.updateDocument(Number(ctx.params.id), ctx.request.body || {});
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async deleteDoc(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      ctx.body = await service.deleteDocument(Number(ctx.params.id));
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async createTicket(ctx: any) {
    const user = ctx.state.user;
    if (!user || user.schoolRole !== 'ADMIN') return ctx.forbidden('ADMIN role required');
    try {
      const service = strapi.service('api::admin-private-document.admin-private-document') as any;
      const inline = ctx.query?.inline === '1' || ctx.query?.inline === 'true' || ctx.request.body?.inline === true;
      ctx.body = await service.createVaultTicket(user, Number(ctx.params.id), inline);
    } catch (err: any) {
      ctx.status = err.status || 400;
      ctx.body = { error: { message: err.message } };
    }
  },

  async streamFile(ctx: any) {
    const id = Number(ctx.params.id);
    const ticket = String(ctx.query?.ticket || '');
    const service = strapi.service('api::admin-private-document.admin-private-document') as any;

    const verified = await service.verifyVaultTicket(id, ticket);
    if (!verified) {
      ctx.status = 403;
      ctx.body = { error: { message: 'Invalid or expired private vault link' } };
      return;
    }

    const { doc, filePath, mode } = verified;
    if (!fs.existsSync(filePath)) {
      ctx.status = 404;
      ctx.body = { error: { message: 'Private file missing on server' } };
      return;
    }

    const stat = fs.statSync(filePath);
    const totalSize = stat.size;
    const safeName = String(doc.fileName || path.basename(filePath)).replace(/["\r\n]/g, '_');
    const encodedName = encodeURIComponent(safeName);

    ctx.remove('X-Frame-Options');
    ctx.set(
      'Content-Security-Policy',
      "frame-ancestors 'self' https://2cscomplexes.com https://www.2cscomplexes.com http://localhost:3000 http://127.0.0.1:3000 http://localhost:3001 http://127.0.0.1:3001"
    );
    ctx.set('Content-Type', doc.fileType || 'application/octet-stream');
    ctx.set('Accept-Ranges', 'bytes');
    ctx.set(
      'Content-Disposition',
      `${mode}; filename="${safeName.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encodedName}`
    );
    ctx.set('Cache-Control', 'no-store, private');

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
          ctx.body = fs.createReadStream(filePath, { start, end });
          return;
        }
      }
    }

    ctx.set('Content-Length', String(totalSize));
    ctx.body = fs.createReadStream(filePath);
  },
}));
