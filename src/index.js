// src/index.js
//
// Vercel Express entry point, at a path Vercel's Express detection looks for
// (src/index.js). It re-exports the Express app from backend/server.js, which
// already mounts all /api/* routes (including /api/health) and serves the
// vanilla frontend as static files. Vercel runs the whole app as one
// serverless function, so no vercel.json rewrites are needed.

const app = require('../backend/server');

module.exports = app;
