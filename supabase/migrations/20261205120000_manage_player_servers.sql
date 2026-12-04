CREATE TABLE IF NOT EXISTS public.custom_servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  server_key TEXT,
  name TEXT NOT NULL,
  url_pattern TEXT,
  movie_url TEXT,
  tv_url TEXT,
  type TEXT NOT NULL DEFAULT 'both',
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.custom_servers
  ADD COLUMN IF NOT EXISTS server_key TEXT,
  ADD COLUMN IF NOT EXISTS movie_url TEXT,
  ADD COLUMN IF NOT EXISTS tv_url TEXT,
  ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE public.custom_servers
SET server_key = 'custom-' || id::TEXT
WHERE server_key IS NULL OR BTRIM(server_key) = '';

UPDATE public.custom_servers
SET movie_url = COALESCE(movie_url, url_pattern),
    tv_url = COALESCE(tv_url, url_pattern)
WHERE movie_url IS NULL OR tv_url IS NULL;

WITH legacy_servers AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at, id) + 3 AS next_priority
  FROM public.custom_servers
  WHERE server_key LIKE 'custom-%' AND priority = 0
)
UPDATE public.custom_servers AS servers
SET priority = legacy_servers.next_priority
FROM legacy_servers
WHERE servers.id = legacy_servers.id;

ALTER TABLE public.custom_servers
  ALTER COLUMN server_key SET NOT NULL,
  ALTER COLUMN movie_url SET NOT NULL,
  ALTER COLUMN tv_url SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS custom_servers_server_key_uidx
  ON public.custom_servers (server_key);

ALTER TABLE public.custom_servers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS player_servers_public_read ON public.custom_servers;
CREATE POLICY player_servers_public_read
  ON public.custom_servers FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS player_servers_admin_manage ON public.custom_servers;
CREATE POLICY player_servers_admin_manage
  ON public.custom_servers FOR ALL
  USING (auth.email() = 'bkbrahim960@gmail.com')
  WITH CHECK (auth.email() = 'bkbrahim960@gmail.com');

GRANT SELECT ON public.custom_servers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.custom_servers TO authenticated;

INSERT INTO public.custom_servers
  (server_key, name, url_pattern, movie_url, tv_url, type, priority, is_active)
VALUES
  (
    'vidrift',
    'VIDRIFT',
    'https://embed.vidrift.net/embed/movie/{tmdb_id}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
    'https://embed.vidrift.net/embed/movie/{tmdb_id}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
    'https://embed.vidrift.net/embed/tv/{tmdb_id}/{season}/{episode}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
    'both',
    1,
    TRUE
  ),
  (
    'cinemaos',
    'CINEMAOS',
    'https://cinemaos.tech/player/{tmdb_id}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
    'https://cinemaos.tech/player/{tmdb_id}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
    'https://cinemaos.tech/player/{tmdb_id}/{season}/{episode}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
    'both',
    2,
    TRUE
  ),
  (
    'vidly',
    'Vidly Pro',
    'https://vidly.pro/movie/{tmdb_id}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar',
    'https://vidly.pro/movie/{tmdb_id}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar',
    'https://vidly.pro/tv/{tmdb_id}/{season}/{episode}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar&nextEpisode=1',
    'both',
    3,
    TRUE
  )
ON CONFLICT (server_key) DO NOTHING;
