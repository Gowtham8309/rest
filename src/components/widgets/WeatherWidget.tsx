import { useState, useEffect } from 'react'
import { Cloud, Sun, CloudRain, Thermometer, Utensils, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface WeatherData {
  temp: number
  condition: string
  icon: string
  description: string
}

interface Recommendation {
  name: string
  reason: string
  price: number
}

interface ComboRecommendation {
  name: string
  items: string[]
  reason: string
}

interface AddonRecommendation {
  name: string
  reason: string
}

interface WeatherWidgetProps {
  compact?: boolean
}

export function WeatherWidget({ compact = false }: WeatherWidgetProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [topCombos, setTopCombos] = useState<ComboRecommendation[]>([])
  const [suggestedAddons, setSuggestedAddons] = useState<AddonRecommendation[]>([])
  const [mode, setMode] = useState<string>('Regular')
  const [dayPart, setDayPart] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchWeatherAndRecommendations = async () => {
      try {
        setLoading(true)
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'

        const weatherResponse = await fetch(`${apiBaseUrl}/api/weather/today?city=Visakhapatnam&fresh=1`)
        if (!weatherResponse.ok) throw new Error('Failed to fetch weather')
        const weatherData = await weatherResponse.json()
        setWeather(weatherData)

        const recommendationsResponse = await fetch(`${apiBaseUrl}/api/recommendations/today?city=Visakhapatnam&fresh=1`)
        if (recommendationsResponse.ok) {
          const recommendationsData = await recommendationsResponse.json()
          if (recommendationsData.weather?.temp !== undefined) {
            setWeather((prev) => ({
              temp: recommendationsData.weather.temp,
              condition: recommendationsData.weather.condition || prev?.condition || 'Clear',
              icon: prev?.icon || '//cdn.weatherapi.com/weather/64x64/day/113.png',
              description: recommendationsData.weather.description || prev?.description || '',
            }))
          }
          setRecommendations(recommendationsData.topFoods || recommendationsData.recommendations || [])
          setTopCombos(recommendationsData.topCombos || [])
          setSuggestedAddons(recommendationsData.suggestedAddons || [])
          setMode(recommendationsData.mode || 'Regular')
          setDayPart(recommendationsData.dayPart || null)
        } else {
          setRecommendations([
            { name: 'Fresh Lemonade', reason: 'Refreshing for warm weather', price: 4.99 },
            { name: 'Caesar Salad', reason: 'Light and crisp', price: 12.99 },
            { name: 'Grilled Salmon', reason: 'Healthy choice', price: 18.99 },
          ])
          setTopCombos([])
          setSuggestedAddons([])
        }
      } catch (err) {
        console.error('Error fetching weather data:', err)
        setError('Failed to load weather data')
        setWeather({
          temp: 25,
          condition: 'Sunny',
          icon: '//cdn.weatherapi.com/weather/64x64/day/113.png',
          description: 'Sunny',
        })
        setRecommendations([
          { name: 'Fresh Lemonade', reason: 'Perfect for warm weather', price: 4.99 },
          { name: 'Caesar Salad', reason: 'Light and refreshing', price: 12.99 },
          { name: 'Grilled Salmon', reason: 'Healthy summer choice', price: 18.99 },
        ])
        setTopCombos([])
        setSuggestedAddons([])
      } finally {
        setLoading(false)
      }
    }

    fetchWeatherAndRecommendations()

    const interval = setInterval(() => {
      fetchWeatherAndRecommendations()
    }, 60 * 60 * 1000)

    return () => clearInterval(interval)
  }, [])

  const getWeatherIcon = () => {
    if (!weather) return <Sun className="w-8 h-8 text-warning" />

    if (weather.icon.includes('01') || weather.icon.includes('02')) {
      return <Sun className="w-8 h-8 text-warning" />
    } else if (weather.icon.includes('03') || weather.icon.includes('04')) {
      return <Cloud className="w-8 h-8 text-muted-foreground" />
    } else if (weather.icon.includes('09') || weather.icon.includes('10') || weather.icon.includes('11')) {
      return <CloudRain className="w-8 h-8 text-info" />
    }
    return <Sun className="w-8 h-8 text-warning" />
  }

  if (loading) {
    return (
      <Card className="glass-card">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  if (error && !weather) {
    return (
      <Card className="glass-card">
        <CardContent className="py-4 text-center text-muted-foreground">
          <p>Weather unavailable</p>
        </CardContent>
      </Card>
    )
  }

  if (compact) {
    return (
      <div className="flex items-center gap-3 bg-card/50 rounded-lg px-4 py-2 border border-border">
        {getWeatherIcon()}
        <div>
          <p className="text-lg font-semibold">{weather?.temp}{'\u00B0'}C</p>
          <p className="text-xs text-muted-foreground">{weather?.condition}</p>
        </div>
        <div className="h-8 w-px bg-border mx-2" />
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-primary" />
          <span className="text-sm">Try: <span className="font-medium text-primary">{recommendations[0]?.name || 'Specials'}</span></span>
        </div>
      </div>
    )
  }

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-2 bg-gradient-warm text-white">
        <CardTitle className="flex items-center justify-between">
          <span className="text-lg">Weather and Recommendations</span>
          {getWeatherIcon()}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-primary" />
            <span className="text-2xl font-bold">{weather?.temp}{'\u00B0'}C</span>
          </div>
          <Badge variant="secondary">{weather?.condition}</Badge>
          <Badge variant="outline">Mode: {mode}</Badge>
          {dayPart && <Badge variant="outline">Time: {dayPart}</Badge>}
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Utensils className="w-4 h-4" />
            Top 5 Recommended Foods
          </h4>
          <div className="space-y-2">
            {recommendations.slice(0, 5).map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[1fr_auto] items-start gap-3 p-3 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.reason}</p>
                </div>
                <Badge variant="outline" className="bg-success/10 text-success border-success/20 whitespace-nowrap">
                  Recommended
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {topCombos.length > 0 && (
          <div className="space-y-2 mt-5">
            <h4 className="text-sm font-medium text-muted-foreground">Top 2 Combos</h4>
            {topCombos.slice(0, 2).map((combo, idx) => (
              <div key={idx} className="grid gap-1 p-3 bg-secondary/30 rounded-lg">
                <p className="font-medium">{combo.name}</p>
                <p className="text-xs text-muted-foreground">{combo.reason}</p>
              </div>
            ))}
          </div>
        )}

        {suggestedAddons.length > 0 && (
          <div className="space-y-2 mt-5">
            <h4 className="text-sm font-medium text-muted-foreground">Suggested Add-ons</h4>
            <div className="flex flex-wrap gap-2">
              {suggestedAddons.slice(0, 5).map((addon, idx) => (
                <Badge key={idx} variant="outline" className="whitespace-nowrap">{addon.name}</Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
