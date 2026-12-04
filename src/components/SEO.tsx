import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string | null;
  url?: string;
  type?: string;
  locale?: string;
  schema?: Record<string, any>;
}

const DEFAULT_ORIGIN = 'https://bnk-huub.vercel.app';

const resolveAbsoluteUrl = (pathOrUrl: string | null | undefined, origin: string): string => {
  if (!pathOrUrl) return `${origin}/icon.png`;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
  return `${origin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
};

export const SEO = ({
  title,
  description,
  keywords,
  image = '/icon.png',
  url,
  type = 'website',
  locale = 'ar_SA',
  schema
}: SEOProps) => {
  const defaultTitle = 'BNKhub — Le Cinéma du Monde, Sans Limites';
  const defaultDescription = 'La première plateforme BNKhub pour regarder les derniers films et séries en 4K gratuitement et sans publicités intrusives. Conçue et développée par Brahim Ben Keddache.';
  const defaultKeywords = 'BNK HUB, BNKhub, Brahim Ben Keddache, FILM GRATUIT, SERIES GRATUIT, films streaming, series streaming, regarder films, netflix gratuit, cinema';

  const origin = typeof window !== 'undefined' ? window.location.origin : DEFAULT_ORIGIN;
  const siteTitle = title ? `${title} | BNK HUB` : defaultTitle;
  const siteDescription = description || defaultDescription;
  const siteKeywords = keywords ? `${keywords}, ${defaultKeywords}` : defaultKeywords;
  const currentUrl = url || (typeof window !== 'undefined' ? window.location.href : DEFAULT_ORIGIN);
  const absoluteImage = resolveAbsoluteUrl(image, origin);
  const htmlLang = (locale || 'fr').split('_')[0];

  // Données structurées par défaut (WebSite + moteur de recherche) si aucune n'est fournie.
  const finalSchema =
    schema ||
    ({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'BNK HUB',
      url: origin,
      inLanguage: htmlLang,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${origin}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    } as Record<string, any>);

  return (
    <Helmet>
      <html lang={htmlLang} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
      {/* Primary Meta Tags */}
      <title>{siteTitle}</title>
      <meta name="title" content={siteTitle} />
      <meta name="description" content={siteDescription} />
      <meta name="keywords" content={siteKeywords} />
      <meta name="author" content="Brahim Ben Keddache" />
      <meta name="language" content="ar, fr, en" />
      <meta name="robots" content="index, follow" />

      {/* Open Graph / Facebook / WhatsApp / Telegram */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:title" content={siteTitle} />
      <meta property="og:description" content={siteDescription} />
      <meta property="og:image" content={absoluteImage} />
      <meta property="og:image:secure_url" content={absoluteImage} />
      <meta property="og:image:alt" content={siteTitle} />
      <meta property="og:site_name" content="BNK HUB" />
      <meta property="og:locale" content={locale} />
      <meta property="og:locale:alternate" content="fr_FR" />
      <meta property="og:locale:alternate" content="en_US" />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={siteTitle} />
      <meta name="twitter:description" content={siteDescription} />
      <meta name="twitter:image" content={absoluteImage} />
      <meta name="twitter:image:alt" content={siteTitle} />

      {/* PWA / Mobile Tags */}
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="BNK HUB" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="theme-color" content="#C124A0" />
      <meta name="format-detection" content="telephone=no" />
      <meta name="apple-touch-fullscreen" content="yes" />

      {/* Canonical URL for SEO */}
      <link rel="canonical" href={currentUrl} />

      {/* Structured Data (JSON-LD) */}
      <script type="application/ld+json">
        {JSON.stringify(finalSchema)}
      </script>
    </Helmet>
  );
};
