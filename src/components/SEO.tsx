import { Helmet } from "react-helmet-async";

export interface HreflangLink {
  lang: string;
  href: string;
}

interface SEOProps {
  title?: string;
  rawTitle?: string;
  description?: string;
  keywords?: string;
  image?: string | null;
  url?: string;
  path?: string;
  type?: string;
  locale?: string;
  noindex?: boolean;
  schema?: Record<string, any> | Record<string, any>[];
  alternates?: HreflangLink[];
}

export const CANONICAL_ORIGIN = "https://www.bnkhub.ro.to";

const resolveAbsoluteUrl = (pathOrUrl: string | null | undefined, origin: string): string => {
  if (!pathOrUrl) return `${origin}/icon.png`;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) return pathOrUrl;
  return `${origin}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
};

const resolveCanonicalOrigin = (): string => {
  if (typeof window === "undefined") return CANONICAL_ORIGIN;
  const host = window.location.hostname.toLowerCase();
  if (host === "bnkhub.ro.to" || host === "www.bnkhub.ro.to" || host === "bnkhub.pages.dev") {
    return CANONICAL_ORIGIN;
  }
  return window.location.origin;
};

export const SEO = ({
  title,
  rawTitle,
  description,
  keywords,
  image = "/icon.png",
  url,
  path,
  type = "website",
  locale = "fr_FR",
  noindex = false,
  schema,
  alternates,
}: SEOProps) => {
  const defaultTitle = "BNKhub – Discover Movies & TV Shows";
  const defaultDescription =
    "Discover international movies and TV shows on BNKhub. Explore films, series, trailers, descriptions and entertainment content in one place.";
  const defaultKeywords =
    "BNKhub, BNKhub Movies, BNKhub TV Shows, BNKhub Films, BNKhub Séries, BNKhub App, BNKhub APK, BNKhub TV";

  const origin = resolveCanonicalOrigin();
  const siteTitle = rawTitle || (title ? `${title} | BNKhub` : defaultTitle);
  const siteDescription = description || defaultDescription;
  const siteKeywords = keywords ? `${keywords}, ${defaultKeywords}` : defaultKeywords;

  const cleanPath =
    path ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const currentUrl = url || `${origin}${cleanPath === "/" ? "/" : cleanPath}`;
  const absoluteImage = resolveAbsoluteUrl(image, origin);
  const htmlLang = (locale || "fr").split("_")[0];

  const defaultSchemas: Record<string, any>[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${CANONICAL_ORIGIN}/#website`,
      name: "BNKhub",
      alternateName: ["BNK HUB", "BNKHUB"],
      url: `${CANONICAL_ORIGIN}/`,
      inLanguage: htmlLang,
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${CANONICAL_ORIGIN}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${CANONICAL_ORIGIN}/#organization`,
      name: "BNKhub",
      url: `${CANONICAL_ORIGIN}/`,
      logo: {
        "@type": "ImageObject",
        url: `${CANONICAL_ORIGIN}/icon.png`,
      },
    },
  ];

  const schemaList = schema
    ? Array.isArray(schema)
      ? schema.filter(Boolean)
      : [schema]
    : defaultSchemas;

  const robotsContent = noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  return (
    <Helmet>
      <html lang={htmlLang} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
      <title>{siteTitle}</title>
      <meta name="title" content={siteTitle} />
      <meta name="description" content={siteDescription} />
      <meta name="keywords" content={siteKeywords} />
      <meta name="author" content="Brahim Ben Keddache" />
      <meta name="robots" content={robotsContent} />

      <meta property="og:type" content={type} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:title" content={siteTitle} />
      <meta property="og:description" content={siteDescription} />
      <meta property="og:image" content={absoluteImage} />
      <meta property="og:image:secure_url" content={absoluteImage} />
      <meta property="og:image:alt" content={siteTitle} />
      <meta property="og:site_name" content="BNKhub" />
      <meta property="og:locale" content={locale} />
      <meta property="og:locale:alternate" content="fr_FR" />
      <meta property="og:locale:alternate" content="en_US" />
      <meta property="og:locale:alternate" content="ar_DZ" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={siteTitle} />
      <meta name="twitter:description" content={siteDescription} />
      <meta name="twitter:image" content={absoluteImage} />
      <meta name="twitter:image:alt" content={siteTitle} />

      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="BNKhub" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="theme-color" content="#C124A0" />
      <meta name="format-detection" content="telephone=no" />

      <link rel="canonical" href={currentUrl} />
      {alternates?.map((alt) => (
        <link key={alt.lang} rel="alternate" hrefLang={alt.lang} href={alt.href} />
      ))}

      {schemaList.map((item, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </Helmet>
  );
};
