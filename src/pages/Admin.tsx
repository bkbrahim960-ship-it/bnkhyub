import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Trash2,
  Plus,
  Server,
  ArrowUp,
  ArrowDown,
  Save,
  AlertTriangle,
  BarChart,
  Users,
  TrendingUp,
  Star,
  RefreshCw,
  Eye,
  Heart,
  Radio,
  Database,
  Clock,
  CheckCircle2,
  XCircle,
  Bell,
  Send,
  Film,
  Pencil,
  Upload,
  X,
} from "lucide-react";
import {
  BarChart as ReBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { AdminAIAssistant } from "@/components/admin/AdminAIAssistant";
import { KABYLE_STATIC, invalidateKabyleFilms, type KabyleFilm, KABYLE_SERIES_STATIC, invalidateKabyleSeries, type KabyleSeries } from "@/services/customContent";
import {
  DEFAULT_PLAYER_SERVERS,
  deletePlayerServer,
  isValidPlayerServerTemplate,
  normalizePlayerServer,
  savePlayerServer,
  savePlayerServers,
  type PlayerMediaType,
  type PlayerServer,
} from "@/services/playerServers";

type CustomServer = PlayerServer;

interface DailyPoint {
  date: string;
  name: string;
  visits: number;
  views: number;
}

interface TableAudit {
  table: string;
  label: string;
  count: number;
  ok: boolean;
  error?: string;
}

interface RecentReview {
  id: string;
  tmdb_id: number;
  media_type: string;
  rating: number;
  comment: string;
  created_at: string;
}

const Admin = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [servers, setServers] = useState<CustomServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [showSql, setShowSql] = useState(false);

  const [stats, setStats] = useState({
    visitors: 0,
    visitorsToday: 0,
    visitors7d: 0,
    registeredUsers: 0,
    views: 0,
    views7d: 0,
    reviews: 0,
    avgRating: 0,
    favorites: 0,
    liveChannels: 0,
    localHistoryCount: 0,
  });

  const [dailyActivity, setDailyActivity] = useState<DailyPoint[]>([]);
  const [tableAudits, setTableAudits] = useState<TableAudit[]>([]);
  const [recentReviews, setRecentReviews] = useState<RecentReview[]>([]);

  const [newName, setNewName] = useState("");
  const [newMovieUrl, setNewMovieUrl] = useState("");
  const [newTvUrl, setNewTvUrl] = useState("");
  const [newType, setNewType] = useState<PlayerMediaType>("both");
  const [savingServers, setSavingServers] = useState(false);

  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushUrl, setPushUrl] = useState("/");
  const [sendingPush, setSendingPush] = useState(false);

  // ── Films Kabyles (CRUD) ──
  const [kabyleFilms, setKabyleFilms] = useState<KabyleFilm[]>([]);
  const [kabyleLoading, setKabyleLoading] = useState(true);
  const [showKabyleSql, setShowKabyleSql] = useState(false);
  const [importingKabyle, setImportingKabyle] = useState(false);
  const [savingKabyle, setSavingKabyle] = useState(false);
  const [editingKabyleId, setEditingKabyleId] = useState<string | null>(null);
  const [kabyleForm, setKabyleForm] = useState({
    title: "",
    description: "",
    thumbnail: "",
    videoUrl: "",
    category: "Afilm",
    year: "",
    rating: 4.5,
    isDubbed: false,
  });

  // ── Séries Kabyles (CRUD) ──
  const [kabyleSeries, setKabyleSeries] = useState<KabyleSeries[]>([]);
  const [kabyleSeriesLoading, setKabyleSeriesLoading] = useState(true);
  const [showKabyleSeriesSql, setShowKabyleSeriesSql] = useState(false);
  const [importingKabyleSeries, setImportingKabyleSeries] = useState(false);
  const [savingKabyleSeries, setSavingKabyleSeries] = useState(false);
  const [editingKabyleSeriesId, setEditingKabyleSeriesId] = useState<string | null>(null);
  const [kabyleSeriesForm, setKabyleSeriesForm] = useState({
    title: "",
    description: "",
    thumbnail: "",
    category: "Uḍsa • Uskan",
    year: "",
    rating: 4.5,
    isDubbed: false,
    episodes: [{ id: 1, title: "Tasedmirt 01", videoUrl: "" }] as { id: number; title: string; videoUrl: string }[],
  });

  // Vérifier l'admin
  useEffect(() => {
    if (!authLoading && user?.email !== "bkbrahim960@gmail.com") {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  const fetchServers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("custom_servers")
        .select("*")
        .order("priority", { ascending: true });
      if (error) {
        if (error.code === "42P01" || error.code === "42703" || error.code === "PGRST204") {
          setShowSql(true);
          setServers(DEFAULT_PLAYER_SERVERS);
        } else {
          throw error;
        }
      } else {
        const rows = (data || []).map(normalizePlayerServer) as CustomServer[];
        const serverMap = new Map(rows.map((server) => [server.server_key, server]));
        DEFAULT_PLAYER_SERVERS.forEach((server) => {
          if (!serverMap.has(server.server_key)) serverMap.set(server.server_key, server);
        });
        setServers([...serverMap.values()].sort((a, b) => a.priority - b.priority));
        setShowSql(false);
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Erreur lors de la récupération des serveurs: " + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchKabyleFilms = useCallback(async () => {
    setKabyleLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("kabyle_films")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) {
        if (error.code === "42P01") {
          setShowKabyleSql(true);
        } else {
          throw error;
        }
        setKabyleFilms([]);
      } else {
        setShowKabyleSql(false);
        setKabyleFilms(
          (data || []).map((r: any) => ({
            id: String(r.id),
            title: r.title || "",
            description: r.description || "",
            thumbnail: r.thumbnail || "",
            videoUrl: r.video_url || "",
            category: r.category || "",
            year: r.year || "",
            rating: Number(r.rating ?? 0),
            isDubbed: !!r.is_dubbed,
          }))
        );
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Erreur lors du chargement des films kabyles: " + err.message);
    } finally {
      setKabyleLoading(false);
    }
  }, []);

  const fetchKabyleSeries = useCallback(async () => {
    setKabyleSeriesLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("kabyle_series")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) {
        if (error.code === "42P01") {
          setShowKabyleSeriesSql(true);
        } else {
          throw error;
        }
        setKabyleSeries([]);
      } else {
        setShowKabyleSeriesSql(false);
        setKabyleSeries(
          (data || []).map((r: any) => {
            let eps = r.episodes;
            if (typeof eps === "string") {
              try { eps = JSON.parse(eps); } catch { eps = []; }
            }
            return {
              id: String(r.id),
              title: r.title || "",
              description: r.description || "",
              thumbnail: r.thumbnail || "",
              category: r.category || "",
              year: r.year || "",
              rating: Number(r.rating ?? 0),
              isDubbed: !!r.is_dubbed,
              episodes: Array.isArray(eps)
                ? eps.map((e: any, i: number) => ({
                    id: Number(e?.id ?? i + 1),
                    title: e?.title || `Tasedmirt ${String(i + 1).padStart(2, "0")}`,
                    videoUrl: e?.videoUrl ?? e?.video_url ?? "",
                  }))
                : [],
            };
          })
        );
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Erreur lors du chargement des séries kabyles: " + err.message);
    } finally {
      setKabyleSeriesLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const sevenDaysAgoDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      const sevenDaysAgoISO = sevenDaysAgoDate.toISOString();

      const [
        profilesRes,
        viewsRes,
        reviewsRes,
        visitsRes,
        visitsTodayRes,
        favoritesRes,
        channelsRes,
        serversCountRes,
        pushSubsRes,
        visits7dRows,
        views7dRows,
        recentReviewsRows,
      ] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("watch_history").select("id", { count: "exact", head: true }),
        supabase.from("reviews").select("rating"),
        supabase.from("site_visits").select("id", { count: "exact", head: true }),
        supabase
          .from("site_visits")
          .select("id", { count: "exact", head: true })
          .gte("created_at", todayStart),
        supabase.from("favorites").select("id", { count: "exact", head: true }),
        supabase.from("live_channels").select("id", { count: "exact", head: true }),
        supabase.from("custom_servers").select("id", { count: "exact", head: true }),
        (supabase as any).from("push_subscriptions").select("id", { count: "exact", head: true }),
        supabase
          .from("site_visits")
          .select("created_at")
          .gte("created_at", sevenDaysAgoISO)
          .limit(5000),
        supabase
          .from("watch_history")
          .select("created_at")
          .gte("created_at", sevenDaysAgoISO)
          .limit(5000),
        supabase
          .from("reviews")
          .select("id, tmdb_id, media_type, rating, comment, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      // Build exact 7-day calendar buckets ending today
      const buckets: DailyPoint[] = [];
      const dayFmt = new Intl.DateTimeFormat("ar-DZ", { weekday: "short", day: "numeric" });
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        buckets.push({
          date: key,
          name: dayFmt.format(d),
          visits: 0,
          views: 0,
        });
      }

      const bucketMap = new Map(buckets.map((b) => [b.date, b]));

      (visits7dRows.data || []).forEach((row: any) => {
        if (!row?.created_at) return;
        const d = new Date(row.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        const b = bucketMap.get(key);
        if (b) b.visits += 1;
      });

      (views7dRows.data || []).forEach((row: any) => {
        if (!row?.created_at) return;
        const d = new Date(row.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        const b = bucketMap.get(key);
        if (b) b.views += 1;
      });

      setDailyActivity(buckets);

      // Compute real average review rating
      const reviewList = reviewsRes.data || [];
      const avgRating =
        reviewList.length > 0
          ? reviewList.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) /
            reviewList.length
          : 0;

      // Local device watch history count (for guest mode transparency)
      let localHistoryCount = 0;
      try {
        const raw = localStorage.getItem("bnkhub_watch_history");
        if (raw) localHistoryCount = JSON.parse(raw).length || 0;
      } catch {
        localHistoryCount = 0;
      }

      setStats({
        visitors: visitsRes.count ?? 0,
        visitorsToday: visitsTodayRes.count ?? 0,
        visitors7d: (visits7dRows.data || []).length,
        registeredUsers: profilesRes.count ?? 0,
        views: viewsRes.count ?? 0,
        views7d: (views7dRows.data || []).length,
        reviews: reviewList.length,
        avgRating,
        favorites: favoritesRes.count ?? 0,
        liveChannels: channelsRes.count ?? 0,
        localHistoryCount,
      });

      setRecentReviews((recentReviewsRows.data as RecentReview[]) || []);

      // Database table audit
      setTableAudits([
        {
          table: "site_visits",
          label: "الزيارات الفريدة",
          count: visitsRes.count ?? 0,
          ok: !visitsRes.error,
          error: visitsRes.error?.message,
        },
        {
          table: "profiles",
          label: "الحسابات المسجلة",
          count: profilesRes.count ?? 0,
          ok: !profilesRes.error,
          error: profilesRes.error?.message,
        },
        {
          table: "watch_history",
          label: "سجل المشاهدة (DB)",
          count: viewsRes.count ?? 0,
          ok: !viewsRes.error,
          error: viewsRes.error?.message,
        },
        {
          table: "reviews",
          label: "التقييمات والمراجعات",
          count: reviewList.length,
          ok: !reviewsRes.error,
          error: reviewsRes.error?.message,
        },
        {
          table: "favorites",
          label: "المفضلة",
          count: favoritesRes.count ?? 0,
          ok: !favoritesRes.error,
          error: favoritesRes.error?.message,
        },
        {
          table: "custom_servers",
          label: "السيرفرات المخصصة",
          count: serversCountRes.count ?? 0,
          ok: !serversCountRes.error,
          error: serversCountRes.error?.message,
        },
        {
          table: "live_channels",
          label: "القنوات المباشرة",
          count: channelsRes.count ?? 0,
          ok: !channelsRes.error,
          error: channelsRes.error?.message,
        },
        {
          table: "push_subscriptions",
          label: "مشتركو الإشعارات (Web Push)",
          count: pushSubsRes.count ?? 0,
          ok: !pushSubsRes.error,
          error: pushSubsRes.error?.message,
        },
      ]);

      setLastUpdated(new Date().toLocaleTimeString("ar-DZ"));
    } catch (err) {
      console.error("Error fetching stats:", err);
      toast.error("تعذر جلب الإحصائيات من قاعدة البيانات");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.email === "bkbrahim960@gmail.com") {
      fetchServers();
      fetchStats();
      fetchKabyleFilms();
      fetchKabyleSeries();
    }
  }, [user, fetchServers, fetchStats, fetchKabyleFilms, fetchKabyleSeries]);

  const addServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const movieUrl = newMovieUrl.trim();
    const tvUrl = newTvUrl.trim();
    if (!newName.trim() || !movieUrl || !tvUrl) return;
    if (![movieUrl, tvUrl].every(isValidPlayerServerTemplate)) {
      toast.error("تحقق من أن الرابطين HTTPS وأن المتغيرات مكتوبة من القائمة المدعومة.");
      return;
    }

    const server: PlayerServer = {
      id: "",
      server_key: `custom-${crypto.randomUUID()}`,
      name: newName.trim(),
      movie_url: movieUrl,
      tv_url: tvUrl,
      type: newType,
      priority: Math.max(0, ...servers.map((item) => item.priority)) + 1,
      is_active: true,
    };

    setSavingServers(true);
    try {
      await savePlayerServer(server);
      toast.success("تمت إضافة السيرفر");
      setNewName("");
      setNewMovieUrl("");
      setNewTvUrl("");
      await fetchServers();
      fetchStats();
    } catch (err: any) {
      toast.error("تعذر إضافة السيرفر: " + err.message);
    } finally {
      setSavingServers(false);
    }
  };

  const deleteServer = async (serverKey: string) => {
    try {
      await deletePlayerServer(serverKey);
      toast.success("تم حذف السيرفر");
      await fetchServers();
      fetchStats();
    } catch (err: any) {
      toast.error("تعذر حذف السيرفر: " + err.message);
    }
  };

  const updateServerDraft = (serverKey: string, patch: Partial<PlayerServer>) => {
    setServers((current) =>
      current.map((server) =>
        server.server_key === serverKey ? { ...server, ...patch } : server
      )
    );
  };

  const saveServer = async (server: PlayerServer) => {
    if (!server.name.trim() || !server.movie_url.trim() || !server.tv_url.trim()) {
      toast.error("أكمل اسم السيرفر ورابط الفيلم ورابط المسلسل");
      return;
    }
    if (![server.movie_url, server.tv_url].every(isValidPlayerServerTemplate)) {
      toast.error("تحقق من أن الرابطين HTTPS وأن المتغيرات مكتوبة من القائمة المدعومة.");
      return;
    }

    setSavingServers(true);
    try {
      await savePlayerServer(server);
      toast.success(`تم حفظ ${server.name}`);
      await fetchServers();
    } catch (err: any) {
      toast.error("تعذر حفظ السيرفر: " + err.message);
    } finally {
      setSavingServers(false);
    }
  };

  const moveServer = async (serverKey: string, direction: -1 | 1) => {
    const ordered = [...servers].sort((a, b) => a.priority - b.priority);
    const currentIndex = ordered.findIndex((server) => server.server_key === serverKey);
    const targetIndex = currentIndex + direction;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= ordered.length) return;

    [ordered[currentIndex], ordered[targetIndex]] = [ordered[targetIndex], ordered[currentIndex]];
    const reordered = ordered.map((server, index) => ({ ...server, priority: index + 1 }));
    setServers(reordered);
    setSavingServers(true);
    try {
      await savePlayerServers(reordered);
      toast.success("تم تحديث ترتيب السيرفرات");
      await fetchServers();
    } catch (err: any) {
      toast.error("تعذر تحديث الترتيب: " + err.message);
      await fetchServers();
    } finally {
      setSavingServers(false);
    }
  };

  const resetKabyleForm = () => {
    setEditingKabyleId(null);
    setKabyleForm({
      title: "",
      description: "",
      thumbnail: "",
      videoUrl: "",
      category: "Afilm",
      year: "",
      rating: 4.5,
      isDubbed: false,
    });
  };

  const editKabyleFilm = (film: KabyleFilm) => {
    setEditingKabyleId(film.id);
    setKabyleForm({
      title: film.title,
      description: film.description,
      thumbnail: film.thumbnail,
      videoUrl: film.videoUrl,
      category: film.category || "Afilm",
      year: film.year,
      rating: film.rating,
      isDubbed: film.isDubbed,
    });
    document.getElementById("kabyle-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveKabyleFilm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kabyleForm.title.trim() || !kabyleForm.videoUrl.trim()) return;
    setSavingKabyle(true);
    try {
      const payload = {
        id: editingKabyleId || `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        title: kabyleForm.title.trim(),
        description: kabyleForm.description.trim(),
        thumbnail: kabyleForm.thumbnail.trim(),
        video_url: kabyleForm.videoUrl.trim(),
        category: kabyleForm.category.trim() || "Afilm",
        year: kabyleForm.year.trim(),
        rating: Number(kabyleForm.rating) || 0,
        is_dubbed: kabyleForm.isDubbed,
      };

      if (editingKabyleId) {
        const { error } = await (supabase as any)
          .from("kabyle_films")
          .update(payload)
          .eq("id", editingKabyleId);
        if (error) throw error;
        toast.success("Film kabyle mis à jour avec succès !");
      } else {
        const { error } = await (supabase as any).from("kabyle_films").insert([payload]);
        if (error) throw error;
        toast.success("Film kabyle ajouté avec succès !");
      }

      resetKabyleForm();
      invalidateKabyleFilms();
      fetchKabyleFilms();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setSavingKabyle(false);
    }
  };

  const deleteKabyleFilm = async (id: string) => {
    try {
      const { error } = await (supabase as any).from("kabyle_films").delete().eq("id", id);
      if (error) throw error;
      toast.success("Film kabyle supprimé");
      if (editingKabyleId === id) resetKabyleForm();
      invalidateKabyleFilms();
      fetchKabyleFilms();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    }
  };

  const importStaticKabyle = async () => {
    setImportingKabyle(true);
    try {
      const rows = KABYLE_STATIC.map((f, i) => ({
        id: f.id,
        title: f.title,
        description: f.description,
        thumbnail: f.thumbnail,
        video_url: f.videoUrl,
        category: f.category,
        year: f.year,
        rating: f.rating,
        is_dubbed: f.isDubbed,
        sort_order: i,
      }));
      const { error } = await (supabase as any)
        .from("kabyle_films")
        .upsert(rows, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
      toast.success(`Contenu existant importé (${rows.length} films).`);
      invalidateKabyleFilms();
      fetchKabyleFilms();
    } catch (err: any) {
      toast.error("Erreur d'import: " + err.message);
    } finally {
      setImportingKabyle(false);
    }
  };

  // ── Séries Kabyles : CRUD ──
  const emptyEpisode = (i: number) => ({ id: i + 1, title: `Tasedmirt ${String(i + 1).padStart(2, "0")}`, videoUrl: "" });

  const resetKabyleSeriesForm = () => {
    setEditingKabyleSeriesId(null);
    setKabyleSeriesForm({
      title: "",
      description: "",
      thumbnail: "",
      category: "Uḍsa • Uskan",
      year: "",
      rating: 4.5,
      isDubbed: false,
      episodes: [emptyEpisode(0)],
    });
  };

  const editKabyleSeries = (serie: KabyleSeries) => {
    setEditingKabyleSeriesId(serie.id);
    setKabyleSeriesForm({
      title: serie.title,
      description: serie.description,
      thumbnail: serie.thumbnail,
      category: serie.category || "Uḍsa • Uskan",
      year: serie.year,
      rating: serie.rating,
      isDubbed: serie.isDubbed,
      episodes: serie.episodes.length ? serie.episodes.map((e) => ({ ...e })) : [emptyEpisode(0)],
    });
    document.getElementById("kabyle-series-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateEpisode = (index: number, patch: Partial<{ title: string; videoUrl: string }>) => {
    setKabyleSeriesForm((f) => ({
      ...f,
      episodes: f.episodes.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    }));
  };

  const addEpisode = () => {
    setKabyleSeriesForm((f) => ({
      ...f,
      episodes: [...f.episodes, emptyEpisode(f.episodes.length)],
    }));
  };

  const removeEpisode = (index: number) => {
    setKabyleSeriesForm((f) => ({
      ...f,
      episodes: f.episodes
        .filter((_, i) => i !== index)
        .map((e, i) => ({ ...e, id: i + 1 })),
    }));
  };

  const saveKabyleSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kabyleSeriesForm.title.trim()) return;
    const episodes = kabyleSeriesForm.episodes
      .map((ep, i) => ({ id: i + 1, title: ep.title.trim() || `Tasedmirt ${String(i + 1).padStart(2, "0")}`, videoUrl: ep.videoUrl.trim() }))
      .filter((ep) => ep.videoUrl);
    if (episodes.length === 0) {
      toast.error("Ajoutez au moins un épisode avec un lien.");
      return;
    }
    setSavingKabyleSeries(true);
    try {
      const payload = {
        id: editingKabyleSeriesId || `s-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        title: kabyleSeriesForm.title.trim(),
        description: kabyleSeriesForm.description.trim(),
        thumbnail: kabyleSeriesForm.thumbnail.trim(),
        category: kabyleSeriesForm.category.trim() || "Uḍsa • Uskan",
        year: kabyleSeriesForm.year.trim(),
        rating: Number(kabyleSeriesForm.rating) || 0,
        is_dubbed: kabyleSeriesForm.isDubbed,
        episodes,
      };

      if (editingKabyleSeriesId) {
        const { error } = await (supabase as any)
          .from("kabyle_series")
          .update(payload)
          .eq("id", editingKabyleSeriesId);
        if (error) throw error;
        toast.success("Série kabyle mise à jour !");
      } else {
        const { error } = await (supabase as any).from("kabyle_series").insert([payload]);
        if (error) throw error;
        toast.success("Série kabyle ajoutée !");
      }

      resetKabyleSeriesForm();
      invalidateKabyleSeries();
      fetchKabyleSeries();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setSavingKabyleSeries(false);
    }
  };

  const deleteKabyleSeries = async (id: string) => {
    try {
      const { error } = await (supabase as any).from("kabyle_series").delete().eq("id", id);
      if (error) throw error;
      toast.success("Série kabyle supprimée");
      if (editingKabyleSeriesId === id) resetKabyleSeriesForm();
      invalidateKabyleSeries();
      fetchKabyleSeries();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    }
  };

  const importStaticKabyleSeries = async () => {
    setImportingKabyleSeries(true);
    try {
      const rows = KABYLE_SERIES_STATIC.map((s, i) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        thumbnail: s.thumbnail,
        category: s.category,
        year: s.year,
        rating: s.rating,
        is_dubbed: s.isDubbed,
        episodes: s.episodes,
        sort_order: i,
      }));
      const { error } = await (supabase as any)
        .from("kabyle_series")
        .upsert(rows, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
      toast.success(`Contenu séries importé (${rows.length} séries).`);
      invalidateKabyleSeries();
      fetchKabyleSeries();
    } catch (err: any) {
      toast.error("Erreur d'import: " + err.message);
    } finally {
      setImportingKabyleSeries(false);
    }
  };

  const sendBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushBody.trim()) return;
    setSendingPush(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-push", {
        body: { title: pushTitle.trim(), body: pushBody.trim(), url: pushUrl.trim() || "/" },
      });
      if (error) throw error;
      toast.success(`تم إرسال الإشعار إلى ${data?.sent ?? 0} مشترك!`);
      setPushTitle("");
      setPushBody("");
      setPushUrl("/");
    } catch (err: any) {
      toast.error("تعذر إرسال الإشعار — تأكد من نشر دالة send-push في Supabase: " + (err?.message || ""));
    } finally {
      setSendingPush(false);
    }
  };

  const sqlCode = `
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

ALTER TABLE public.custom_servers
  ALTER COLUMN server_key SET NOT NULL,
  ALTER COLUMN movie_url SET NOT NULL,
  ALTER COLUMN tv_url SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS custom_servers_server_key_uidx
  ON public.custom_servers (server_key);
ALTER TABLE public.custom_servers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS player_servers_public_read ON public.custom_servers;
CREATE POLICY player_servers_public_read ON public.custom_servers
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS player_servers_admin_manage ON public.custom_servers;
CREATE POLICY player_servers_admin_manage ON public.custom_servers
  FOR ALL USING (auth.email() = 'bkbrahim960@gmail.com')
  WITH CHECK (auth.email() = 'bkbrahim960@gmail.com');

GRANT SELECT ON public.custom_servers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.custom_servers TO authenticated;

INSERT INTO public.custom_servers
  (server_key, name, url_pattern, movie_url, tv_url, type, priority, is_active)
VALUES
  ('vidrift', 'VIDRIFT',
   'https://embed.vidrift.net/embed/movie/{tmdb_id}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
   'https://embed.vidrift.net/embed/movie/{tmdb_id}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
   'https://embed.vidrift.net/embed/tv/{tmdb_id}/{season}/{episode}?brand=BNKhub&brandColor={theme}&brandLogo={logo}&watermark=1&sub=ar&showTitle=1&download=1&exit=1&controlBg=gradient&uiScale=1.25&caps=0&title={title}&poster={poster}',
   'both', 1, TRUE),
  ('cinemaos', 'CINEMAOS',
   'https://cinemaos.tech/player/{tmdb_id}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
   'https://cinemaos.tech/player/{tmdb_id}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
   'https://cinemaos.tech/player/{tmdb_id}/{season}/{episode}?language=ar&theme={theme}&subtitle=ar&sub=ar&noads=1',
   'both', 2, TRUE),
  ('vidly', 'Vidly Pro',
   'https://vidly.pro/movie/{tmdb_id}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar',
   'https://vidly.pro/movie/{tmdb_id}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar',
   'https://vidly.pro/tv/{tmdb_id}/{season}/{episode}?theme=aurora&color={theme}&autoplay=1&audioPicker=1&sub=ar&subtitle=ar&lang=ar&nextEpisode=1',
   'both', 3, TRUE)
ON CONFLICT (server_key) DO NOTHING;

-- ═══════════════════════════════════════
-- TABLE FAVORIS (Ma Liste)
-- ═══════════════════════════════════════

CREATE TABLE favorites (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tmdb_id INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  title TEXT NOT NULL,
  poster_path TEXT,
  backdrop_path TEXT,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, tmdb_id, media_type)
);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own favorites"
ON favorites FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own favorites"
ON favorites FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own favorites"
ON favorites FOR DELETE USING (auth.uid() = user_id);

-- ═══════════════════════════════════════
-- TABLE REVIEWS (Avis)
-- ═══════════════════════════════════════

CREATE TABLE reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tmdb_id INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 10) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, tmdb_id, media_type)
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tout le monde peut voir les avis" ON reviews FOR SELECT USING (true);
CREATE POLICY "Les utilisateurs peuvent poster des avis" ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Les utilisateurs peuvent supprimer leurs propres avis" ON reviews FOR DELETE USING (auth.uid() = user_id);

-- ═══════════════════════════════════════
-- TABLE LIVE CHANNELS
-- ═══════════════════════════════════════

CREATE TABLE live_channels (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Général',
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE live_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les chaînes" ON live_channels FOR SELECT USING (true);
CREATE POLICY "Admin full access" ON live_channels FOR ALL USING (auth.email() = 'bkbrahim960@gmail.com');

-- ═══════════════════════════════════════
-- TABLE SITE VISITS (Track Anonymous Visitors)
-- ═══════════════════════════════════════

CREATE TABLE site_visits (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE site_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut insérer une visite" ON site_visits FOR INSERT WITH CHECK (true);
CREATE POLICY "Tout le monde peut lire les visites" ON site_visits FOR SELECT USING (true);

-- ═══════════════════════════════════════
-- TABLE PUSH SUBSCRIPTIONS (Web Push)
-- ═══════════════════════════════════════

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_id TEXT DEFAULT 'guest',
  lang TEXT DEFAULT 'ar',
  last_visit_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can upsert push subscription" ON push_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update push subscription" ON push_subscriptions FOR UPDATE USING (true);
CREATE POLICY "Admin can read push subscriptions" ON push_subscriptions FOR SELECT USING (auth.email() = 'bkbrahim960@gmail.com');
  `.trim();

  const kabyleSqlCode = `
CREATE TABLE IF NOT EXISTS kabyle_films (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail TEXT,
  video_url TEXT NOT NULL,
  category TEXT DEFAULT 'Afilm',
  year TEXT,
  rating NUMERIC DEFAULT 4.5,
  is_dubbed BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS (Row Level Security)
ALTER TABLE kabyle_films ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tout le monde peut voir les films kabyles"
ON kabyle_films FOR SELECT USING (true);

CREATE POLICY "Seul l'admin peut gérer les films kabyles"
ON kabyle_films FOR ALL
USING (auth.email() = 'bkbrahim960@gmail.com')
WITH CHECK (auth.email() = 'bkbrahim960@gmail.com');
  `.trim();

  const kabyleSeriesSqlCode = `
CREATE TABLE IF NOT EXISTS kabyle_series (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail TEXT,
  category TEXT DEFAULT 'Uḍsa • Uskan',
  year TEXT,
  rating NUMERIC DEFAULT 4.5,
  is_dubbed BOOLEAN DEFAULT FALSE,
  episodes JSONB DEFAULT '[]'::jsonb,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS (Row Level Security)
ALTER TABLE kabyle_series ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tout le monde peut voir les séries kabyles"
ON kabyle_series FOR SELECT USING (true);

CREATE POLICY "Seul l'admin peut gérer les séries kabyles"
ON kabyle_series FOR ALL
USING (auth.email() = 'bkbrahim960@gmail.com')
WITH CHECK (auth.email() = 'bkbrahim960@gmail.com');
  `.trim();

  if (authLoading || user?.email !== "bkbrahim960@gmail.com") {
    return (
      <Layout>
        <div className="pt-32 text-center">Chargement...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-5xl pt-28 sm:pt-32 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-gradient-accent flex items-center gap-3">
              <Server className="w-8 h-8 text-accent" /> لوحة الإدارة والإحصائيات الدقيقة
            </h1>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {lastUpdated
                ? `آخر تحديث مباشر من Supabase: ${lastUpdated}`
                : "جاري المزامنة مع قاعدة البيانات..."}
            </p>
          </div>

          <button
            type="button"
            onClick={fetchStats}
            disabled={statsLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-bold transition disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${statsLoading ? "animate-spin" : ""}`} />
            تحديث الإحصائيات الآن
          </button>
        </div>

        {showSql && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 mb-8 text-red-200">
            <h2 className="flex items-center gap-2 text-xl font-semibold mb-2 text-red-400">
              <AlertTriangle className="w-6 h-6" /> يلزم تحديث جدول السيرفرات
            </h2>
            <p className="mb-4 text-sm text-red-200/80">
              افتح محرر SQL في Supabase ونفّذ السكربت التالي لإنشاء جدول السيرفرات وتفعيل صلاحيات القراءة العامة وإدارة الأدمن.
            </p>
            <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-xs text-white/90 border border-white/10 select-all">
              {sqlCode}
            </pre>
          </div>
        )}

        {/* Overview Real Audited Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className="bg-surface-card border border-border rounded-xl p-5 shadow-card-luxe">
            <div className="flex items-center justify-between mb-3">
              <Users className="w-5 h-5 text-accent" />
              <span className="text-[10px] uppercase font-bold text-muted-foreground">
                الزوار الفريدون
              </span>
            </div>
            <p className="text-3xl font-display font-bold">{stats.visitors.toLocaleString()}</p>
            <p className="text-xs text-green-400 mt-1.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> اليوم: {stats.visitorsToday} · آخر 7 أيام: {stats.visitors7d}
            </p>
          </div>

          <div className="bg-surface-card border border-border rounded-xl p-5 shadow-card-luxe">
            <div className="flex items-center justify-between mb-3">
              <Users className="w-5 h-5 text-sky-400" />
              <span className="text-[10px] uppercase font-bold text-muted-foreground">
                الحسابات المسجلة
              </span>
            </div>
            <p className="text-3xl font-display font-bold">
              {stats.registeredUsers.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground mt-1.5">
              إجمالي ملفات المستخدمين (profiles)
            </p>
          </div>

          <div className="bg-surface-card border border-border rounded-xl p-5 shadow-card-luxe">
            <div className="flex items-center justify-between mb-3">
              <Eye className="w-5 h-5 text-emerald-400" />
              <span className="text-[10px] uppercase font-bold text-muted-foreground">
                سجل المشاهدات
              </span>
            </div>
            <p className="text-3xl font-display font-bold">{stats.views.toLocaleString()}</p>
            <p className="text-xs text-emerald-400 mt-1.5">
              آخر 7 أيام (DB): {stats.views7d} · محلياً: {stats.localHistoryCount}
            </p>
          </div>

          <div className="bg-surface-card border border-border rounded-xl p-5 shadow-card-luxe">
            <div className="flex items-center justify-between mb-3">
              <Star className="w-5 h-5 text-amber-400" />
              <span className="text-[10px] uppercase font-bold text-muted-foreground">
                التقييمات الحقيقية
              </span>
            </div>
            <p className="text-3xl font-display font-bold">{stats.reviews.toLocaleString()}</p>
            <p className="text-xs text-amber-400 mt-1.5">
              متوسط التقييم: {stats.reviews > 0 ? `${stats.avgRating.toFixed(1)} / 10` : "—"}
            </p>
          </div>
        </div>

        {/* Secondary Real Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-surface-card/70 border border-border rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-pink-400" />
              <span className="text-sm font-medium text-muted-foreground">المفضلة (DB)</span>
            </div>
            <span className="text-xl font-bold">{stats.favorites}</span>
          </div>

          <div className="bg-surface-card/70 border border-border rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-red-400" />
              <span className="text-sm font-medium text-muted-foreground">القنوات المباشرة</span>
            </div>
            <span className="text-xl font-bold">{stats.liveChannels}</span>
          </div>

          <div className="bg-surface-card/70 border border-border rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Server className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium text-muted-foreground">السيرفرات المخصصة</span>
            </div>
            <span className="text-xl font-bold">{servers.length}</span>
          </div>
        </div>

        {/* Real 7-Day Activity Chart */}
        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe mb-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BarChart className="w-5 h-5 text-accent" /> النشاط الحقيقي لآخر 7 أيام (من قاعدة البيانات)
            </h2>
            <span className="text-xs text-muted-foreground">بيانات حقيقية 100%</span>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ReBarChart data={dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--bg-card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                  }}
                />
                <Legend />
                <Bar dataKey="visits" name="زيارات جديدة" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="views" name="مشاهدات" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </ReBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Database Audit & Latest Reviews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-accent" /> تدقيق جداول Supabase
            </h2>
            <div className="space-y-2.5">
              {tableAudits.map((t) => (
                <div
                  key={t.table}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface-primary border border-border/60 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    {t.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                    )}
                    <div>
                      <span className="font-medium">{t.label}</span>
                      <span className="text-[11px] text-muted-foreground font-mono block">
                        {t.table}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold font-mono text-accent">
                    {t.ok ? t.count.toLocaleString() : "غير متاح"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" /> أحدث التقييمات الفعلية
            </h2>
            {recentReviews.length === 0 ? (
              <div className="text-center py-10 text-sm text-muted-foreground">
                لا توجد تقييمات مسجلة في قاعدة البيانات حتى الآن.
              </div>
            ) : (
              <div className="space-y-3">
                {recentReviews.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-lg bg-surface-primary border border-border/60 text-sm"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono text-muted-foreground">
                        {r.media_type.toUpperCase()} #{r.tmdb_id}
                      </span>
                      <span className="text-xs font-bold text-amber-400">★ {r.rating}/10</span>
                    </div>
                    <p className="text-xs text-white/80 line-clamp-2">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Web Push Broadcast (Reaches users even when site is closed) */}
        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe mb-8">
          <h2 className="text-xl font-semibold mb-1 flex items-center gap-2">
            <Bell className="w-5 h-5 text-accent" /> إرسال إشعار Push لجميع المشتركين
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            يصل الإشعار إلى هواتف وحواسيب المشتركين حتى لو كان الموقع مغلقاً تماماً (يتطلب تفعيل جدول <code>push_subscriptions</code> ونشر دالة <code>send-push</code>).
          </p>
          <form onSubmit={sendBroadcastPush} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                عنوان الإشعار
              </label>
              <input
                required
                placeholder="مثال: فيلم جديد بدقة 4K متوفر الآن!"
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                رابط الفتح عند الضغط
              </label>
              <input
                placeholder="/ أو /movie/123"
                value={pushUrl}
                onChange={(e) => setPushUrl(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                نص الإشعار
              </label>
              <input
                required
                placeholder="شاهد أحدث الإضافات مجاناً على BNKhub..."
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={sendingPush}
                className="inline-flex items-center gap-2 bg-gradient-accent text-accent-foreground font-semibold px-6 py-2.5 rounded-lg shadow-accent hover:scale-[1.02] transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> {sendingPush ? "جاري الإرسال..." : "إرسال للجميع الآن"}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe mb-8">
          <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
            <Plus className="w-5 h-5 text-accent" /> إضافة سيرفر للمشغّل
          </h2>
          <p className="text-xs text-muted-foreground mb-5">
            استخدم قوالب HTTPS منفصلة للفيلم والمسلسل. تُستبدل المتغيرات بين الأقواس تلقائيًا عند تشغيل المحتوى.
          </p>
          <form onSubmit={addServer} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">اسم السيرفر</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: سيرفر جديد"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">نوع المحتوى</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as PlayerMediaType)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              >
                <option value="both">أفلام ومسلسلات</option>
                <option value="movie">أفلام فقط</option>
                <option value="tv">مسلسلات فقط</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">رابط الفيلم</label>
              <input
                required
                value={newMovieUrl}
                onChange={(e) => setNewMovieUrl(e.target.value)}
                placeholder="https://provider.example/movie/{tmdb_id}"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">رابط المسلسل</label>
              <input
                required
                value={newTvUrl}
                onChange={(e) => setNewTvUrl(e.target.value)}
                placeholder="https://provider.example/tv/{tmdb_id}/{season}/{episode}"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-xs"
              />
            </div>
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-muted-foreground">
                المتغيرات: <code>{"{tmdb_id}"}</code>، <code>{"{imdb_id}"}</code>، <code>{"{season}"}</code>، <code>{"{episode}"}</code>، <code>{"{title}"}</code>، <code>{"{poster}"}</code>، <code>{"{theme}"}</code>، <code>{"{logo}"}</code>
              </p>
              <button
                type="submit"
                disabled={showSql || savingServers}
                className="inline-flex items-center gap-2 bg-gradient-accent text-accent-foreground font-semibold px-5 py-2.5 rounded-lg shadow-accent transition disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> {savingServers ? "جارٍ الحفظ..." : "إضافة"}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h2 className="text-xl font-semibold">ترتيب وإعدادات السيرفرات ({servers.length})</h2>
            <button
              type="button"
              onClick={fetchServers}
              disabled={loading || savingServers}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-primary border border-border text-xs hover:border-accent/50 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> تحديث
            </button>
          </div>
          <p className="text-xs text-muted-foreground mb-5">
            الترتيب الحالي يبدأ بـ VIDRIFT ثم CINEMAOS ثم Vidly. استخدم الأسهم لتغيير الأولوية؛ التغييرات المحفوظة تُطبّق على جميع المستخدمين.
          </p>

          {loading ? (
            <div className="text-center py-8 text-muted-foreground">جارٍ تحميل السيرفرات...</div>
          ) : (
            <div className="flex flex-col gap-4">
              {[...servers].sort((a, b) => a.priority - b.priority).map((server, index, orderedServers) => {
                const isDefaultServer = DEFAULT_PLAYER_SERVERS.some(
                  (defaultServer) => defaultServer.server_key === server.server_key
                );
                return (
                  <article
                    key={server.server_key}
                    className={`p-4 rounded-xl border ${server.is_active ? "bg-surface-primary border-border" : "bg-black/20 border-white/5 opacity-70"}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg bg-accent/15 text-accent font-bold">
                          {index + 1}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {isDefaultServer ? "سيرفر أساسي" : "سيرفر مضاف"}
                        </span>
                        <label className="inline-flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={server.is_active}
                            disabled={showSql || savingServers}
                            onChange={(e) => updateServerDraft(server.server_key, { is_active: e.target.checked })}
                            className="accent-[hsl(var(--accent))]"
                          />
                          {server.is_active ? "مفعّل" : "معطّل"}
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveServer(server.server_key, -1)}
                          disabled={index === 0 || showSql || savingServers}
                          aria-label={`رفع ${server.name} في الترتيب`}
                          className="p-2 rounded-lg bg-surface-card border border-border hover:border-accent/50 disabled:opacity-30"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveServer(server.server_key, 1)}
                          disabled={index === orderedServers.length - 1 || showSql || savingServers}
                          aria-label={`خفض ${server.name} في الترتيب`}
                          className="p-2 rounded-lg bg-surface-card border border-border hover:border-accent/50 disabled:opacity-30"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveServer(server)}
                          disabled={showSql || savingServers}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent/15 border border-accent/30 text-accent text-xs font-bold disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" /> حفظ
                        </button>
                        {!isDefaultServer && (
                          <button
                            type="button"
                            onClick={() => deleteServer(server.server_key)}
                            disabled={savingServers}
                            aria-label={`حذف ${server.name}`}
                            className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">اسم السيرفر</label>
                        <input
                          value={server.name}
                          disabled={showSql || savingServers}
                          onChange={(e) => updateServerDraft(server.server_key, { name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">نوع المحتوى</label>
                        <select
                          value={server.type}
                          disabled={showSql || savingServers}
                          onChange={(e) => updateServerDraft(server.server_key, { type: e.target.value as PlayerMediaType })}
                          className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none text-sm"
                        >
                          <option value="both">أفلام ومسلسلات</option>
                          <option value="movie">أفلام فقط</option>
                          <option value="tv">مسلسلات فقط</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">قالب رابط الفيلم</label>
                        <textarea
                          rows={2}
                          value={server.movie_url}
                          disabled={showSql || savingServers}
                          onChange={(e) => updateServerDraft(server.server_key, { movie_url: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">قالب رابط المسلسل</label>
                        <textarea
                          rows={2}
                          value={server.tv_url}
                          disabled={showSql || savingServers}
                          onChange={(e) => updateServerDraft(server.server_key, { tv_url: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none font-mono text-xs"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Gestion des Films Kabyles (CRUD) ── */}
        <div className="mt-8 bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Film className="w-5 h-5 text-accent" />
              Films kabyles ({kabyleFilms.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={importStaticKabyle}
                disabled={importingKabyle || showKabyleSql}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-bold transition disabled:opacity-50"
              >
                <Upload className={`w-4 h-4 ${importingKabyle ? "animate-pulse" : ""}`} />
                {importingKabyle ? "Import en cours..." : "Importer le contenu existant"}
              </button>
              <button
                type="button"
                onClick={fetchKabyleFilms}
                disabled={kabyleLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-primary hover:bg-surface-primary/70 border border-border text-xs font-bold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${kabyleLoading ? "animate-spin" : ""}`} />
                Actualiser
              </button>
            </div>
          </div>

          {showKabyleSql && (
            <div className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
              <p className="text-sm text-amber-200 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                La table <code>kabyle_films</code> n'existe pas encore. Exécutez ce script dans Supabase
                (SQL Editor) :
              </p>
              <pre className="overflow-x-auto text-xs bg-surface-primary rounded-lg p-3 border border-border text-muted-foreground whitespace-pre">
                {kabyleSqlCode}
              </pre>
            </div>
          )}

          {/* Formulaire d'ajout / modification */}
          <form
            id="kabyle-form"
            onSubmit={saveKabyleFilm}
            className="grid md:grid-cols-2 gap-4 mb-6 p-4 rounded-xl bg-surface-primary/50 border border-border"
          >
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Titre *
              </label>
              <input
                required
                value={kabyleForm.title}
                onChange={(e) => setKabyleForm({ ...kabyleForm, title: e.target.value })}
                placeholder="Titre du film kabyle"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={kabyleForm.description}
                onChange={(e) => setKabyleForm({ ...kabyleForm, description: e.target.value })}
                placeholder="Résumé du film..."
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none resize-y"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Lien de lecture (MP4 / M3U8 / Embed) *
              </label>
              <input
                required
                value={kabyleForm.videoUrl}
                onChange={(e) => setKabyleForm({ ...kabyleForm, videoUrl: e.target.value })}
                placeholder="https://...mp4 ou https://...m3u8 ou lien embed"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Image du poster (URL)
              </label>
              <input
                value={kabyleForm.thumbnail}
                onChange={(e) => setKabyleForm({ ...kabyleForm, thumbnail: e.target.value })}
                placeholder="https://.../poster.jpg"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Catégorie
              </label>
              <input
                value={kabyleForm.category}
                onChange={(e) => setKabyleForm({ ...kabyleForm, category: e.target.value })}
                placeholder="Afilm, Uḍsa • Akalas..."
                list="kabyle-categories"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
              <datalist id="kabyle-categories">
                <option value="Afilm" />
                <option value="Uḍsa • Akalas" />
                <option value="Uḍsa • Uskan" />
                <option value="Amazruy • Tasawant" />
                <option value="Uskan • Tasawant" />
              </datalist>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Année
              </label>
              <input
                value={kabyleForm.year}
                onChange={(e) => setKabyleForm({ ...kabyleForm, year: e.target.value })}
                placeholder="2024"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Note (0 - 5)
              </label>
              <input
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={kabyleForm.rating}
                onChange={(e) => setKabyleForm({ ...kabyleForm, rating: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={kabyleForm.isDubbed}
                  onChange={(e) => setKabyleForm({ ...kabyleForm, isDubbed: e.target.checked })}
                  className="w-4 h-4 accent-[hsl(var(--accent))]"
                />
                Doublé en kabyle
              </label>
            </div>
            <div className="md:col-span-2 flex justify-end gap-3 mt-1">
              {editingKabyleId && (
                <button
                  type="button"
                  onClick={resetKabyleForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border text-sm font-semibold hover:bg-surface-primary transition"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
              <button
                type="submit"
                disabled={savingKabyle}
                className="inline-flex items-center gap-2 bg-gradient-accent text-accent-foreground font-semibold px-6 py-2.5 rounded-lg shadow-accent hover:scale-[1.02] transition disabled:opacity-50"
              >
                {editingKabyleId ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                {editingKabyleId ? "Modifier le film" : "Ajouter le film"}
              </button>
            </div>
          </form>

          {/* Liste des films */}
          {kabyleLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : kabyleFilms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground bg-surface-primary/50 rounded-lg">
              Aucun film kabyle pour le moment.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {kabyleFilms.map((film) => (
                <div
                  key={film.id}
                  className="flex items-center gap-4 p-3 rounded-lg bg-surface-primary border border-border"
                >
                  <div className="w-12 h-16 rounded-md overflow-hidden bg-surface-card shrink-0">
                    {film.thumbnail ? (
                      <img src={film.thumbnail} alt={film.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate flex items-center gap-2">
                      {film.title}
                      {film.isDubbed && (
                        <span className="text-[10px] uppercase px-2 py-0.5 bg-accent/20 text-accent rounded-full shrink-0">
                          Doublé
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center flex-wrap gap-x-3 gap-y-1">
                      {film.category && <span>{film.category}</span>}
                      {film.year && <span>{film.year}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-accent" /> {film.rating}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => editKabyleFilm(film)}
                      className="p-2 text-accent hover:bg-accent/10 rounded-lg transition"
                      title="Modifier"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteKabyleFilm(film.id)}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Gestion des Séries Kabyles (CRUD) ── */}
        <div className="mt-8 bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Film className="w-5 h-5 text-accent" />
              Séries kabyles ({kabyleSeries.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={importStaticKabyleSeries}
                disabled={importingKabyleSeries || showKabyleSeriesSql}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-bold transition disabled:opacity-50"
              >
                <Upload className={`w-4 h-4 ${importingKabyleSeries ? "animate-pulse" : ""}`} />
                {importingKabyleSeries ? "Import en cours..." : "Importer les séries existantes"}
              </button>
              <button
                type="button"
                onClick={fetchKabyleSeries}
                disabled={kabyleSeriesLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-primary hover:bg-surface-primary/70 border border-border text-xs font-bold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${kabyleSeriesLoading ? "animate-spin" : ""}`} />
                Actualiser
              </button>
            </div>
          </div>

          {showKabyleSeriesSql && (
            <div className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
              <p className="text-sm text-amber-200 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                La table <code>kabyle_series</code> n'existe pas encore. Exécutez ce script dans Supabase
                (SQL Editor) :
              </p>
              <pre className="overflow-x-auto text-xs bg-surface-primary rounded-lg p-3 border border-border text-muted-foreground whitespace-pre">
                {kabyleSeriesSqlCode}
              </pre>
            </div>
          )}

          {/* Formulaire d'ajout / modification */}
          <form
            id="kabyle-series-form"
            onSubmit={saveKabyleSeries}
            className="grid md:grid-cols-2 gap-4 mb-6 p-4 rounded-xl bg-surface-primary/50 border border-border"
          >
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Titre de la série *
              </label>
              <input
                required
                value={kabyleSeriesForm.title}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, title: e.target.value })}
                placeholder="Titre de la série kabyle"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={kabyleSeriesForm.description}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, description: e.target.value })}
                placeholder="Résumé de la série..."
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none resize-y"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Image du poster (URL)
              </label>
              <input
                value={kabyleSeriesForm.thumbnail}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, thumbnail: e.target.value })}
                placeholder="https://.../poster.jpg"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Catégorie
              </label>
              <input
                value={kabyleSeriesForm.category}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, category: e.target.value })}
                list="kabyle-series-categories"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
              <datalist id="kabyle-series-categories">
                <option value="Uḍsa • Uskan" />
                <option value="Uḍsa • Uskan n warrac" />
                <option value="Uḍsa • Imetti" />
                <option value="Uḍsa • Tazwuɣa" />
              </datalist>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Année
              </label>
              <input
                value={kabyleSeriesForm.year}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, year: e.target.value })}
                placeholder="2024"
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Note (0 - 5)
              </label>
              <input
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={kabyleSeriesForm.rating}
                onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, rating: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={kabyleSeriesForm.isDubbed}
                  onChange={(e) => setKabyleSeriesForm({ ...kabyleSeriesForm, isDubbed: e.target.checked })}
                  className="w-4 h-4 accent-[hsl(var(--accent))]"
                />
                Doublé en kabyle
              </label>
            </div>

            {/* Épisodes */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs uppercase tracking-widest text-muted-foreground">
                  Épisodes ({kabyleSeriesForm.episodes.length})
                </label>
                <button
                  type="button"
                  onClick={addEpisode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un épisode
                </button>
              </div>
              <div className="flex flex-col gap-2.5">
                {kabyleSeriesForm.episodes.map((ep, i) => (
                  <div key={i} className="flex flex-col sm:flex-row gap-2 p-2.5 rounded-lg bg-surface-primary border border-border">
                    <input
                      value={ep.title}
                      onChange={(e) => updateEpisode(i, { title: e.target.value })}
                      placeholder={`Titre de l'épisode ${i + 1}`}
                      className="sm:w-48 shrink-0 px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none text-sm"
                    />
                    <input
                      value={ep.videoUrl}
                      onChange={(e) => updateEpisode(i, { videoUrl: e.target.value })}
                      placeholder="Lien de l'épisode (MP4 / M3U8 / Embed)"
                      className="flex-1 px-3 py-2 rounded-lg bg-surface-card border border-border focus:border-accent outline-none font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeEpisode(i)}
                      disabled={kabyleSeriesForm.episodes.length <= 1}
                      className="self-end sm:self-auto p-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition disabled:opacity-30"
                      title="Supprimer l'épisode"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 mt-1">
              {editingKabyleSeriesId && (
                <button
                  type="button"
                  onClick={resetKabyleSeriesForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border text-sm font-semibold hover:bg-surface-primary transition"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
              <button
                type="submit"
                disabled={savingKabyleSeries}
                className="inline-flex items-center gap-2 bg-gradient-accent text-accent-foreground font-semibold px-6 py-2.5 rounded-lg shadow-accent hover:scale-[1.02] transition disabled:opacity-50"
              >
                {editingKabyleSeriesId ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                {editingKabyleSeriesId ? "Modifier la série" : "Ajouter la série"}
              </button>
            </div>
          </form>

          {/* Liste des séries */}
          {kabyleSeriesLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : kabyleSeries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground bg-surface-primary/50 rounded-lg">
              Aucune série kabyle pour le moment.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {kabyleSeries.map((serie) => (
                <div
                  key={serie.id}
                  className="flex items-center gap-4 p-3 rounded-lg bg-surface-primary border border-border"
                >
                  <div className="w-12 h-16 rounded-md overflow-hidden bg-surface-card shrink-0">
                    {serie.thumbnail ? (
                      <img src={serie.thumbnail} alt={serie.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate flex items-center gap-2">
                      {serie.title}
                      {serie.isDubbed && (
                        <span className="text-[10px] uppercase px-2 py-0.5 bg-accent/20 text-accent rounded-full shrink-0">
                          Doublé
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center flex-wrap gap-x-3 gap-y-1">
                      <span>{serie.episodes.length} épisodes</span>
                      {serie.category && <span>{serie.category}</span>}
                      {serie.year && <span>{serie.year}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-accent" /> {serie.rating}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => editKabyleSeries(serie)}
                      className="p-2 text-accent hover:bg-accent/10 rounded-lg transition"
                      title="Modifier"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteKabyleSeries(serie.id)}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <AdminAIAssistant />
    </Layout>
  );
};

export default Admin;
