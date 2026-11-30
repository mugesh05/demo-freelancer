// Existing imports
import express from 'express'
import helmet from 'helmet'
import { authLimiter } from './middleware/rateLimiter.js'
import cors from 'cors'
import csurf from 'csurf'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { initDatabase, uploadsDir } from './db.js'
import authRoutes from './routes/auth.js'
import marketplaceRoutes from './routes/marketplace.js'
import projectRoutes from './routes/projects.js'
import workspaceRoutes from './routes/workspace.js'
import adminRoutes from './routes/admin.js'
import { attachSocketIO } from './socketHandler.js';
import ticketsRoutes from './routes/tickets.js';;
import gigExtrasRoutes from './routes/gig_extras.js';
import milestonesRoutes from './routes/milestones.js';
import favoritesRoutes from './routes/favorites.js';

// Existing code continues...

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')

initDatabase()

const app = express()
app.set('trust proxy', 1)

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}))
app.use(express.json({ limit: '2mb' }))

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication requests, please try again shortly.' },
})

app.use('/uploads', express.static(uploadsDir))
// Enable CORS for frontend origin
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }))

// Apply CSRF protection to state‑changing routes (except API endpoints that already handle their own tokens)
app.use(csurf({ cookie: true }))

// Rate limiting for auth routes (already defined as authLimiter)
app.use('/api/auth', authLimiter, authRoutes)
app.use('/api', marketplaceRoutes)
app.use('/api', paymentsRoutes)
app.use('/api', projectRoutes)
app.use('/api', workspaceRoutes);
app.use('/api/offers', offersRoutes);
app.use('/api/admin', adminRoutes)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'skillrora-api' })
})

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' })
})

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' })
})

const PORT = Number(process.env.PORT) || 5000
app.listen(PORT, () => {
  console.log(`Skillrora server running on http://localhost:${PORT}`)
})
