export default {
  routes: [
    // Resilient chunked large-file upload pipeline (up to 512 MB)
    { method: 'POST', path: '/materials/upload/init',          handler: 'learning-material.initUpload' },
    { method: 'POST', path: '/materials/upload/chunk',         handler: 'learning-material.uploadChunk' },
    { method: 'POST', path: '/materials/upload/complete',      handler: 'learning-material.completeUpload' },
    { method: 'POST', path: '/materials/upload/abort',         handler: 'learning-material.abortUpload' },

    // Secure download tracking + streaming (with Range support for large 100+ page PDFs)
    { method: 'POST', path: '/materials/:id/download-ticket',  handler: 'learning-material.createDownloadTicket' },
    { method: 'GET',  path: '/materials/:id/stream',           handler: 'learning-material.streamFile', config: { auth: false } },
  ],
};
