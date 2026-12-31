// api/index.js
//
// Vercel serverless entry point for the Express app.
//
// @vercel/node treats an exported Express app as the request handler, so
// `module.exports = app` is enough — no extra wrapper is needed.
// The original request path is preserved (e.g. /api/auth/login), so the
// /api/* routes mounted in backend/server.js still match as-is.
//
// backend/server.js only calls app.listen() when run directly
// (require.main === module), so importing it here does NOT start a
// long-running server. Importing it does run its top-level connectDB()
// once per cold-started function instance (see APPLY.md, Vercel section,
// for the MongoDB connection limitation).

const app = require('../backend/server');

module.exports = app;
