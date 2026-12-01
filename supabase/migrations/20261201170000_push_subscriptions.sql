-- Create push_subscriptions table for Web Push notifications (even when site is closed)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_id TEXT DEFAULT 'guest',
  lang TEXT DEFAULT 'ar',
  last_visit_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can upsert push subscription"
  ON public.push_subscriptions FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update push subscription"
  ON public.push_subscriptions FOR UPDATE USING (true);

CREATE POLICY "Admin can read push subscriptions"
  ON public.push_subscriptions FOR SELECT USING (auth.email() = 'bkbrahim960@gmail.com');
