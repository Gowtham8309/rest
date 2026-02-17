import { Router } from 'express'
import { createClient } from '@supabase/supabase-js'

const router = Router()

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const GROQ_API_KEY = process.env.GROQ_API_KEY

const groqConfigured = !!GROQ_API_KEY

let supabase: any = null
if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
}

async function getGroqSummary(prompt: string) {
  if (!groqConfigured) return null
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: 'You summarize restaurant feedback for managers in 4-6 short bullets. Be concise and actionable.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
      max_tokens: 300,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Groq API error: ${response.status} ${errorText}`)
  }
  const data = await response.json()
  return data?.choices?.[0]?.message?.content || null
}

function toDateStringUTC(date: Date) {
  return date.toISOString().slice(0, 10)
}

async function runFeedbackSummary(summaryDate?: string, force = false) {
  if (!supabase) throw new Error('Supabase not configured')

  const dateStr = summaryDate || toDateStringUTC(new Date())

  if (!force) {
    const { data: existing } = await supabase
      .from('feedback_summaries')
      .select('id')
      .eq('summary_date', dateStr)
      .maybeSingle()
    if (existing) return { skipped: true, date: dateStr }
  }

  const start = new Date(`${dateStr}T00:00:00.000Z`)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)

  const { data: feedback } = await supabase
    .from('customer_feedback')
    .select('*')
    .gte('created_at', start.toISOString())
    .lt('created_at', end.toISOString())

  const total = feedback?.length || 0
  const avg = (key: string) => {
    const values = (feedback || []).map((f: any) => Number(f[key] || 0)).filter((v) => v > 0)
    if (!values.length) return null
    return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2))
  }

  const avgFood = avg('food_quality_rating')
  const avgService = avg('service_rating')
  const avgDelivery = avg('delivery_rating')
  const avgAmbience = avg('ambience_rating')

  const messages = (feedback || [])
    .map((f: any, idx: number) => {
      const parts = []
      if (f.message) parts.push(`"${f.message}"`)
      if (f.food_quality_rating) parts.push(`Food ${f.food_quality_rating}/5`)
      if (f.service_rating) parts.push(`Service ${f.service_rating}/5`)
      if (f.delivery_rating) parts.push(`Delivery ${f.delivery_rating}/5`)
      if (f.ambience_rating) parts.push(`Ambience ${f.ambience_rating}/5`)
      return `${idx + 1}. ${parts.join(' | ')}`
    })
    .join('\n')

  const summaryPrompt = total
    ? `Summarize today's customer feedback. Total entries: ${total}.
Average ratings: Food ${avgFood ?? 'N/A'}, Service ${avgService ?? 'N/A'}, Delivery ${avgDelivery ?? 'N/A'}, Ambience ${avgAmbience ?? 'N/A'}.
Feedback entries:
${messages}`
    : 'No feedback was submitted today. Provide a short note to the manager.'

  let summaryText = total
    ? `Summary not available. Total feedback: ${total}.`
    : 'No feedback submitted today.'

  if (groqConfigured) {
    try {
      const response = await getGroqSummary(summaryPrompt)
      if (response) summaryText = response.trim()
    } catch (error: any) {
      console.error('Groq summary error:', error?.message)
    }
  }

  const { data, error } = await supabase
    .from('feedback_summaries')
    .upsert({
      summary_date: dateStr,
      summary_text: summaryText,
      total_feedback: total,
      avg_food_quality: avgFood,
      avg_service: avgService,
      avg_delivery: avgDelivery,
      avg_ambience: avgAmbience,
    })
    .select()
    .single()

  if (error) throw error
  return { skipped: false, date: dateStr, summary: data }
}

router.post('/run', async (req, res) => {
  try {
    const { date, force } = req.body || {}
    const result = await runFeedbackSummary(date, Boolean(force))
    res.json(result)
  } catch (error: any) {
    console.error('Feedback summary error:', error)
    res.status(500).json({ error: 'Failed to generate feedback summary' })
  }
})

router.get('/latest', async (_req, res) => {
  try {
    if (!supabase) throw new Error('Supabase not configured')
    const { data, error } = await supabase
      .from('feedback_summaries')
      .select('*')
      .order('summary_date', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    res.json({ summary: data || null })
  } catch (error: any) {
    console.error('Feedback summary error:', error)
    res.status(500).json({ error: 'Failed to fetch latest feedback summary' })
  }
})

export { router as feedbackSummaryRouter, runFeedbackSummary }
