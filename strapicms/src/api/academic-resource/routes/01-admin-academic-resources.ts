export default {
  routes: [
    { method: 'GET',    path: '/admin/public-academic',                        handler: 'academic-resource.listPublicAcademic' },
    { method: 'POST',   path: '/admin/public-academic/complete-resource',      handler: 'academic-resource.completeResourceUpload' },
    { method: 'POST',   path: '/admin/public-academic/complete-calendar',      handler: 'academic-resource.completeCalendarUpload' },
    { method: 'DELETE', path: '/admin/public-academic/resource/:documentId',   handler: 'academic-resource.deletePublicResource' },
    { method: 'DELETE', path: '/admin/public-academic/calendar/:documentId',   handler: 'academic-resource.deletePublicCalendar' },
  ],
};
