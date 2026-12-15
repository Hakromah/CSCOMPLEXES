export default {
  routes: [
    { method: 'GET',    path: '/admin/private-files',                 handler: 'admin-private-document.list' },
    { method: 'GET',    path: '/admin/private-files/stats',           handler: 'admin-private-document.stats' },
    { method: 'POST',   path: '/admin/private-files/upload/init',     handler: 'admin-private-document.initUpload' },
    { method: 'POST',   path: '/admin/private-files/upload/chunk',    handler: 'admin-private-document.uploadChunk' },
    { method: 'POST',   path: '/admin/private-files/upload/complete', handler: 'admin-private-document.completeUpload' },
    { method: 'POST',   path: '/admin/private-files/upload/abort',    handler: 'admin-private-document.abortUpload' },
    { method: 'PUT',    path: '/admin/private-files/:id',             handler: 'admin-private-document.updateDoc' },
    { method: 'DELETE', path: '/admin/private-files/:id',             handler: 'admin-private-document.deleteDoc' },
    { method: 'POST',   path: '/admin/private-files/:id/ticket',      handler: 'admin-private-document.createTicket' },
    { method: 'GET',    path: '/admin/private-files/:id/stream',      handler: 'admin-private-document.streamFile', config: { auth: false } },
  ],
};
