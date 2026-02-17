# Dine Smart Genius - Restaurant Management System

A comprehensive restaurant management system built with React, TypeScript, Supabase, and modern web technologies.

## Features

### ✅ Completed Features
- **Authentication & Authorization**: Supabase Auth with role-based access (waiter, cashier, manager, admin)
- **Real-time POS System**: Point of sale with table management and order creation
- **Kitchen Display System**: Real-time order management with status updates
- **Menu Management**: Dynamic menu with categories, pricing, and availability
- **Table Management**: Floor plan with table status tracking
- **Order Management**: Create, update, and track orders in real-time
- **Row Level Security**: Database-level security with RLS policies
- **Weather Integration**: Real-time weather data with WeatherAPI.com
- **AI Chatbot**: Gemini 2.5 Flash-powered assistant for sales, inventory, and recommendations
- **Weather-Based Recommendations**: AI-generated menu suggestions based on current weather
- **API Backend**: Node.js/Express server with secure API key management

### 🚧 In Progress / Planned Features
- Invoice generation and PDF printing
- Refund/void approval workflow
- Inventory management with stock movements
- Purchase orders and vendor management
- Goods received notes and vendor bills
- Admin dashboard with user/role management
- Audit logs and reporting
- Weather API integration
- AI chatbot for sales/inventory queries and menu recommendations

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI Library**: shadcn/ui, Radix UI, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **API Server**: Node.js/Express with secure key management
- **AI**: Google Gemini 2.5 Flash
- **Weather**: WeatherAPI.com
- **State Management**: TanStack Query (React Query)
- **Deployment**: Vercel/Netlify

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Go to SQL Editor and run the migration file: `supabase/migrations/20240103000000_initial_schema.sql`

### 2. Environment Variables

Create `.env.local` in the root directory (frontend):

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Node API Base URL
VITE_API_BASE_URL=http://localhost:3001
```

Create `.env` in the `api/` directory (backend):

```env
# API Configuration
PORT=3001
NODE_ENV=development

# Supabase (server-side only)
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# WeatherAPI
WEATHERAPI_KEY=your_weatherapi_key

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# CORS
CORS_ORIGIN=http://localhost:5173
```

### 3. API Keys Setup

1. **WeatherAPI**: Get your free API key from [weatherapi.com](https://www.weatherapi.com/)
2. **Gemini AI**: Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
3. **Supabase Service Role Key**: Found in Supabase Dashboard > Settings > API
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Weather API (OpenWeatherMap)
VITE_OPENWEATHER_API_KEY=your_openweather_api_key

# AI API (OpenAI)
VITE_OPENAI_API_KEY=your_openai_api_key
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Development Server

```bash
npm run dev
```

### 5. Create Admin User

1. Visit the application at `http://localhost:5173`
2. Click "Sign up" and create an account with role "admin"
3. Or manually set a user's role to "admin" in the Supabase dashboard

## Database Schema

The application uses the following main tables:

- `profiles` - User profiles with roles
- `tables` - Restaurant tables with status
- `menu_items` - Menu items with pricing and categories
- `orders` - Customer orders
- `order_items` - Individual order line items
- `invoices` - Billing and receipts
- `stock_items` - Inventory items
- `stock_movements` - Inventory transactions
- `vendors` - Supplier information
- `purchase_orders` - Purchase orders
- `audit_logs` - System audit trail

## API Endpoints (Planned)

### Weather Service
- `GET /api/weather` - Current weather data

### AI Chatbot
- `POST /api/chat` - Query sales, inventory, and get recommendations

## User Roles & Permissions

- **Waiter**: Create orders, view tables, basic POS operations
- **Cashier**: All waiter permissions + create invoices, handle payments
- **Manager**: All cashier permissions + menu management, inventory oversight
- **Admin**: Full system access, user management, audit logs

## Development

### Project Structure

```
src/
├── components/          # Reusable UI components
├── contexts/           # React contexts (Auth)
├── hooks/             # Custom hooks for data fetching
├── lib/               # Utilities and configurations
├── pages/             # Page components
├── types/             # TypeScript type definitions
└── data/              # Mock data (to be replaced)
```

### Key Components

- **AuthContext**: Manages authentication state
- **Supabase Hooks**: Custom hooks for database operations
- **Real-time Updates**: Kitchen display updates automatically
- **Role-based UI**: Components adapt based on user role

## Deployment

### Frontend Deployment

The frontend can be deployed to Vercel, Netlify, or any static hosting service:

```bash
npm run build
```

### Backend API (Future)

The Node.js API will be deployed separately and configured in the environment variables.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
