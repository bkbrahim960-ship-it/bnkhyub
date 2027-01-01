const CANONICAL_ORIGIN = "https://www.bnkhub.ro.to";
const TMDB_API_KEY = "b4324b67a08420e0a1d85a6c90314211";
const TMDB_IMG = "https://image.tmdb.org/t/p/w780";

interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  image: string;
  ogType: string;
  noindex?: boolean;
  heading: string;
  schemas: Record<string, unknown>[];
}

const NOINDEX_PREFIXES = [
  "/admin",
  "/auth",
  "/auth-desktop",
  "/desktop-auth",
  "/profile",
  "/my-list",
  "/mylist",
  "/remote",
  "/player",
  "/search",
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function defaultMeta(pathname: string): PageMeta {
  const canonical = `${CANONICAL_ORIGIN}${pathname === "/" ? "/" : pathname}`;
  const isNoindex = NOINDEX_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  const staticRoutes: Record<string, Omit<PageMeta, "canonical" | "schemas">> = {
    "/": {
      title: "BNKhub – Discover Movies & TV Shows",
      description:
        "Discover international movies and TV shows on BNKhub. Explore films, series, trailers, descriptions and entertainment content in one place.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub – Discover Movies & TV Shows",
    },
    "/movies": {
      title: "BNKhub Movies – Popular & Latest Films | BNKhub",
      description:
        "Browse popular, top-rated and upcoming international movies on BNKhub.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub Movies",
    },
    "/series": {
      title: "BNKhub TV Shows – Popular Series & Episodes | BNKhub",
      description:
        "Explore trending international TV shows, seasons and episodes on BNKhub.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub TV Shows",
    },
    "/coming-soon": {
      title: "Coming Soon – Upcoming Movies & Trailers | BNKhub",
      description: "Discover upcoming movies and release dates on BNKhub.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "Coming Soon on BNKhub",
    },
    "/apps": {
      title: "BNKhub App – Download Movies & TV Shows App",
      description:
        "Discover the official BNKhub mobile and TV applications. Explore available versions, download options, supported devices and installation instructions.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub Official Applications",
    },
    "/apps/android": {
      title: "BNKhub Android App (v1.0.0.8) – Official APK Download | BNKhub",
      description:
        "Download the official BNKhub Android mobile app APK (v1.0.0.8). Supports arm64-v8a, armeabi-v7a, and universal builds on Android 7.0+.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub Android App v1.0.0.8",
    },
    "/apps/tv": {
      title: "BNKhub TV – Official Smart TV Application",
      description:
        "Discover BNKhub TV, the official television application for exploring movies and TV shows on compatible Android TV, Google TV, and Fire TV devices.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub TV – Official Smart TV Application",
    },
    "/apps/ios": {
      title: "BNKhub iOS – Safari Web App Guide for iPhone & iPad | BNKhub",
      description:
        "Use BNKhub on iPhone and iPad via the official Safari Web App (PWA) Add to Home Screen guide.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub for iOS (Safari Web App)",
    },
    "/download": {
      title: "BNKhub App – Download Movies & TV Shows App",
      description:
        "Discover the official BNKhub mobile and TV applications. Explore available APK versions, supported Android devices, and installation instructions.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "Download BNKhub App",
    },
    "/ios": {
      title: "BNKhub iOS – Install Web App on iPhone | BNKhub",
      description:
        "Install BNKhub on iPhone and iPad using Safari Add to Home Screen (PWA).",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub on iPhone",
    },
    "/faq": {
      title: "FAQ – Frequently Asked Questions | BNKhub",
      description: "Answers to common questions about BNKhub, movies, TV shows, and official apps.",
      image: `${CANONICAL_ORIGIN}/icon.png`,
      ogType: "website",
      heading: "BNKhub FAQ",
    },
  };

  const base = staticRoutes[pathname] || {
    title: "BNKhub – Discover Movies & TV Shows",
    description:
      "Discover international movies and TV shows on BNKhub. Explore films, series, trailers, descriptions and entertainment content in one place.",
    image: `${CANONICAL_ORIGIN}/icon.png`,
    ogType: "website",
    heading: "BNKhub",
  };

  const schemas: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${CANONICAL_ORIGIN}/#website`,
      name: "BNKhub",
      alternateName: ["BNK HUB", "BNKHUB"],
      url: `${CANONICAL_ORIGIN}/`,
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
        url: `${CANONICAL_ORIGIN}/icon-512.png`,
        width: 512,
        height: 512,
      },
    },
  ];

  if (pathname === "/apps/android") {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "MobileApplication",
      name: "BNKhub Android",
      operatingSystem: "Android 7.0+",
      applicationCategory: "EntertainmentApplication",
      softwareVersion: "1.0.0.8",
      datePublished: "2026-12-31",
      downloadUrl:
        "https://github.com/bkbrahim960-ship-it/BNKHUB-Mobile/releases/download/v1.0.0.8/BNKHUB-1.0.0.8-universal.apk",
      publisher: { "@type": "Organization", name: "BNKhub", url: `${CANONICAL_ORIGIN}/` },
    });
  } else if (pathname === "/apps/tv") {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "BNKhub TV",
      operatingSystem: "Android TV, Google TV, Fire TV (Android 7.0+)",
      applicationCategory: "EntertainmentApplication",
      softwareVersion: "1.1.39",
      datePublished: "2027-01-01",
      downloadUrl:
        "https://github.com/bkbrahim960-ship-it/BNKHUB-TV-App/releases/download/v1.1.39/BNKHUB-TV-Universal.apk",
      publisher: { "@type": "Organization", name: "BNKhub", url: `${CANONICAL_ORIGIN}/` },
    });
  }

  return {
    ...base,
    canonical,
    noindex: isNoindex,
    schemas,
  };
}

async function resolveDynamicMeta(pathname: string): Promise<PageMeta> {
  const movieMatch = pathname.match(/^\/movie\/(\d+)$/);
  if (movieMatch) {
    const id = movieMatch[1];
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/movie/${id}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits`,
        { cf: { cacheTtl: 86400, cacheEverything: true } } as RequestInit
      );
      if (res.ok) {
        const m: any = await res.json();
        const year = m.release_date ? String(m.release_date).slice(0, 4) : "";
        const title = year
          ? `${m.title} (${year}) – Movie Details | BNKhub`
          : `${m.title} – Movie Details | BNKhub`;
        const description = m.overview
          ? String(m.overview).slice(0, 155)
          : `Discover ${m.title} on BNKhub. Explore its synopsis, release date, genre, cast, trailer and available viewing information.`;
        const image = m.backdrop_path
          ? `${TMDB_IMG}${m.backdrop_path}`
          : m.poster_path
          ? `${TMDB_IMG}${m.poster_path}`
          : `${CANONICAL_ORIGIN}/icon.png`;
        const canonical = `${CANONICAL_ORIGIN}/movie/${id}`;
        const director = m.credits?.crew?.find((c: any) => c.job === "Director")?.name;
        const cast = Array.isArray(m.credits?.cast) ? m.credits.cast.slice(0, 10) : [];
        const genres = Array.isArray(m.genres) ? m.genres.map((g: any) => g.name).filter(Boolean) : [];
        return {
          title,
          description,
          canonical,
          image,
          ogType: "video.movie",
          heading: year ? `${m.title} (${year})` : m.title,
          schemas: [
            {
              "@context": "https://schema.org",
              "@type": "Movie",
              name: m.title,
              url: canonical,
              image,
              description: m.overview || undefined,
              datePublished: m.release_date || undefined,
              genre: genres.length ? genres : undefined,
              director: director ? { "@type": "Person", name: director } : undefined,
              actor: cast.length
                ? cast.map((a: any) => ({ "@type": "Person", name: a.name }))
                : undefined,
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "BNKhub", item: `${CANONICAL_ORIGIN}/` },
                { "@type": "ListItem", position: 2, name: "Movies", item: `${CANONICAL_ORIGIN}/movies` },
                { "@type": "ListItem", position: 3, name: m.title, item: canonical },
              ],
            },
          ],
        };
      }
    } catch {
      // Fallback to default meta
    }
  }

  const seriesMatch = pathname.match(/^\/series\/(\d+)$/);
  if (seriesMatch) {
    const id = seriesMatch[1];
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/tv/${id}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits`,
        { cf: { cacheTtl: 86400, cacheEverything: true } } as RequestInit
      );
      if (res.ok) {
        const s: any = await res.json();
        const title = `${s.name} – Seasons, Episodes & Details | BNKhub`;
        const description = s.overview
          ? String(s.overview).slice(0, 155)
          : `Explore ${s.name} on BNKhub. Discover its story, seasons, episodes, cast and related entertainment information.`;
        const image = s.backdrop_path
          ? `${TMDB_IMG}${s.backdrop_path}`
          : s.poster_path
          ? `${TMDB_IMG}${s.poster_path}`
          : `${CANONICAL_ORIGIN}/icon.png`;
        const canonical = `${CANONICAL_ORIGIN}/series/${id}`;
        const creator =
          s.created_by?.[0]?.name ||
          s.credits?.crew?.find((c: any) => c.job === "Executive Producer")?.name;
        const cast = Array.isArray(s.credits?.cast) ? s.credits.cast.slice(0, 10) : [];
        const genres = Array.isArray(s.genres) ? s.genres.map((g: any) => g.name).filter(Boolean) : [];
        return {
          title,
          description,
          canonical,
          image,
          ogType: "video.tv_show",
          heading: s.name,
          schemas: [
            {
              "@context": "https://schema.org",
              "@type": "TVSeries",
              name: s.name,
              url: canonical,
              image,
              description: s.overview || undefined,
              startDate: s.first_air_date || undefined,
              genre: genres.length ? genres : undefined,
              numberOfSeasons: s.number_of_seasons || undefined,
              numberOfEpisodes: s.number_of_episodes || undefined,
              creator: creator ? { "@type": "Person", name: creator } : undefined,
              actor: cast.length
                ? cast.map((a: any) => ({ "@type": "Person", name: a.name }))
                : undefined,
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "BNKhub", item: `${CANONICAL_ORIGIN}/` },
                { "@type": "ListItem", position: 2, name: "TV Shows", item: `${CANONICAL_ORIGIN}/series` },
                { "@type": "ListItem", position: 3, name: s.name, item: canonical },
              ],
            },
          ],
        };
      }
    } catch {
      // Fallback to default meta
    }
  }

  return defaultMeta(pathname);
}

export const onRequest: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  const { pathname } = url;

  // Skip static files, assets, and non-GET requests
  if (
    (context.request.method !== "GET" && context.request.method !== "HEAD") ||
    pathname.startsWith("/assets/") ||
    pathname.includes(".")
  ) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const meta = await resolveDynamicMeta(pathname);
  const robotsValue = meta.noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const transformed = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        el.setAttribute("content", robotsValue);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", meta.canonical);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", meta.canonical);
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute("content", meta.ogType);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", meta.image);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", meta.image);
      },
    })
    .on('script[type="application/ld+json"]', {
      element(el) {
        el.setInnerContent(
          meta.schemas.length === 1 ? JSON.stringify(meta.schemas[0]) : JSON.stringify(meta.schemas)
        );
      },
    })
    .on("h1.sr-only", {
      element(el) {
        el.setInnerContent(meta.heading);
      },
    })
    .on("noscript", {
      element(el) {
        el.setInnerContent(
          `<h1>${escapeHtml(meta.heading)}</h1><p>${escapeHtml(meta.description)}</p>` +
            `<nav><a href="/">Home</a> · <a href="/movies">Movies</a> · <a href="/series">TV Shows</a> · <a href="/apps">Apps</a> · <a href="/apps/android">Android App</a> · <a href="/apps/tv">Smart TV App</a> · <a href="/download">Download</a></nav>`,
          { html: true }
        );
      },
    })
    .transform(response);

  const headers = new Headers(transformed.headers);
  headers.set("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
};
