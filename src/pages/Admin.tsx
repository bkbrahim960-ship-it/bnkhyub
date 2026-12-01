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

interface CustomServer {
  id: string;
  name: string;
  url_pattern: string;
  type: "movie" | "tv" | "both";
  created_at: string;
}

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
  const [newUrlPattern, setNewUrlPattern] = useState("");
  const [newType, setNewType] = useState<"movie" | "tv" | "both">("both");

  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushUrl, setPushUrl] = useState("/");
  const [sendingPush, setSendingPush] = useState(false);

  // Vérifier l'admin
  useEffect(() => {
    if (!authLoading && user?.email !== "bkbrahim960@gmail.com") {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  const fetchServers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("custom_servers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        if (error.code === "42P01") {
          setShowSql(true);
        } else {
          throw error;
        }
      } else {
        setServers((data as CustomServer[]) || []);
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Erreur lors de la récupération des serveurs: " + err.message);
    } finally {
      setLoading(false);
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
    }
  }, [user, fetchServers, fetchStats]);

  const addServer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newUrlPattern) return;

    try {
      const { error } = await supabase
        .from("custom_servers")
        .insert([{ name: newName, url_pattern: newUrlPattern, type: newType }]);
      if (error) throw error;

      toast.success("Serveur ajouté avec succès !");
      setNewName("");
      setNewUrlPattern("");
      fetchServers();
      fetchStats();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    }
  };

  const deleteServer = async (id: string) => {
    try {
      const { error } = await supabase.from("custom_servers").delete().eq("id", id);
      if (error) throw error;
      toast.success("Serveur supprimé");
      fetchServers();
      fetchStats();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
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
CREATE TABLE custom_servers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  url_pattern TEXT NOT NULL,
  type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS (Row Level Security)
ALTER TABLE custom_servers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tout le monde peut voir les serveurs" 
ON custom_servers FOR SELECT USING (true);

CREATE POLICY "Seul l'admin peut ajouter des serveurs" 
ON custom_servers FOR INSERT 
WITH CHECK (auth.email() = 'bkbrahim960@gmail.com');

CREATE POLICY "Seul l'admin peut modifier/supprimer des serveurs" 
ON custom_servers FOR ALL 
USING (auth.email() = 'bkbrahim960@gmail.com');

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
              <AlertTriangle className="w-6 h-6" /> Configuration Requise
            </h2>
            <p className="mb-4 text-sm text-red-200/80">
              La table <code>custom_servers</code> n'existe pas dans votre base de données Supabase.
              Pour pouvoir ajouter des serveurs, veuillez exécuter le code SQL suivant dans l'éditeur SQL de votre tableau de bord Supabase :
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

        {/* Add Custom Server */}
        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe mb-8">
          <h2 className="text-xl font-semibold mb-4">Ajouter un nouveau serveur de streaming</h2>
          <form onSubmit={addServer} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Nom du Serveur
              </label>
              <input
                required
                placeholder="Ex: Mon Serveur VIP"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none"
              >
                <option value="both">Films et Séries</option>
                <option value="movie">Films Uniquement</option>
                <option value="tv">Séries Uniquement</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Format d'URL
              </label>
              <p className="text-xs text-muted-foreground mb-2">
                Utilisez <code>{"{imdb}"}</code>, <code>{"{tmdb}"}</code>, <code>{"{s}"}</code> (saison) et{" "}
                <code>{"{e}"}</code> (épisode). Exemple:{" "}
                <code>https://serveur.com/embed/{"{imdb}"}</code>
              </p>
              <input
                required
                placeholder="https://serveur.com/embed/{imdb}/{s}/{e}"
                value={newUrlPattern}
                onChange={(e) => setNewUrlPattern(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-surface-primary border border-border focus:border-accent outline-none font-mono text-sm"
              />
            </div>
            <div className="md:col-span-2 flex justify-end mt-2">
              <button
                type="submit"
                disabled={showSql}
                className="inline-flex items-center gap-2 bg-gradient-accent text-accent-foreground font-semibold px-6 py-2.5 rounded-lg shadow-accent hover:scale-[1.02] transition disabled:opacity-50"
              >
                <Plus className="w-5 h-5" /> Ajouter
              </button>
            </div>
          </form>
        </div>

        <div className="bg-surface-card border border-border rounded-xl p-6 shadow-card-luxe">
          <h2 className="text-xl font-semibold mb-4">Serveurs personnalisés ({servers.length})</h2>

          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : servers.length === 0 && !showSql ? (
            <div className="text-center py-8 text-muted-foreground bg-surface-primary/50 rounded-lg">
              Aucun serveur ajouté pour le moment.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {servers.map((server) => (
                <div
                  key={server.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-surface-primary border border-border"
                >
                  <div>
                    <div className="font-semibold">
                      {server.name}{" "}
                      <span className="text-xs uppercase px-2 py-0.5 ml-2 bg-accent/20 text-accent rounded-full">
                        {server.type}
                      </span>
                    </div>
                    <div className="text-sm font-mono text-muted-foreground mt-1">
                      {server.url_pattern}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteServer(server.id)}
                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition"
                    title="Supprimer"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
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
