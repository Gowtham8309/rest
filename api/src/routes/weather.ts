import { Router } from 'express'
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'

const router = Router()

const WeatherQuerySchema = z.object({
  city: z.string().optional(),
  fresh: z.string().optional(),
})

const WEATHERAPI_KEY = process.env.WEATHERAPI_KEY
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!WEATHERAPI_KEY) {
  console.warn('WEATHERAPI_KEY not set. Weather API will not work.')
}

let supabase: any = null
if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
} else {
  console.warn('Supabase environment variables not set. Weather caching will not work.')
}

interface WeatherCache {
  id?: string
  date: string
  city: string
  payload: any
  created_at?: string
}

async function getCachedWeather(city: string): Promise<any | null> {
  if (!supabase) return null

  const today = new Date().toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('weather_cache_daily')
    .select('payload, created_at')
    .eq('date', today)
    .eq('city', city)
    .single()

  if (error || !data) {
    return null
  }

  const createdAt = data.created_at ? new Date(data.created_at) : null
  if (createdAt) {
    const ageMs = Date.now() - createdAt.getTime()
    if (ageMs > 60 * 60 * 1000) {
      return null
    }
  }

  return data.payload
}

async function cacheWeather(city: string, payload: any): Promise<void> {
  if (!supabase) return

  const today = new Date().toISOString().split('T')[0]

  const cacheData: WeatherCache = {
    date: today,
    city: city,
    payload: payload
  }

  await supabase
    .from('weather_cache_daily')
    .upsert(cacheData, { onConflict: 'date,city' })
}

router.get('/today', async (req, res) => {
  try {
    const query = WeatherQuerySchema.parse(req.query)
    const city = query.city || 'Visakhapatnam'

    const fresh = query.fresh === '1' || query.fresh === 'true'

    // Check cache first (if Supabase is available)
    if (supabase && !fresh) {
      const cached = await getCachedWeather(city)
      if (cached) {
        return res.json(cached)
      }
    }

    // If WeatherAPI key is not set, return fallback data
    if (!WEATHERAPI_KEY || WEATHERAPI_KEY === 'your-actual-weatherapi-key-here') {
      console.warn('WeatherAPI key not configured, using fallback data')
      const fallbackData = {
        temp: 25,
        condition: 'Sunny',
        icon: '//cdn.weatherapi.com/weather/64x64/day/113.png',
        description: 'Sunny weather',
        humidity: 65,
        windSpeed: 10,
        city: city,
        country: 'India',
        feelsLike: 27,
        uvIndex: 6,
        lastUpdated: new Date().toISOString()
      }

      // Cache fallback data if Supabase is available
      if (supabase) {
        await cacheWeather(city, fallbackData)
      }

      return res.json(fallbackData)
    }

    // Fetch from WeatherAPI
    const url = `https://api.weatherapi.com/v1/current.json?key=${WEATHERAPI_KEY}&q=${encodeURIComponent(city)}&aqi=no`

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`WeatherAPI error: ${response.status}`)
    }

    const data = await response.json()

    // Transform to our format
    const weatherData = {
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

    // Cache the result if Supabase is available
    if (supabase) {
      await cacheWeather(city, weatherData)
    }

    res.json(weatherData)
  } catch (error) {
    console.error('Weather API error:', error)
    res.status(500).json({
      error: 'Failed to fetch weather data',
      temp: 25,
      condition: 'Sunny',
      icon: '//cdn.weatherapi.com/weather/64x64/day/113.png',
      description: 'Sunny',
      city: 'Visakhapatnam'
    })
  }
})

// Legacy endpoint for backward compatibility
router.get('/', async (req, res) => {
  try {
    const query = WeatherQuerySchema.parse(req.query)
    const city = query.city || 'Visakhapatnam'

    // Check cache first
    const cached = await getCachedWeather(city)
    if (cached) {
      return res.json(cached)
    }

    // Fetch from WeatherAPI
    const url = `https://api.weatherapi.com/v1/current.json?key=${WEATHERAPI_KEY}&q=${encodeURIComponent(city)}&aqi=no`

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`WeatherAPI error: ${response.status}`)
    }

    const data = await response.json()

    // Transform to our format
    const weatherData = {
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

    // Cache the result
    await cacheWeather(city, weatherData)

    res.json(weatherData)
  } catch (error) {
    console.error('Weather API error:', error)
    res.status(500).json({
      error: 'Failed to fetch weather data',
      temp: 25, // Fallback
      condition: 'Sunny',
      icon: '//cdn.weatherapi.com/weather/64x64/day/113.png',
      description: 'Sunny',
      city: 'Visakhapatnam'
    })
  }
})

export { router as weatherRouter }
