import './config.ts'

console.log('Environment variables loaded:')
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? 'SET' : 'NOT SET')
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SET' : 'NOT SET')
console.log('WEATHERAPI_KEY:', process.env.WEATHERAPI_KEY ? 'SET' : 'NOT SET')
console.log('GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? 'SET' : 'NOT SET')

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { weatherRouter } from './routes/weather.js'
import { chatRouter } from './routes/chat.js'
import { recommendationsRouter } from './routes/recommendations.js'
import { feedbackSummaryRouter, runFeedbackSummary } from './routes/feedbackSummary.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001

// Middleware
app.use(helmet())
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // Allow localhost origins for development
    if (origin.startsWith('http://localhost:')) return callback(null, true);

    // Allow GitHub Codespaces origins
    if (origin.includes('github.dev') || origin.includes('app.github.dev')) return callback(null, true);

    // Allow the specific GitHub Codespaces domain
    if (origin.includes('jubilant-disco-69w5xjpqv496f9q6')) return callback(null, true);

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}))
app.use(express.json())

// Routes
app.use('/api/weather', weatherRouter)
app.use('/api/chat', chatRouter)
app.use('/api/recommendations', recommendationsRouter)
app.use('/api/feedback-summary', feedbackSummaryRouter)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Something went wrong!' })
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API server running on port ${PORT}`)
  const runNow = async () => {
    try {
      await runFeedbackSummary(undefined, false)
      console.log('Daily feedback summary check complete')
    } catch (error) {
      console.error('Daily feedback summary failed:', error)
    }
  }
  runNow()
  setInterval(runNow, 24 * 60 * 60 * 1000)
})
