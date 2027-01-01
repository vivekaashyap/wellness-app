// src/index.js
//
// Vercel Express entry point, at a path Vercel's Express detection looks for
// (src/index.js). Vercel detects Express when the entry file itself imports
// `express`, so the import below is explicit; the app itself is built in
// backend/server.js, which mounts all /api/* routes (including /api/health)
// and serves the vanilla frontend as static files. Vercel runs the whole
// app as one serverless function.

const express = require('express');
const app = require('../backend/server');

// Referenced so the import above is load-bearing for detection, not dead code.
void express;

module.exports = app;
