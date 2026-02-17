import { useEffect, useMemo, useRef, useState } from 'react';
import { useMenuItems } from '@/hooks/useSupabase';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

type Recommendation = {
  name: string;
  description?: string | null;
  tags?: string[] | null;
  image?: string | null;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

const filterTags = [
  { key: 'vegetarian', label: 'Veg' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'spicy', label: 'Spicy' },
  { key: 'hot', label: 'Hot' },
  { key: 'cold', label: 'Cold' },
  { key: 'healthy', label: 'Healthy' },
];

export default function PublicMenu() {
  const { data: menuItems, isLoading } = useMenuItems();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [weatherLabel, setWeatherLabel] = useState<string>('Loading...');
  const [showWeather, setShowWeather] = useState(false);
  const [feedback, setFeedback] = useState({
    foodQualityRating: '5',
    serviceRating: '5',
    deliveryRating: '5',
    ambienceRating: '5',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const foodImages = [
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=1600&q=80',
  ];
  const [backgroundIndex, setBackgroundIndex] = useState(0);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/recommendations/today?city=Visakhapatnam&fresh=1`);
        if (!response.ok) return;
        const data = await response.json();
        const temp = data?.weather?.temp;
        const condition = data?.weather?.condition || data?.weather?.description;
        if (temp !== undefined && condition) {
          setWeatherLabel(`${temp}C · ${condition}`);
        } else {
          setWeatherLabel('Weather unavailable');
        }
        setRecommendations(data?.topFoods || data?.recommendations || []);
      } catch {
        setWeatherLabel('Weather unavailable');
      }
    };
    fetchRecommendations();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setBackgroundIndex((prev) => (prev + 1) % foodImages.length);
    }, 9000);
    return () => clearInterval(interval);
  }, [foodImages.length]);

  const categories = useMemo(() => {
    const list = (menuItems || []).map((item: any) => item.category).filter(Boolean);
    return Array.from(new Set(list));
  }, [menuItems]);

  const specials = useMemo(() => {
    const all = menuItems || [];
    const tagged = all.filter((item: any) => (item.tags || []).includes('special'));
    return (tagged.length ? tagged : all).slice(0, 6);
  }, [menuItems]);

  const filtered = useMemo(() => {
    let items = menuItems || [];
    if (!selectedCategory) return [];
    items = items.filter((item: any) => item.category === selectedCategory);
    if (search.trim()) {
      const query = search.toLowerCase();
      items = items.filter((item: any) =>
        (item.name || '').toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query)
      );
    }
    if (activeTags.length > 0) {
      items = items.filter((item: any) =>
        activeTags.every((tag) => (item.tags || []).includes(tag))
      );
    }
    return items;
  }, [menuItems, selectedCategory, search, activeTags]);

  const toggleTag = (tag: string) => {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmitFeedback = async () => {
    setSubmitting(true);
    const { error } = await supabase.from('customer_feedback').insert({
      food_quality_rating: Number(feedback.foodQualityRating) || null,
      service_rating: Number(feedback.serviceRating) || null,
      delivery_rating: Number(feedback.deliveryRating) || null,
      ambience_rating: Number(feedback.ambienceRating) || null,
      message: feedback.message.trim() || null,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: 'Feedback failed', description: error.message });
      return;
    }
    setFeedback({
      foodQualityRating: '5',
      serviceRating: '5',
      deliveryRating: '5',
      ambienceRating: '5',
      message: '',
    });
    toast({ title: 'Thanks!', description: 'Your feedback has been submitted.' });
  };

  const getImageUrl = (itemName: string, image?: string | null) => {
    if (image) return image;
    const query = encodeURIComponent(`${itemName} food`);
    return `https://source.unsplash.com/featured/800x600/?${query}`;
  };

  const buildPlaceholder = (name: string, category?: string) => {
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
    const label = category ? `${category}` : 'Menu';
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1b1f26"/>
            <stop offset="100%" stop-color="#2b3038"/>
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)"/>
        <text x="50%" y="46%" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#f6c453">${initials || 'SP'}</text>
        <text x="50%" y="58%" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#c9d1d9">${label}</text>
      </svg>
    `;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div
        className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(15,18,22,0.92) 0%, rgba(15,18,22,0.75) 45%, rgba(15,18,22,0.95) 100%), url('${foodImages[backgroundIndex]}')`,
        }}
      />
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 right-10 h-96 w-96 rounded-full bg-amber-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <div className="relative border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold">Savory POS · Public Menu</h1>
            <p className="text-muted-foreground">Explore today’s menu — no login required.</p>
          </div>
          <Badge variant="outline" className="text-sm px-3 py-1">
            {weatherLabel}
          </Badge>
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-6 py-8">
        <div className={cn('grid gap-8 items-start', showWeather ? 'lg:grid-cols-1' : 'lg:grid-cols-[260px_1fr]')}>
          {!showWeather && (
            <aside className="space-y-4 lg:sticky lg:top-6 self-start">
              <h2 className="text-lg font-display font-semibold">Today's Specials</h2>
              <div className="space-y-3">
                {specials.map((item: any) => (
                  <div key={item.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">{item.name}</h3>
                      <Badge variant="outline" className="text-xs">INR {Number(item.price).toFixed(2)}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description || 'Chef recommendation.'}</p>
                    <div className="flex flex-wrap gap-1">
                      {(item.tags || []).slice(0, 3).map((tag: string) => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}

          <div className="space-y-10">
            <section className={cn('space-y-4', showWeather && 'hidden')}>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <Input
                  placeholder="Search menu items..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="max-w-sm"
                />
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowWeather((prev) => !prev)}
                    className={cn(
                      'transition-colors',
                      showWeather
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'border border-white/20 text-white/80 hover:bg-white/5'
                    )}
                  >
                    Weather Picks
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {categories.map((category) => (
                  <Button
                    key={category}
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className={cn(
                      'transition-colors',
                      selectedCategory === category
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'border border-white/20 text-white/80 hover:bg-white/5 bg-transparent'
                    )}
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </section>

            {showWeather && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-display font-semibold">Weather Recommendations</h2>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.assign('/chat')}
                      className="border-sky-400/40 text-sky-100 hover:bg-sky-500/15"
                    >
                      Open Chat
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setShowWeather(false)}>
                      Back to Menu
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {recommendations.length === 0 && (
                    <div className="rounded-xl border border-border bg-card p-4 text-muted-foreground">
                      No recommendations available right now.
                    </div>
                  )}
                  {recommendations.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="rounded-xl border border-border bg-card overflow-hidden">
                      <div className="h-24 w-full overflow-hidden">
                        <img
                          src={getImageUrl(item.name, item.image)}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = buildPlaceholder(item.name);
                            e.currentTarget.onerror = null;
                          }}
                        />
                      </div>
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold">{item.name}</h3>
                          <Badge variant="secondary">Recommended</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.description || 'Great pick for current weather.'}</p>
                        {(item.tags || []).length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {(item.tags || []).map((tag: string) => (
                              <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!showWeather && (
              <section className="space-y-4">
                <h2 className="text-2xl font-display font-semibold">Menu Items</h2>
                {isLoading && <p className="text-muted-foreground">Loading menu...</p>}
                {!selectedCategory && (
                  <div className="rounded-xl border border-border bg-card p-6 text-muted-foreground">
                    Select a category to view menu items.
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filtered.map((item: any) => {
                    const tags = item.tags || [];
                    const isSpicy = tags.includes('spicy') || tags.includes('hot');
                    const spiceLabel = isSpicy ? 'Spicy' : 'Mild';
                    return (
                      <div key={item.id} className="rounded-xl border border-border bg-card overflow-hidden">
                        <div className="h-28 w-full overflow-hidden">
                          <img
                            src={getImageUrl(item.name, item.image)}
                            alt={item.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = buildPlaceholder(item.name, item.category);
                              e.currentTarget.onerror = null;
                            }}
                          />
                        </div>
                        <div className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold">{item.name}</h3>
                            <span className="text-sm font-semibold">INR {Number(item.price).toFixed(2)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{item.description || 'Freshly prepared.'}</p>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                            <Badge variant="outline" className={cn('text-xs', isSpicy && 'border-warning text-warning')}>
                              {spiceLabel}
                            </Badge>
                            {tags.slice(0, 4).map((tag: string) => (
                              <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                            ))}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Allergens: Not specified
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!showWeather && (
              <section className="space-y-4">
                <h2 className="text-2xl font-display font-semibold">Share Feedback</h2>
                <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Food Quality (1-5)</label>
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={feedback.foodQualityRating}
                        onChange={(e) => setFeedback((prev) => ({ ...prev, foodQualityRating: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Service (1-5)</label>
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={feedback.serviceRating}
                        onChange={(e) => setFeedback((prev) => ({ ...prev, serviceRating: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Delivery (1-5)</label>
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={feedback.deliveryRating}
                        onChange={(e) => setFeedback((prev) => ({ ...prev, deliveryRating: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Ambience (1-5)</label>
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={feedback.ambienceRating}
                        onChange={(e) => setFeedback((prev) => ({ ...prev, ambienceRating: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Message</label>
                    <Textarea
                      rows={4}
                      value={feedback.message}
                      onChange={(e) => setFeedback((prev) => ({ ...prev, message: e.target.value }))}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={handleSubmitFeedback} disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit Feedback'}
                    </Button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
