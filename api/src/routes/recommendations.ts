import { Router } from 'express'
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'

const router = Router()

const RecommendationsQuerySchema = z.object({
  city: z.string().optional(),
  fresh: z.string().optional(),
})

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const WEATHERAPI_KEY = process.env.WEATHERAPI_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Supabase environment variables not set')
}

if (!WEATHERAPI_KEY) {
  console.error('Weather API key not set')
}

let supabase: any = null
if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
}

type TempMode = 'Warm' | 'Regular' | 'Cool' | 'Extreme Heat'
type DayPart = 'Morning' | 'Afternoon' | 'Evening' | 'Night'

function getHourBucket(date = new Date()) {
  const hourDate = new Date(date)
  hourDate.setMinutes(0, 0, 0)
  return hourDate.toISOString()
}

function getDayPart(date = new Date()): DayPart {
  const hour = date.getHours()
  if (hour >= 6 && hour < 12) return 'Morning'
  if (hour >= 12 && hour < 17) return 'Afternoon'
  if (hour >= 17 && hour < 22) return 'Evening'
  return 'Night'
}

function classifyTemperature(temp: number): TempMode {
  if (temp >= 38) return 'Extreme Heat'
  if (temp >= 30) return 'Cool'
  if (temp >= 22) return 'Regular'
  return 'Warm'
}

function scoreItemForMode(item: any, mode: TempMode, dayPart: DayPart): number {
  const name = (item.name || '').toLowerCase()
  const category = (item.category || '').toLowerCase()
  const tags = (item.tags || []).map((t: string) => t.toLowerCase())
  const hasTag = (t: string) => tags.includes(t)
  const hasName = (t: string) => name.includes(t)
  let score = 0

  if (mode === 'Warm') {
    if (hasTag('hot') || hasTag('comfort')) score += 4
    if (hasName('soup') || hasName('tea') || hasName('coffee') || hasName('espresso')) score += 4
    if (category === 'appetizers' || category === 'beverages') score += 1
  }

  if (mode === 'Regular') {
    if (hasTag('signature') || hasTag('popular') || hasTag('comfort')) score += 4
    if (category === 'mains' || category === 'pasta' || category === 'grills' || category === 'seafood') score += 3
    if (category === 'beverages') score += 1
  }

  if (mode === 'Cool') {
    if (hasTag('cold') || hasTag('refreshing') || hasTag('healthy')) score += 4
    if (hasName('juice') || hasName('lemonade') || hasName('cold') || hasName('salad')) score += 4
    if (category === 'beverages' || category === 'salads' || category === 'desserts') score += 2
  }

  if (mode === 'Extreme Heat') {
    if (hasTag('cold') || hasTag('refreshing')) score += 5
    if (hasName('lemonade') || hasName('juice') || hasName('curd') || hasName('lassi') || hasName('ice')) score += 5
    if (category === 'beverages' || category === 'desserts' || category === 'salads') score += 2
  }

  if (dayPart === 'Morning') {
    if (category === 'beverages' || category === 'appetizers' || category === 'salads') score += 2
    if (hasName('coffee') || hasName('tea') || hasName('chai') || hasName('juice')) score += 3
  }

  if (dayPart === 'Afternoon') {
    if (category === 'mains' || category === 'pasta' || category === 'grills') score += 1
  }

  if (dayPart === 'Evening') {
    if (category === 'mains' || category === 'pasta' || category === 'grills' || category === 'seafood') score += 2
    if (hasTag('signature') || hasTag('popular')) score += 1
  }

  if (dayPart === 'Night') {
    if (category === 'desserts' || category === 'beverages') score += 2
    if (hasTag('light') || hasTag('healthy')) score += 1
  }

  if (item.available) score += 1
  return score
}

function pickTopFoods(menuItems: any[], mode: TempMode, dayPart: DayPart) {
  const scored = menuItems
    .map(item => ({ item, score: scoreItemForMode(item, mode, dayPart) }))
    .sort((a, b) => b.score - a.score)

  const maxScore = scored[0]?.score ?? 0
  const candidates = scored.filter(s => s.score >= Math.max(1, maxScore - 2))

  const shuffled = [...candidates].sort(() => Math.random() - 0.5)

  return shuffled
    .slice(0, 5)
    .map(({ item }) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.category,
      reason:
        mode === 'Warm' ? 'Comforting pick for mild/cool weather.' :
        mode === 'Regular' ? 'Popular balanced pick for normal weather.' :
        mode === 'Cool' ? 'Refreshing/light choice for warmer weather.' :
        'Hydration-focused choice for extreme heat.',
    }))
}

function buildTopCombos(menuItems: any[], topFoods: any[], mode: TempMode, dayPart: DayPart) {
  const beverages = menuItems.filter(i => (i.category || '').toLowerCase() === 'beverages')
  const mains = menuItems.filter(i => ['mains', 'pasta', 'grills', 'seafood', 'salads'].includes((i.category || '').toLowerCase()))

  const shuffledMains = [...mains].sort(() => Math.random() - 0.5)
  const shuffledBevs = [...beverages].sort(() => Math.random() - 0.5)
  const topMains = topFoods.filter(i => mains.some(m => m.id === i.id))

  const main1 = topMains[0] || shuffledMains[0] || topFoods[0]
  const bev1 = shuffledBevs[0]
  const main2 = topMains.find(i => i.id !== main1?.id) || shuffledMains[1] || topFoods[1]
  const bev2 = shuffledBevs[1] || shuffledBevs[0]

  const combos = []

  if (main1 && bev1) {
    combos.push({
      name: `${main1.name} + ${bev1.name}`,
      items: [main1.name, bev1.name],
      reason: mode === 'Extreme Heat' ? 'Keeps meals light with hydration support.' :
        dayPart === 'Morning' ? 'Easy morning combo with a drink.' :
        dayPart === 'Evening' ? 'Hearty evening pairing.' :
        'Balanced meal-plus-drink combo.',
    })
  }

  if (main2 && bev2) {
    combos.push({
      name: `${main2.name} + ${bev2.name}`,
      items: [main2.name, bev2.name],
      reason: mode === 'Warm' ? 'Comfort combo for milder temperatures.' :
        dayPart === 'Morning' ? 'Light pairing for earlier hours.' :
        'Great value pairing with broad appeal.',
    })
  }

  return combos.slice(0, 2)
}

function buildSuggestedAddons(menuItems: any[], mode: TempMode, dayPart: DayPart) {
  const sorted = [...menuItems]
    .map(item => ({ item, score: scoreItemForMode(item, mode, dayPart) }))
    .sort((a, b) => b.score - a.score)

  const maxScore = sorted[0]?.score ?? 0
  const candidates = sorted.filter(s => s.score >= Math.max(1, maxScore - 3))
  const shuffled = [...candidates].sort(() => Math.random() - 0.5).slice(0, 6)

  return shuffled.map(({ item }) => ({
    name: item.name,
    reason:
      mode === 'Extreme Heat' ? 'Good add-on for hydration/cooling.' :
      mode === 'Cool' ? 'Complements light and refreshing meals.' :
      mode === 'Warm' ? 'Pairs well with warm comfort dishes.' :
      'Easy add-on with high attach potential.',
  }))
}

async function getWeatherData(city: string) {
  if (!WEATHERAPI_KEY) return null

  const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${WEATHERAPI_KEY}&q=${encodeURIComponent(city)}&aqi=no`)
  if (!response.ok) return null
  const data = await response.json()

  return {
    temp: Math.round(data.current.temp_c),
    condition: data.current.condition.text,
    icon: data.current.condition.icon,
    description: data.current.condition.text,
    humidity: data.current.humidity,
    windSpeed: data.current.wind_kph,
    city: data.location.name,
    country: data.location.country,
    feelsLike: Math.round(data.current.feelslike_c),
    uvIndex: data.current.uv,
    lastUpdated: data.current.last_updated
  }
}

async function getCachedHourly(city: string) {
  if (!supabase) return null

  const hourBucket = getHourBucket()
  const { data, error } = await supabase
    .from('weather_recommendations_hourly')
    .select('payload')
    .eq('city', city)
    .eq('hour_bucket', hourBucket)
    .single()

  if (error || !data) return null
  return data.payload
}

async function cacheHourly(city: string, hourBucket: string, temp: number, mode: TempMode, payload: any) {
  if (!supabase) return

  await supabase
    .from('weather_recommendations_hourly')
    .upsert({
      city,
      hour_bucket: hourBucket,
      temperature_c: temp,
      mode,
      payload,
    }, { onConflict: 'hour_bucket,city' })
}

async function getAvailableMenuItems() {
  if (!supabase) return []

  const { data: menuItems } = await supabase
    .from('menu_items')
    .select('*')
    .eq('available', true)

  return menuItems || []
}

router.get('/today', async (req, res) => {
  try {
    const query = RecommendationsQuerySchema.parse(req.query)
    const city = query.city || 'Visakhapatnam'

    const fresh = query.fresh === '1' || query.fresh === 'true'
    const cached = await getCachedHourly(city)
    if (cached && !fresh) return res.json({ ...cached, fromCache: true })

    const weather = await getWeatherData(city)
    if (!weather) return res.status(500).json({ error: 'Weather data not available', recommendations: [] })

    const menuItems = await getAvailableMenuItems()
    const mode = classifyTemperature(weather.temp)
    const dayPart = getDayPart()
    const hourBucket = getHourBucket()
    const topFoods = pickTopFoods(menuItems, mode, dayPart)
    const topCombos = buildTopCombos(menuItems, topFoods, mode, dayPart)
    const suggestedAddons = buildSuggestedAddons(menuItems, mode, dayPart)

    const payload = {
      city: weather.city,
      weather: {
        temp: weather.temp,
        condition: weather.condition,
        description: weather.description
      },
      hourBucket,
      mode,
      dayPart,
      topFoods,
      topCombos,
      suggestedAddons,
      // Keep existing frontend compatibility.
      recommendations: topFoods,
      generatedAt: new Date().toISOString(),
    }

    if (!fresh) {
      await cacheHourly(city, hourBucket, weather.temp, mode, payload)
    }
    res.json(payload)
  } catch (error) {
    console.error('Recommendations API error:', error)
    res.status(500).json({
      error: 'Failed to generate recommendations',
      recommendations: []
    })
  }
})

export { router as recommendationsRouter }
