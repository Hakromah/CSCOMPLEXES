import type { Core } from '@strapi/strapi';

const config: Core.Config.Middlewares = [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      frameguard: false,
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'frame-ancestors': [
            "'self'",
            'https://2cscomplexes.com',
            'https://www.2cscomplexes.com',
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost:3001',
            'http://127.0.0.1:3001',
            'http://192.168.1.137:3001',
          ],
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      origin: [
        'https://2cscomplexes.com',
        'https://www.2cscomplexes.com',
        'https://api.2cscomplexes.com',
        'http://localhost:3000',      // <-- ADD THIS (Your Next.js local dev default)
        'http://127.0.0.1:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3001',
        'http://192.168.1.137:3001',
      ],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
      headers: ['Content-Type', 'Authorization', 'Origin', 'Accept', 'X-Requested-With'],
      keepHeaderOnError: true,
      credentials: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      formLimit: '512mb',
      jsonLimit: '512mb',
      textLimit: '512mb',
      formidable: {
        maxFileSize: 512 * 1024 * 1024, // 512 MB for large 100+ page school materials
      },
    },
  },
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  'global::cookie-to-bearer',
  'global::auth-cookie',
];

export default config;
