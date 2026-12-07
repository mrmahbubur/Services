import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, applicationDefault, cert, getApps, getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { installMrsCore, FirestoreStore, FileStore } from './server/mrs-core/index.js';
import { createGeminiClient } from './server/mrs-core/ai/client.js';
import { parseServiceAccountJson } from './server/mrs-core/utils/dataUri.js';
import { getServerConfig, resolveTrustedRequestHost } from './server/mrs-core/config.js';

dotenv.config();

const serverConfig = getServerConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai: GoogleGenAI | null = createGeminiClient(serverConfig.geminiApiKey);

function getOrInitializeFirebaseApp(credential: any, projectId: string) {
  return getApps().length
    ? getApp()
    : initializeApp({
        credential,
        projectId,
      });
}

let db: any = null;
let firebaseProjectId = '';
let firebaseDbId = '';
try {
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    firebaseProjectId = firebaseConfig.projectId || '';
    firebaseDbId = firebaseConfig.firestoreDatabaseId || '';
  }

  const hasValidProject =
    Boolean(firebaseProjectId) && firebaseProjectId !== 'remixed-project-id';
  const serviceAccount = serverConfig.firebaseServiceAccount;
  const isGcpRuntime = serverConfig.isGcpRuntime;

  if (serviceAccount) {
    const parsedAccount = parseServiceAccountJson(serviceAccount);
    const projectId =
      parsedAccount.project_id || (hasValidProject ? firebaseProjectId : '');
    if (projectId && projectId !== 'remixed-project-id') {
      const firebaseApp = getOrInitializeFirebaseApp(cert(parsedAccount), projectId);
      db =
        firebaseDbId && firebaseDbId !== '(default)'
          ? getFirestore(firebaseApp, firebaseDbId)
          : getFirestore(firebaseApp);
      firebaseProjectId = projectId;
    }
  } else if (isGcpRuntime && hasValidProject) {
    const firebaseApp = getOrInitializeFirebaseApp(applicationDefault(), firebaseProjectId);
    db =
      firebaseDbId && firebaseDbId !== '(default)'
        ? getFirestore(firebaseApp, firebaseDbId)
        : getFirestore(firebaseApp);
  } else {
    console.info(
      '[M R S Store] FIREBASE_SERVICE_ACCOUNT not set on external host; starting with durable local store (.mrs-data/store.json).'
    );
  }
} catch (e) {
  console.warn('Firebase admin initialization notice (using durable local store):', e);
}

const app = express();
app.disable('x-powered-by');

const store = db
  ? new FirestoreStore(db, { projectId: firebaseProjectId, databaseId: firebaseDbId })
  : new FileStore();

const PORT = serverConfig.port;
const HOST = serverConfig.host;

async function startServer() {
  if (store instanceof FirestoreStore) {
    await store.init();
  }

  if (serverConfig.isProduction) {
    app.use((req, res, next) => {
      const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
      const host = resolveTrustedRequestHost(req.headers);
      const isLoopback = /^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host);
      const isHealthProbe =
        req.path === '/api/health/readiness' || req.path === '/api/health/liveness';
      if (proto === 'http' && host && !isLoopback && !isHealthProbe) {
        return res.redirect(301, `https://${host}${req.originalUrl}`);
      }
      next();
    });
  }

  installMrsCore(app, {
    store,
    ai,
  });

  if (!serverConfig.isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API route not found' });
    });
    app.use(express.static(distPath, { redirect: false }));
    app.get('*', (req, res) => {
      const normalizedPath = req.path.replace(/^\/+|\/+$/g, '');
      if (normalizedPath) {
        const routeHtmlPath = path.resolve(distPath, normalizedPath, 'index.html');
        if (
          routeHtmlPath.startsWith(distPath + path.sep) &&
          fs.existsSync(routeHtmlPath)
        ) {
          return res.sendFile(routeHtmlPath);
        }
      }
      return res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`M R S platform server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
