import express, { Express, Request, Response } from 'express';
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

/**
 * Serves pre-rendered static documents from `dist/` without 301 trailing-slash
 * redirects, rejects missing static asset extensions with 404, and falls back
 * to `dist/index.html` for all dynamic client-side React Router deep links.
 */
export function installProductionStaticRouting(app: Express, distPath: string) {
  const resolvedDist = path.resolve(distPath);
  const spaEntryPath = path.join(resolvedDist, 'index.html');

  app.use(express.static(resolvedDist, { redirect: false }));

  app.get('*', (req: Request, res: Response) => {
    let decodedPath = req.path;
    try {
      decodedPath = decodeURIComponent(req.path);
    } catch {
      return res.status(400).send('Malformed request path');
    }

    if (isMissingStaticAssetPath(decodedPath)) {
      return res.status(404).send('Static asset not found');
    }

    const normalizedPath = decodedPath.replace(/^\/+|\/+$/g, '');
    if (normalizedPath) {
      const routeHtmlPath = path.resolve(resolvedDist, normalizedPath, 'index.html');
      if (
        routeHtmlPath.startsWith(resolvedDist + path.sep) &&
        fs.existsSync(routeHtmlPath)
      ) {
        return res.sendFile(routeHtmlPath);
      }
    }

    if (!fs.existsSync(spaEntryPath)) {
      return res.status(503).send('Application bundle not built yet.');
    }
    return res.sendFile(spaEntryPath);
  });
}
