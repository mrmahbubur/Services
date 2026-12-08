import express, { Express, NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';

const STATIC_ASSET_EXT_REGEX =
  /\.(js|mjs|css|png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|eot|map|json|xml|txt)$/i;

export function isMissingStaticAssetPath(reqPath: string): boolean {
  const lower = reqPath.toLowerCase();
  if (lower.startsWith('/assets/') || lower.startsWith('/brand/')) {
    return true;
  }
  return STATIC_ASSET_EXT_REGEX.test(lower);
}

function isReadableFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function sendFileSafely(res: Response, filePath: string, missingStatus = 404, missingMessage = 'Document not found') {
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'ENOTDIR') {
        res.status(missingStatus).send(missingMessage);
      } else {
        res.status(500).send('Unable to serve requested document');
      }
    }
  });
}

/**
 * Serves pre-rendered static documents from `dist/` without 301 trailing-slash
 * redirects, rejects malformed/null-byte paths and missing static asset extensions
 * cleanly, and falls back to `dist/index.html` for client-side deep links.
 */
export function installProductionStaticRouting(app: Express, distPath: string) {
  const resolvedDist = path.resolve(distPath);
  const spaEntryPath = path.join(resolvedDist, 'index.html');

  // Guard before express.static and app.get('*') so malformed %-encodings never trigger Express URIError stack traces
  app.use((req: Request, res: Response, next: NextFunction) => {
    let decodedPath = req.path;
    try {
      decodedPath = decodeURIComponent(req.path);
    } catch {
      return res.status(400).send('Malformed request path');
    }
    if (decodedPath.includes('\0')) {
      return res.status(400).send('Malformed request path');
    }
    return next();
  });

  app.use(express.static(resolvedDist, { redirect: false }));

  app.get('*', (req: Request, res: Response) => {
    const decodedPath = decodeURIComponent(req.path);

    if (isMissingStaticAssetPath(decodedPath)) {
      return res.status(404).send('Static asset not found');
    }

    const normalizedPath = decodedPath.replace(/^\/+|\/+$/g, '');
    if (normalizedPath) {
      const routeHtmlPath = path.resolve(resolvedDist, normalizedPath, 'index.html');
      if (
        routeHtmlPath.startsWith(resolvedDist + path.sep) &&
        isReadableFile(routeHtmlPath)
      ) {
        return sendFileSafely(res, routeHtmlPath);
      }
    }

    if (!isReadableFile(spaEntryPath)) {
      return res.status(503).send('Application bundle not built yet.');
    }
    return sendFileSafely(res, spaEntryPath, 503, 'Application bundle not built yet.');
  });
}
