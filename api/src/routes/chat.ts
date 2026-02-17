import { Router } from 'express'
import { z } from 'zod'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@supabase/supabase-js'

const router = Router()

const ChatMessageSchema = z.object({
  message: z.string(),
  userId: z.string().nullable().optional(),
  userRole: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
})

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const GEMINI_API_KEY = process.env.GEMINI_API_KEY
const WEATHERAPI_KEY = process.env.WEATHERAPI_KEY
const GROQ_API_KEY = process.env.GROQ_API_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Supabase environment variables not set')
}

if (!GEMINI_API_KEY) {
  console.error('Gemini API key not set')
}

let supabase: any = null
let genAI: any = null
let model: any = null

const geminiConfigured = !!GEMINI_API_KEY && GEMINI_API_KEY !== 'your-actual-gemini-key-here'
const groqConfigured = !!GROQ_API_KEY

if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
}

if (geminiConfigured) {
  genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
  model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-001' })
}

async function getSalesDataForRange(start: Date, end: Date) {
  if (!supabase) return { totalSales: 0, totalOrders: 0, itemSales: {} }

  const { data: orders } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (
        quantity,
        menu_items (name, price)
      )
    `)
    .gte('created_at', start.toISOString())
    .lt('created_at', end.toISOString())

  let totalSales = 0
  let totalOrders = orders?.length || 0
  const itemSales: Record<string, { quantity: number; revenue: number }> = {}

  orders?.forEach((order: any) => {
    order.order_items?.forEach((item: any) => {
      const revenue = (item.menu_items?.price || 0) * item.quantity
      totalSales += revenue

      const itemName = item.menu_items?.name || 'Unknown'
      if (!itemSales[itemName]) {
        itemSales[itemName] = { quantity: 0, revenue: 0 }
      }
      itemSales[itemName].quantity += item.quantity
      itemSales[itemName].revenue += revenue
    })
  })

  return { totalSales, totalOrders, itemSales }
}

async function getSalesData() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return getSalesDataForRange(today, tomorrow)
}

function buildSalesAnalyticsSummary(orders: any[]) {
  const hourlyOrders: Record<number, number> = {}
  const hourlySales: Record<number, number> = {}
  const itemSales: Record<string, { quantity: number; revenue: number }> = {}

  orders?.forEach((order: any) => {
    const created = new Date(order.created_at)
    const hour = created.getHours()
    hourlyOrders[hour] = (hourlyOrders[hour] || 0) + 1

    order.order_items?.forEach((item: any) => {
      const price = Number(item.menu_items?.price || 0)
      const qty = Number(item.quantity || 0)
      const revenue = price * qty
      hourlySales[hour] = (hourlySales[hour] || 0) + revenue

      const itemName = item.menu_items?.name || 'Unknown'
      if (!itemSales[itemName]) {
        itemSales[itemName] = { quantity: 0, revenue: 0 }
      }
      itemSales[itemName].quantity += qty
      itemSales[itemName].revenue += revenue
    })
  })

  const peakHour = Object.entries(hourlyOrders)
    .map(([h, c]) => ({ hour: Number(h), count: c }))
    .sort((a, b) => b.count - a.count)[0]

  const peakSalesHour = Object.entries(hourlySales)
    .map(([h, s]) => ({ hour: Number(h), sales: s }))
    .sort((a, b) => b.sales - a.sales)[0]

  const morning = { orders: 0, sales: 0 }
  const evening = { orders: 0, sales: 0 }
  Object.entries(hourlyOrders).forEach(([h, c]) => {
    const hour = Number(h)
    if (hour >= 6 && hour < 12) morning.orders += c
    if (hour >= 18 && hour < 23) evening.orders += c
  })
  Object.entries(hourlySales).forEach(([h, s]) => {
    const hour = Number(h)
    if (hour >= 6 && hour < 12) morning.sales += s
    if (hour >= 18 && hour < 23) evening.sales += s
  })

  const topItems = Object.entries(itemSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)

  return { hourlyOrders, hourlySales, peakHour, peakSalesHour, morning, evening, topItems, itemSales }
}

async function getInventoryData() {
  if (!supabase) return { stockItems: [], lowStock: [], totalValue: 0 }

  const { data: stockItems } = await supabase
    .from('stock_items')
    .select('*')
    .order('current_stock')

  const lowStock = stockItems?.filter((item: any) => item.current_stock <= item.min_stock) || []
  const totalValue = stockItems?.reduce((sum: number, item: any) => sum + (item.current_stock * item.price), 0) || 0

  return { stockItems, lowStock, totalValue }
}

async function getUnpaidInvoices() {
  if (!supabase) return { invoices: [], totalUnpaid: 0 }

  const { data: invoices } = await supabase
    .from('invoices')
    .select(`
      *,
      order_items:invoice_items (
        quantity,
        price,
        menu_items (name)
      )
    `)
    .in('status', ['UNPAID', 'DRAFT'])

  const totalUnpaid = invoices?.reduce((sum: number, inv: any) => sum + inv.total, 0) || 0

  return { invoices, totalUnpaid }
}

async function getWaiterNames() {
  if (!supabase) return []
  const { data } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('role', 'waiter')
    .order('full_name')

  return (data || [])
    .map((row: any) => row.full_name)
    .filter((name: string | null) => !!name)
}

async function getMenuItemsAvailable() {
  if (!supabase) return []
  const { data } = await supabase
    .from('menu_items')
    .select('*')
    .eq('available', true)
    .order('category')
  return data || []
}

async function getMenuItemsUnavailable() {
  if (!supabase) return []
  const { data } = await supabase
    .from('menu_items')
    .select('*')
    .eq('available', false)
    .order('category')
  return data || []
}

function findBestItemMatch(items: any[], query: string) {
  if (!items || !query) return null
  const normalizedQuery = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!normalizedQuery) return null

  const normalizeName = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  const direct = items.find((item: any) => normalizeName(item?.name || '') === normalizedQuery)
  if (direct) return direct

  const contains = items.find((item: any) =>
    normalizeName(item?.name || '').includes(normalizedQuery)
  )
  if (contains) return contains

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  const best = items.find((item: any) => {
    const name = normalizeName(item?.name || '')
    return tokens.every((t) => name.includes(t))
  })
  return best || null
}

async function getPeakHourToday() {
  if (!supabase) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const { data: orders } = await supabase
    .from('orders')
    .select('created_at')
    .gte('created_at', today.toISOString())
    .lt('created_at', tomorrow.toISOString())

  if (!orders || orders.length === 0) return null

  const counts: Record<string, number> = {}
  orders.forEach((o: any) => {
    const date = new Date(o.created_at)
    const hour = date.getHours()
    const label = `${hour.toString().padStart(2, '0')}:00`
    counts[label] = (counts[label] || 0) + 1
  })

  const peak = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  return peak ? { hour: peak[0], count: peak[1] } : null
}

function isWaiterListQuery(message: string) {
  const text = message.toLowerCase()
  const hasWaiter = text.includes('waiter')
  const hasListIntent =
    text.includes('name') ||
    text.includes('names') ||
    text.includes('list') ||
    text.includes('who') ||
    text.includes('assigned')
  return hasWaiter && hasListIntent
}

function isTopSalesQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('top sales') ||
    text.includes('top-selling') ||
    text.includes('top selling') ||
    text.includes('best selling') ||
    text.includes('best-selling') ||
    text.includes('top items') ||
    text.includes('most sold') ||
    text.includes('sold the most') ||
    text.includes('most popular item') ||
    text.includes('most popular dish')
  )
}

function isYesterdaySalesQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('yesterday') &&
    (text.includes('sales') || text.includes('revenue') || text.includes('total'))
  )
}

function isYesterdayItemsQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('yesterday') &&
    (text.includes('items sold') || text.includes('item sold') || text.includes('sold yesterday'))
  )
}

function formatTopSales(itemSales: Record<string, { quantity: number; revenue: number }>) {
  const top = Object.entries(itemSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  if (top.length === 0) {
    return 'No sales recorded today.'
  }

  const lines = top.map((item, idx) =>
    `${idx + 1}. ${item.name} — ${item.quantity} sold (₹${item.revenue.toFixed(2)})`
  )
  return `Top sales today:\n${lines.join('\n')}`
}

function formatItemsSold(itemSales: Record<string, { quantity: number; revenue: number }>, label: string) {
  const items = Object.entries(itemSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.quantity - a.quantity)

  if (items.length === 0) {
    return `No items sold ${label}.`
  }

  const lines = items.map((item, idx) =>
    `${idx + 1}. ${item.name} — ${item.quantity} sold`
  )
  return `Items sold ${label}:\n${lines.join('\n')}`
}

function isLowStockQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('low stock') ||
    text.includes('below minimum') ||
    text.includes('minimum stock') ||
    text.includes('stock low')
  )
}

function formatLowStock(stockItems: any[]) {
  if (!stockItems || stockItems.length === 0) {
    return 'No low stock items right now.'
  }
  const lines = stockItems.map((item, idx) =>
    `${idx + 1}. ${item.name} — ${item.current_stock} ${item.unit} (min ${item.min_stock} ${item.unit})`
  )
  return `Low stock items:\n${lines.join('\n')}`
}

function isBookedTablesQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('tables booked') ||
    text.includes('tables booked today') ||
    text.includes('tables reserved') ||
    text.includes('booked tables') ||
    text.includes('reserved tables')
  )
}

function isUnpaidItemsQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('unpaid item') ||
    text.includes('unpaid items') ||
    text.includes('item that was unpaid') ||
    (text.includes('unpaid') && text.includes('item'))
  )
}

async function getUnpaidItems() {
  if (!supabase) return []
  const { data } = await supabase
    .from('invoices')
    .select(`
      id,
      table_number,
      status,
      invoice_items (
        quantity,
        price,
        menu_items (name)
      )
    `)
    .in('status', ['UNPAID', 'DRAFT'])
    .order('created_at', { ascending: false })
  return data || []
}

function formatUnpaidItems(invoices: any[]) {
  if (!invoices || invoices.length === 0) {
    return 'There are no unpaid invoices right now.'
  }

  const lines: string[] = []
  invoices.forEach((inv) => {
    const items = (inv.invoice_items || []).map((item: any) => {
      const name = item.menu_items?.name || 'Unknown'
      return `${name} x${item.quantity}`
    })
    lines.push(`Table ${inv.table_number}: ${items.join(', ') || 'No items'}`)
  })

  return `Unpaid items:\n${lines.join('\n')}`
}

function isFirstSoldQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('first sold') ||
    text.includes('first item sold') ||
    text.includes('first sold item') ||
    text.includes('first order item')
  )
}

async function getFirstSoldItemToday() {
  if (!supabase) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const { data } = await supabase
    .from('order_items')
    .select(`
      id,
      created_at,
      quantity,
      menu_items (name),
      orders (table_id, created_at, tables (number))
    `)
    .gte('created_at', today.toISOString())
    .lt('created_at', tomorrow.toISOString())
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  return data
}

function isSpecialsQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('special') || text.includes("today's special")
}

function isVegMenuQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('veg menu') || text.includes('vegetarian')
}

function isVeganQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('vegan')
}

function isSpicyQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('spicy')
}

function isDessertsQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('dessert')
}

function isLowCalorieQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('low calorie') || text.includes('light meal')
}

function isCuisineQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('south indian') ||
    text.includes('chinese') ||
    text.includes('italian') ||
    text.includes('mexican')
  )
}

function getCuisineMatches(items: any[], cuisine: string) {
  const needle = cuisine.toLowerCase()
  const keywords: Record<string, string[]> = {
    'south indian': ['dosa', 'idli', 'sambar', 'rasam', 'uttapam', 'vada'],
    'chinese': ['manchurian', 'noodle', 'schezwan', 'fried rice', 'spring roll', 'chilli'],
    'italian': ['pasta', 'pizza', 'alfredo', 'arrabbiata', 'carbonara', 'penne'],
    'mexican': ['taco', 'burrito', 'nachos', 'quesadilla']
  }
  const keys = keywords[needle] || []
  return items.filter((i: any) => {
    const name = (i.name || '').toLowerCase()
    const desc = (i.description || '').toLowerCase()
    return keys.some((k) => name.includes(k) || desc.includes(k))
  })
}

function isDrinksWithQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('drinks go well') || text.includes('drink with') || text.includes('go well with')
}

function isPriceQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('price of') || text.includes('how much is')
}

function isAvailabilityQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('available') || text.includes('in stock') || text.includes('out of stock') || text.includes('sold out')
}

function isBreakfastQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('breakfast')
}

function isLunchQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('lunch')
}

function isChefsRecommendationQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes("chef") || text.includes("recommendation") || text.includes("recommend")
}

function isFoodRecommendationQuery(message: string) {
  const text = message.toLowerCase()
  return (
    text.includes('recommend') ||
    text.includes('suggest') ||
    text.includes('rain') ||
    text.includes('cold weather') ||
    text.includes('hot weather') ||
    text.includes('summer') ||
    text.includes('winter') ||
    text.includes('evening snack') ||
    text.includes('snack')
  )
}

function isMenuQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('menu')
}

function isSurpriseQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('surprise') || text.includes('something weird') || text.includes('weird and tasty')
}

function isUnderPriceQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('under ₹') || text.includes('under rs') || text.includes('under 200') || text.includes('below 200') || text.includes('below ₹') || text.includes('below rs')
}

function extractBudget(message: string) {
  const match = message.match(/(?:under|below)\s*(?:₹|rs\.?|inr)?\s*(\d+)/i)
  return match ? Number(match[1]) : null
}

function isBudgetQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('low budget') || text.includes('on a budget') || text.includes('budget friendly') || text.includes('cheap')
}

function isComboQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('combo') || text.includes('combo meal') || text.includes('meal combo')
}

function buildCombos(menuItems: any[]) {
  const mains = menuItems.filter((i: any) => i.category === 'Mains')
  const beverages = menuItems.filter((i: any) => i.category === 'Beverages')
  const appetizers = menuItems.filter((i: any) => i.category === 'Appetizers')

  const combos: string[] = []
  if (mains.length && beverages.length) {
    combos.push(`${mains[0].name} + ${beverages[0].name}`)
  }
  if (mains.length && appetizers.length) {
    combos.push(`${mains[1]?.name || mains[0].name} + ${appetizers[0].name}`)
  }
  if (!combos.length && menuItems.length >= 2) {
    combos.push(`${menuItems[0].name} + ${menuItems[1].name}`)
  }
  return combos.slice(0, 2)
}

function isOrderStatusQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('order status') || text.includes('track my order') || text.includes('where is my order')
}

function isCancelOrderQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('cancel my order')
}

function isModifyOrderQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('modify my order') || text.includes('change my order')
}

function isTotalBillQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('total bill') || text.includes('my bill')
}

function isAddItemOrderQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('add one more item') || text.includes('add item')
}

function isRepeatOrderQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('repeat my last order')
}

function isTableBookingQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('book a table') || text.includes('reserve a table')
}

function isTableAvailableNowQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('table available now') || text.includes('available now')
}

function isComplaintQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('complaint') || text.includes('wrong item') || text.includes('order is late') || text.includes('customer support')
}

function isFeedbackQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('feedback') || text.includes('amazing')
}

function isWeirdQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('asdasd') || text.includes('????') || text.includes('are you real')
}

function isPeakHourQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('peak hour') || text.includes('busiest hour') || text.includes('rush hour')
}

function isOccupiedTablesQuery(message: string) {
  const text = message.toLowerCase()
  return text.includes('tables occupied') || text.includes('how many tables are occupied') || text.includes('occupied tables')
}
async function getReservedTables() {
  if (!supabase) return []
  const { data } = await supabase
    .from('tables')
    .select('number, status')
    .eq('status', 'reserved')
    .order('number')
  return data || []
}

function formatReservedTables(tables: any[]) {
  if (!tables || tables.length === 0) {
    return 'No tables are reserved right now.'
  }
  const list = tables.map((t: any) => `Table ${t.number}`).join(', ')
  return `Reserved tables: ${list}`
}

async function getWeatherBasedRecommendations(weather: any) {
  const { data: menuItems } = await supabase
    .from('menu_items')
    .select('*')
    .eq('available', true)

  // Simple weather-based recommendations
  const recommendations = []

  if (weather.temp > 25) {
    // Hot weather - recommend cold items
    recommendations.push(
      ...menuItems?.filter((item: any) =>
        item.tags?.includes('cold') ||
        item.category === 'Beverages' ||
        item.tags?.includes('refreshing')
      ).slice(0, 3) || []
    )
  } else if (weather.temp < 15) {
    // Cold weather - recommend hot items
    recommendations.push(
      ...menuItems?.filter((item: any) =>
        item.tags?.includes('hot') ||
        item.category === 'Soups' ||
        item.tags?.includes('comfort')
      ).slice(0, 3) || []
    )
  }

  return recommendations
}

function buildFallbackResponse(message: string, salesData: any, inventoryData: any, unpaidData: any) {
  let fallbackResponse = "AI service is unavailable right now. Here's a quick summary: "

  if (message.toLowerCase().includes('sales') || message.toLowerCase().includes('today')) {
    fallbackResponse += `Today's sales: $${salesData.totalSales.toFixed(2)} from ${salesData.totalOrders} orders.`
  } else if (message.toLowerCase().includes('inventory') || message.toLowerCase().includes('stock')) {
    fallbackResponse += `Inventory has ${inventoryData.lowStock.length} low stock items with total value of $${inventoryData.totalValue.toFixed(2)}.`
  } else if (message.toLowerCase().includes('unpaid') || message.toLowerCase().includes('bills')) {
    fallbackResponse += `There are $${unpaidData.totalUnpaid.toFixed(2)} in unpaid invoices.`
  } else if (message.toLowerCase().includes('recommend') || message.toLowerCase().includes('weather')) {
    fallbackResponse += "Weather-based recommendations are available in the dashboard panel."
  } else {
    fallbackResponse += "Ask about sales, inventory, unpaid bills, or recommendations."
  }

  return fallbackResponse
}

async function getGroqResponse(systemPrompt: string, userMessage: string) {
  if (!groqConfigured) return null

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.4,
      max_tokens: 600
    })
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Groq API error: ${response.status} ${errorText}`)
  }

  const data = await response.json()
  return data?.choices?.[0]?.message?.content || null
}

router.post('/', async (req, res) => {
  try {
    const { message, userId, userRole, branchId } = ChatMessageSchema.parse(req.body)
    const useLlmPrimary = true

    if (userRole === 'guest') {
      const [menuItems, unavailableItems] = await Promise.all([
        getMenuItemsAvailable(),
        getMenuItemsUnavailable()
      ])

      let weatherData = null
      try {
        if (WEATHERAPI_KEY && WEATHERAPI_KEY !== 'your-actual-weatherapi-key-here') {
          const weatherPromise = fetch(`http://api.weatherapi.com/v1/current.json?key=${WEATHERAPI_KEY}&q=Visakhapatnam&aqi=no`)
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Weather API timeout')), 5000))
          const weatherResponse = await Promise.race([weatherPromise, timeoutPromise]) as Response
          if (weatherResponse.ok) {
            const weatherJson = await weatherResponse.json()
            weatherData = {
              temp: weatherJson.current.temp_c,
              condition: weatherJson.current.condition.text,
              city: weatherJson.location.name,
            }
          }
        }
      } catch (error: any) {
        console.log('Weather API not available:', error?.message)
      }

      if (
        isMenuQuery(message) ||
        isSpecialsQuery(message) ||
        isVegMenuQuery(message) ||
        isVeganQuery(message) ||
        isSpicyQuery(message) ||
        isDessertsQuery(message) ||
        isLowCalorieQuery(message) ||
        isCuisineQuery(message) ||
        isTopSalesQuery(message) ||
        isDrinksWithQuery(message) ||
        isPriceQuery(message) ||
        isAvailabilityQuery(message) ||
        isBreakfastQuery(message) ||
        isLunchQuery(message) ||
        isUnderPriceQuery(message) ||
        extractBudget(message) !== null ||
        isBudgetQuery(message) ||
        isComboQuery(message) ||
        isChefsRecommendationQuery(message) ||
        isSurpriseQuery(message) ||
        isFoodRecommendationQuery(message)
      ) {
        if (extractBudget(message) !== null || isUnderPriceQuery(message) || isBudgetQuery(message)) {
          const budget = extractBudget(message) || (isBudgetQuery(message) ? 150 : 200)
          const under = menuItems.filter((i: any) => Number(i.price) <= budget)
          const list = under.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
          return res.json({
            response: under.length ? `Items under ₹${budget}: ${list}` : `No items under ₹${budget}.`,
            context: { under, budget }
          })
        }

        if (isComboQuery(message)) {
          const combos = buildCombos(menuItems)
          return res.json({
            response: combos.length ? `Combo ideas: ${combos.join(' | ')}` : 'No combos available right now.',
            context: { combos }
          })
        }

        if (isTopSalesQuery(message)) {
          const specials = menuItems.filter((i: any) => (i.tags || []).includes('special')).slice(0, 5)
          if (specials.length) {
            const list = specials.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
            return res.json({ response: `Popular picks today: ${list}`, context: { specials } })
          }
          const fallback = menuItems.slice(0, 5)
          return res.json({
            response: `Popular picks today: ${fallback.map((i: any) => `${i.name} (₹${i.price})`).join(', ')}`,
            context: { items: fallback }
          })
        }
        if (isMenuQuery(message)) {
          if (!menuItems.length) {
            return res.json({ response: 'Menu is empty or not available right now.', context: { menu: [] } })
          }
          const categories = Array.from(new Set(menuItems.map((i: any) => i.category))).filter(Boolean)
          const preview = categories.map((cat) => {
            const items = menuItems.filter((i: any) => i.category === cat).slice(0, 5)
            const list = items.map((i: any) => i.name).join(', ')
            return `${cat}: ${list || 'No items'}`
          })
          return res.json({
            response: `Menu by category:\n${preview.join('\n')}`,
            context: { menu: menuItems }
          })
        }

        if (isSpecialsQuery(message)) {
          const specials = menuItems.filter((i: any) => (i.tags || []).includes('special')).slice(0, 5)
          const list = specials.length ? specials.map((i: any) => `${i.name} (₹${i.price})`).join(', ') : 'No specials tagged today.'
          return res.json({ response: `Today's specials: ${list}`, context: { specials } })
        }

        if (isVegMenuQuery(message)) {
          const veg = menuItems.filter((i: any) => (i.tags || []).includes('vegetarian'))
          const list = veg.map((i: any) => i.name).join(', ')
          return res.json({ response: veg.length ? `Veg menu: ${list}` : 'No veg items tagged.', context: { veg } })
        }

        if (isVeganQuery(message)) {
          const vegan = menuItems.filter((i: any) => (i.tags || []).includes('vegan'))
          const list = vegan.map((i: any) => i.name).join(', ')
          return res.json({ response: vegan.length ? `Vegan options: ${list}` : 'No vegan items tagged.', context: { vegan } })
        }

        if (isSpicyQuery(message)) {
          const spicy = menuItems.filter((i: any) => (i.tags || []).includes('spicy'))
          const list = spicy.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
          return res.json({ response: spicy.length ? `Spicy dishes: ${list}` : 'No spicy items tagged.', context: { spicy } })
        }

        if (isDessertsQuery(message)) {
          const desserts = menuItems.filter((i: any) => i.category === 'Desserts')
          const list = desserts.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
          return res.json({ response: desserts.length ? `Desserts available: ${list}` : 'No desserts available.', context: { desserts } })
        }

        if (isLowCalorieQuery(message)) {
          const light = menuItems.filter((i: any) =>
            (i.tags || []).includes('light') ||
            (i.tags || []).includes('healthy') ||
            i.category === 'Salads' ||
            (i.description || '').toLowerCase().includes('salad') ||
            (i.description || '').toLowerCase().includes('soup')
          )
          const list = light.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
          return res.json({ response: light.length ? `Low-calorie options: ${list}` : 'No low-calorie items tagged.', context: { light } })
        }

        if (isCuisineQuery(message)) {
          const text = message.toLowerCase()
          const cuisine =
            text.includes('south indian') ? 'south indian' :
            text.includes('chinese') ? 'chinese' :
            text.includes('italian') ? 'italian' :
            text.includes('mexican') ? 'mexican' : ''
          const matches = getCuisineMatches(menuItems, cuisine)
          if (matches.length) {
            const list = matches.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
            return res.json({ response: `Suggested ${cuisine} items: ${list}`, context: { items: matches } })
          }
          return res.json({ response: `No ${cuisine} items found in the current menu.`, context: {} })
        }

        if (isDrinksWithQuery(message)) {
          const drinks = menuItems.filter((i: any) => i.category === 'Beverages').slice(0, 5)
          const list = drinks.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
          return res.json({ response: `Drink pairings: ${list}`, context: { drinks } })
        }

        if (isPriceQuery(message)) {
          const nameQuery = message.replace(/price of|how much is/gi, '').trim()
          const match = findBestItemMatch(menuItems, nameQuery)
          if (!match) return res.json({ response: 'Item not found.', context: {} })
          return res.json({ response: `${match.name} costs ₹${match.price}.`, context: { item: match } })
        }

        if (isAvailabilityQuery(message)) {
          const nameQuery = message.replace(/available|in stock|out of stock|sold out/gi, '').trim()
          if (nameQuery.length < 2) {
            const soldOut = unavailableItems.map((i: any) => i.name).join(', ')
            return res.json({ response: soldOut.length ? `Sold out today: ${soldOut}` : 'No items are marked sold out.', context: { soldOut: unavailableItems } })
          }
          const matchAvailable = findBestItemMatch(menuItems, nameQuery)
          const matchUnavailable = findBestItemMatch(unavailableItems, nameQuery)
          if (matchAvailable) {
            return res.json({ response: `${matchAvailable.name} is available.`, context: { item: matchAvailable } })
          }
          if (matchUnavailable) {
            return res.json({ response: `${matchUnavailable.name} is sold out.`, context: { item: matchUnavailable } })
          }
          return res.json({ response: 'Item not found.', context: {} })
        }

        if (isBreakfastQuery(message)) {
          const breakfast = menuItems.filter((i: any) => (i.tags || []).includes('breakfast'))
          const list = breakfast.map((i: any) => i.name).join(', ')
          return res.json({ response: breakfast.length ? `Breakfast items: ${list}` : 'No breakfast items tagged.', context: { breakfast } })
        }

        if (isLunchQuery(message)) {
          const lunch = menuItems.filter((i: any) => (i.tags || []).includes('lunch'))
          const list = lunch.map((i: any) => i.name).join(', ')
          return res.json({ response: lunch.length ? `Lunch items: ${list}` : 'No lunch items tagged.', context: { lunch } })
        }

        if (isChefsRecommendationQuery(message) || isFoodRecommendationQuery(message)) {
          if (weatherData) {
            const picks = await getWeatherBasedRecommendations(weatherData)
            if (picks.length) {
              const list = picks.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
              return res.json({ response: `Recommended for current weather: ${list}`, context: { recommendations: picks } })
            }
          }
          const specials = menuItems.filter((i: any) => (i.tags || []).includes('special')).slice(0, 5)
          if (specials.length) {
            return res.json({
              response: `Chef picks: ${specials.map((i: any) => `${i.name} (₹${i.price})`).join(', ')}`,
              context: { specials }
            })
          }
          const fallback = menuItems.slice(0, 5)
          return res.json({
            response: `Popular picks: ${fallback.map((i: any) => `${i.name} (₹${i.price})`).join(', ')}`,
            context: { items: fallback }
          })
        }

        if (isSurpriseQuery(message)) {
          const pick = menuItems[Math.floor(Math.random() * menuItems.length)]
          if (!pick) return res.json({ response: 'No items available right now.', context: {} })
          return res.json({ response: `Surprise pick: ${pick.name} (₹${pick.price})`, context: { item: pick } })
        }

      }

      return res.json({
        response: 'I can help with menu items, prices, availability, and food recommendations. Ask me about dishes or specials.',
        context: {}
      })
    }


    if (!useLlmPrimary) {
    if (isWaiterListQuery(message)) {
      const waiters = await getWaiterNames()
      if (waiters.length === 0) {
        return res.json({
          response: 'No waiters are listed in the database right now.',
          context: { waiters: [] }
        })
      }
      return res.json({
        response: `Current waiters in the database:\n${waiters.map((name: string, i: number) => `${i + 1}. ${name}`).join('\n')}`,
        context: { waiters }
      })
    }

    if (isTopSalesQuery(message)) {
      const salesData = await getSalesData()
      return res.json({
        response: formatTopSales(salesData.itemSales),
        context: { sales: salesData }
      })
    }

    if (isYesterdaySalesQuery(message)) {
      const start = new Date()
      start.setDate(start.getDate() - 1)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      const salesData = await getSalesDataForRange(start, end)
      return res.json({
        response: `Yesterday's sales: ₹${salesData.totalSales.toFixed(2)} from ${salesData.totalOrders} orders.`,
        context: { sales: salesData }
      })
    }

    if (isYesterdayItemsQuery(message)) {
      const start = new Date()
      start.setDate(start.getDate() - 1)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      const salesData = await getSalesDataForRange(start, end)
      return res.json({
        response: formatItemsSold(salesData.itemSales, 'yesterday'),
        context: { sales: salesData }
      })
    }

    if (isLowStockQuery(message)) {
      const inventoryData = await getInventoryData()
      return res.json({
        response: formatLowStock(inventoryData.lowStock),
        context: { inventory: inventoryData }
      })
    }

    if (isBookedTablesQuery(message)) {
      const reservedTables = await getReservedTables()
      return res.json({
        response: formatReservedTables(reservedTables),
        context: { reservedTables }
      })
    }

    if (isUnpaidItemsQuery(message)) {
      const unpaidItems = await getUnpaidItems()
      return res.json({
        response: formatUnpaidItems(unpaidItems),
        context: { unpaidItems }
      })
    }

    if (isFirstSoldQuery(message)) {
      const firstItem = await getFirstSoldItemToday()
      if (!firstItem) {
        return res.json({
          response: 'No items sold yet today.',
          context: {}
        })
      }
      const name = firstItem.menu_items?.name || 'Unknown item'
      const qty = firstItem.quantity || 1
      const tableNumber = firstItem.orders?.tables?.number
      const time = new Date(firstItem.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const tableText = tableNumber ? ` (Table ${tableNumber})` : ''
      return res.json({
        response: `First item sold today: ${name} x${qty}${tableText} at ${time}.`,
        context: { firstItem }
      })
    }

    if (isPeakHourQuery(message)) {
      const peak = await getPeakHourToday()
      if (!peak) {
        return res.json({
          response: 'No orders yet today, so there is no peak hour.',
          context: {}
        })
      }
      return res.json({
        response: `Peak hour today: ${peak.hour} with ${peak.count} order(s).`,
        context: { peak }
      })
    }

    if (isOccupiedTablesQuery(message)) {
      const { data } = await supabase
        .from('tables')
        .select('number, status')
        .eq('status', 'occupied')
        .order('number')
      const count = (data || []).length
      return res.json({
        response: `Occupied tables right now: ${count}.`,
        context: { tables: data || [] }
      })
    }

    if (isTableAvailableNowQuery(message)) {
      const { data } = await supabase
        .from('tables')
        .select('number, status')
        .eq('status', 'available')
        .order('number')
      const list = (data || []).map((t: any) => `Table ${t.number}`).join(', ')
      return res.json({
        response: list.length ? `Available tables right now: ${list}` : 'No tables available right now.',
        context: { tables: data || [] }
      })
    }

    if (isTableBookingQuery(message)) {
      return res.json({
        response: 'Table booking is not enabled yet. Please contact the front desk to reserve a table.',
        context: {}
      })
    }

    if (isOrderStatusQuery(message) || isCancelOrderQuery(message) || isModifyOrderQuery(message) || isAddItemOrderQuery(message) || isRepeatOrderQuery(message) || isTotalBillQuery(message)) {
      return res.json({
        response: 'For order updates (status, cancel, modify, add items, total bill), please provide your table number or order ID.',
        context: {}
      })
    }

    if (isComplaintQuery(message)) {
      return res.json({
        response: 'I’m sorry about that. Please share your table number and order details so we can resolve it quickly.',
        context: {}
      })
    }

    if (isFeedbackQuery(message)) {
      return res.json({
        response: 'Thanks for the feedback! We appreciate it.',
        context: {}
      })
    }

    if (isWeirdQuery(message)) {
      return res.json({
        response: 'I’m here and ready to help. Ask me about menu, orders, or bills.',
        context: {}
      })
    }

    if (
      isMenuQuery(message) ||
      isSpecialsQuery(message) ||
      isVegMenuQuery(message) ||
      isVeganQuery(message) ||
      isSpicyQuery(message) ||
      isDessertsQuery(message) ||
      isLowCalorieQuery(message) ||
      isDrinksWithQuery(message) ||
      isPriceQuery(message) ||
      isAvailabilityQuery(message) ||
      isBreakfastQuery(message) ||
      isLunchQuery(message) ||
      isChefsRecommendationQuery(message) ||
      isSurpriseQuery(message) ||
      isUnderPriceQuery(message)
    ) {
      const menuItems = await getMenuItemsAvailable()
      const unavailableItems = await getMenuItemsUnavailable()
      const text = message.toLowerCase()

      if (isMenuQuery(message)) {
        if (!menuItems.length) {
          return res.json({ response: 'Menu is empty or not available right now.', context: { menu: [] } })
        }
        const categories = Array.from(new Set(menuItems.map((i: any) => i.category))).filter(Boolean)
        const preview = categories.map((cat) => {
          const items = menuItems.filter((i: any) => i.category === cat).slice(0, 5)
          const list = items.map((i: any) => i.name).join(', ')
          return `${cat}: ${list || 'No items'}`
        })
        return res.json({
          response: `Menu by category:
${preview.join('\n')}` ,
          context: { menu: menuItems }
        })
      }

      if (isSpecialsQuery(message)) {
        const specials = menuItems.filter((i: any) => (i.tags || []).includes('special')).slice(0, 5)
        const list = specials.length ? specials.map((i: any) => `${i.name} (₹${i.price})`).join(', ') : 'No specials tagged today.'
        return res.json({ response: `Today's specials: ${list}`, context: { specials } })
      }

      if (isVegMenuQuery(message)) {
        const veg = menuItems.filter((i: any) => (i.tags || []).includes('vegetarian'))
        const list = veg.map((i: any) => i.name).join(', ')
        return res.json({ response: veg.length ? `Veg menu: ${list}` : 'No veg items tagged.', context: { veg } })
      }

      if (isVeganQuery(message)) {
        const vegan = menuItems.filter((i: any) => (i.tags || []).includes('vegan'))
        const list = vegan.map((i: any) => i.name).join(', ')
        return res.json({ response: vegan.length ? `Vegan options: ${list}` : 'No vegan items tagged.', context: { vegan } })
      }

      if (isSpicyQuery(message)) {
        const spicy = menuItems.filter((i: any) => (i.tags || []).includes('spicy'))
        const list = spicy.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
        return res.json({ response: spicy.length ? `Spicy dishes: ${list}` : 'No spicy items tagged.', context: { spicy } })
      }

      if (isDessertsQuery(message)) {
        const desserts = menuItems.filter((i: any) => i.category === 'Desserts')
        const list = desserts.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
        return res.json({ response: desserts.length ? `Desserts available: ${list}` : 'No desserts available.', context: { desserts } })
      }

      if (isLowCalorieQuery(message)) {
        const light = menuItems.filter((i: any) => (i.tags || []).includes('light') || (i.tags || []).includes('healthy'))
        const list = light.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
        return res.json({ response: light.length ? `Low-calorie options: ${list}` : 'No low-calorie items tagged.', context: { light } })
      }

      if (isDrinksWithQuery(message)) {
        const drinks = menuItems.filter((i: any) => i.category === 'Beverages').slice(0, 5)
        const list = drinks.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
        return res.json({ response: `Drink pairings: ${list}`, context: { drinks } })
      }

      if (isPriceQuery(message)) {
        const nameQuery = message.replace(/price of|how much is/gi, '').trim()
        const match = findBestItemMatch(menuItems, nameQuery)
        if (!match) return res.json({ response: 'Item not found.', context: {} })
        return res.json({ response: `${match.name} costs ₹${match.price}.`, context: { item: match } })
      }

      if (isAvailabilityQuery(message)) {
        const nameQuery = message.replace(/available|in stock|out of stock|sold out/gi, '').trim()
        if (nameQuery.length < 2) {
          const soldOut = unavailableItems.map((i: any) => i.name).join(', ')
          return res.json({ response: soldOut.length ? `Sold out today: ${soldOut}` : 'No items are marked sold out.', context: { soldOut: unavailableItems } })
        }
        const matchAvailable = findBestItemMatch(menuItems, nameQuery)
        const matchUnavailable = findBestItemMatch(unavailableItems, nameQuery)
        if (matchAvailable) {
          return res.json({ response: `${matchAvailable.name} is available.`, context: { item: matchAvailable } })
        }
        if (matchUnavailable) {
          return res.json({ response: `${matchUnavailable.name} is sold out.`, context: { item: matchUnavailable } })
        }
        return res.json({ response: 'Item not found.', context: {} })
      }

      if (isBreakfastQuery(message)) {
        const breakfast = menuItems.filter((i: any) => (i.tags || []).includes('breakfast'))
        const list = breakfast.map((i: any) => i.name).join(', ')
        return res.json({ response: breakfast.length ? `Breakfast items: ${list}` : 'No breakfast items tagged.', context: { breakfast } })
      }

      if (isLunchQuery(message)) {
        const lunch = menuItems.filter((i: any) => (i.tags || []).includes('lunch'))
        const list = lunch.map((i: any) => i.name).join(', ')
        return res.json({ response: lunch.length ? `Lunch items: ${list}` : 'No lunch items tagged.', context: { lunch } })
      }

      if (isChefsRecommendationQuery(message)) {
        const salesData = await getSalesData()
        const top = formatTopSales(salesData.itemSales)
        return res.json({ response: `Chef's recommendations:\n${top}`, context: { sales: salesData } })
      }

      if (isSurpriseQuery(message)) {
        const pick = menuItems[Math.floor(Math.random() * menuItems.length)]
        if (!pick) return res.json({ response: 'No items available right now.', context: {} })
        return res.json({ response: `Surprise pick: ${pick.name} (₹${pick.price})`, context: { item: pick } })
      }

      if (isUnderPriceQuery(message)) {
        const budget = extractBudget(message) || 200
        const under = menuItems.filter((i: any) => Number(i.price) <= budget)
        const list = under.map((i: any) => `${i.name} (₹${i.price})`).join(', ')
        return res.json({
          response: under.length ? `Items under ₹${budget}: ${list}` : `No items under ₹${budget}.`,
          context: { under, budget }
        })
      }
    }

    }

    if (!model || !geminiConfigured) {
      console.warn('Gemini API key not configured, using fallback responses')

      // Get basic data for fallback responses
      const [salesData, inventoryData, unpaidData] = await Promise.all([
        getSalesData(),
        getInventoryData(),
        getUnpaidInvoices(),
      ])

      // Simple fallback responses based on message content
      const fallbackResponse = buildFallbackResponse(message, salesData, inventoryData, unpaidData)

      return res.json({
        response: fallbackResponse,
        context: {
          sales: salesData,
          inventory: inventoryData,
          unpaid: unpaidData,
          weather: null,
        }
      })
    }

    // Get current data
    const [salesData, inventoryData, unpaidData] = await Promise.all([
      getSalesData(),
      getInventoryData(),
      getUnpaidInvoices(),
    ])

    const [menuItemsAvailable, menuItemsUnavailable] = await Promise.all([
      getMenuItemsAvailable(),
      getMenuItemsUnavailable(),
    ])

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const { data: analyticsOrdersToday } = await supabase
      .from('orders')
      .select(`
        created_at,
        order_items (
          quantity,
          menu_items (name, price)
        )
      `)
      .gte('created_at', today.toISOString())
      .lt('created_at', tomorrow.toISOString())

    const analytics = buildSalesAnalyticsSummary(analyticsOrdersToday || [])

    const yesterdayStart = new Date()
    yesterdayStart.setDate(yesterdayStart.getDate() - 1)
    yesterdayStart.setHours(0, 0, 0, 0)
    const yesterdayEnd = new Date(yesterdayStart)
    yesterdayEnd.setDate(yesterdayEnd.getDate() + 1)

    const weekStart = new Date()
    weekStart.setHours(0, 0, 0, 0)
    const day = weekStart.getDay()
    const diff = (day + 6) % 7
    weekStart.setDate(weekStart.getDate() - diff)
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 7)

    const [yesterdaySalesData, weekSalesData] = await Promise.all([
      getSalesDataForRange(yesterdayStart, yesterdayEnd),
      getSalesDataForRange(weekStart, weekEnd),
    ])

    const itemSalesList = Object.entries(analytics.itemSales)
      .map(([name, data]: any) => ({ name, ...data }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 25)
      .map((i) => `${i.name} (${i.quantity} sold, INR ${i.revenue.toFixed(2)})`)
      .join(', ')

    // Get weather data from external API directly (avoid self-call)
    let weatherData = null
    try {
      if (WEATHERAPI_KEY && WEATHERAPI_KEY !== 'your-actual-weatherapi-key-here') {
        const weatherPromise = fetch(`http://api.weatherapi.com/v1/current.json?key=${WEATHERAPI_KEY}&q=Visakhapatnam&aqi=no`)
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Weather API timeout')), 5000))
        
        const weatherResponse = await Promise.race([weatherPromise, timeoutPromise]) as Response
        if (weatherResponse.ok) {
          const weatherJson = await weatherResponse.json()
          weatherData = {
            temp: weatherJson.current.temp_c,
            condition: weatherJson.current.condition.text,
            city: weatherJson.location.name,
            humidity: weatherJson.current.humidity,
            windSpeed: weatherJson.current.wind_kph,
            icon: weatherJson.current.condition.icon,
            lastUpdated: weatherJson.current.last_updated
          }
        }
      }
    } catch (error: any) {
      console.log('Weather API not available:', error?.message)
    }

    // Create context for AI
    const context = {
      currentTime: new Date().toISOString(),
      todaysSales: salesData,
      inventory: inventoryData,
      unpaidInvoices: unpaidData,
      weather: weatherData,
      userRole: userRole || 'staff',
      branchId: branchId || 'main',
      analytics,
      itemSalesList,
      menuItemsAvailable,
      menuItemsUnavailable,
      yesterdaySalesData,
      weekSalesData
    }

    // Create AI prompt
    const systemPrompt = `You are an AI assistant for a restaurant management system called "Dine Smart Genius".
You have access to real-time data about sales, inventory, orders, invoices, discounts, tables, menu items, and weather.
Only use the provided context. Do not invent names, assignments, or records. If data is missing, say so clearly.
If a question asks for specific operational data, answer using the context below.
Keep responses concise and actionable.

Current context:
- Today's sales: INR ${salesData.totalSales.toFixed(2)} from ${salesData.totalOrders} orders
- Inventory value: INR ${inventoryData.totalValue.toFixed(2)}
- Low stock items: ${inventoryData.lowStock.length}
- Unpaid invoices: INR ${unpaidData.totalUnpaid.toFixed(2)}
- Peak orders hour: ${analytics.peakHour ? analytics.peakHour.hour + ':00' : 'N/A'}
- Peak sales hour: ${analytics.peakSalesHour ? analytics.peakSalesHour.hour + ':00' : 'N/A'}
- Morning sales (06-12): INR ${analytics.morning.sales.toFixed(2)} from ${analytics.morning.orders} orders
- Evening sales (18-23): INR ${analytics.evening.sales.toFixed(2)} from ${analytics.evening.orders} orders
- Top items (by revenue): ${analytics.topItems.map((i: any) => `${i.name} (${i.quantity} sold)`).join(', ') || 'N/A'}
- Item sales list (top 25 by quantity): ${itemSalesList || 'N/A'}
- Yesterday sales: INR ${yesterdaySalesData.totalSales.toFixed(2)} from ${yesterdaySalesData.totalOrders} orders
- This week sales (Mon-Sun): INR ${weekSalesData.totalSales.toFixed(2)} from ${weekSalesData.totalOrders} orders
- Menu available (names): ${menuItemsAvailable.map((i: any) => i.name).join(', ') || 'N/A'}
- Menu sold out (names): ${menuItemsUnavailable.map((i: any) => i.name).join(', ') || 'N/A'}
${weatherData ? `- Current weather: ${weatherData.temp}C, ${weatherData.condition} in ${weatherData.city}` : ''}

When asked about a specific item, match the item name against the available/sold-out lists above and respond with price if known.
User role: ${userRole || 'staff'}
Branch: ${branchId || 'main'}`

    // Get AI response using Groq (preferred) then Gemini fallback
    let aiResponse = 'I apologize, but I cannot provide a response at this time.'
    if (groqConfigured) {
      try {
        const groqResponse = await getGroqResponse(systemPrompt, message)
        if (groqResponse) aiResponse = groqResponse
      } catch (error: any) {
        console.error('Groq API error:', error?.message)
      }
    }

    if (!aiResponse || aiResponse.startsWith('I apologize')) {
      if (model && geminiConfigured) {
        try {
          const result = await Promise.race([
            model.generateContent([
              { text: systemPrompt },
              { text: `User query: ${message}` }
            ]),
            new Promise((_, reject) => setTimeout(() => reject(new Error('AI request timeout')), 10000))
          ])

          aiResponse = result.response.text() || aiResponse
        } catch (error: any) {
          console.error('Gemini API error:', error?.message)
        }
      }
    }

    if (!aiResponse || aiResponse.startsWith('I apologize')) {
      aiResponse = buildFallbackResponse(message, salesData, inventoryData, unpaidData)
    }

    // If the query is about recommendations and we have weather data, add specific recommendations
    let enhancedResponse = aiResponse
    if (message.toLowerCase().includes('recommend') && weatherData) {
      const recommendations = await getWeatherBasedRecommendations(weatherData)
      if (recommendations.length > 0) {
        enhancedResponse += '\n\nBased on current weather conditions, I recommend:\n' +
          recommendations.map(item => `- ${item.name} (${item.description})`).join('\n')
      }
    }

    res.json({
      response: enhancedResponse,
      context: {
        sales: salesData,
        inventory: inventoryData,
        unpaid: unpaidData,
        weather: weatherData,
      }
    })

  } catch (error) {
    console.error('Chat API error:', error)
    res.status(500).json({
      error: 'Failed to process chat message',
      response: 'I apologize, but I encountered an error. Please try again.'
    })
  }
})

export { router as chatRouter }
