// Serviço de escrita, separado do site público (que continua somente leitura).
// O token vem do app Android; o Cloud Run precisa aceitar chamadas anônimas na
// camada IAM porque um token estático não é um Google ID token — a checagem é
// feita aqui, antes de qualquer escrita.
import express from 'express'
import { Datastore } from '@google-cloud/datastore'
import { battleFileName, upsert } from './scripts/battle-store.mjs'

const datastore = new Datastore()
const app = express()

// Express 4 não captura rejeição de handler async; sem isso o request trava.
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next)

app.use(express.json({ limit: '1mb' }))

app.post(
  '/api/battles',
  wrap(async (req, res) => {
    const token = process.env.BATTLE_UPLOAD_TOKEN
    if (!token || req.get('authorization') !== `Bearer ${token}`) {
      return res.status(401).json({ ok: false, error: 'unauthorized' })
    }
    let name
    try {
      name = battleFileName(req.body)
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message })
    }
    await upsert(datastore, name, `${JSON.stringify(req.body, null, 4)}\n`)
    res.json({ ok: true, file: name })
  }),
)

app.get('/healthz', (_req, res) => res.json({ ok: true }))

app.use((err, _req, res, _next) => {
  const status = err.type === 'entity.too.large' ? 413 : 500
  res.status(status).json({ ok: false, error: err.message })
})

const port = Number(process.env.PORT) || 8080
app.listen(port, () => console.log(`logbattle-upload ouvindo :${port}`))
