import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { getMyProfile } from "@/services/profile";
import { useSettings } from "@/context/SettingsContext";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, LogOut, Bell, Tablet, Lock, Pencil } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { KidsPinModal } from "@/components/ui/KidsPinModal";
import { useAuthPath } from "@/hooks/useAuthPath";
import {
  isNotificationsEnabled,
  requestNotificationPermission,
  sendLocalNotification,
  sendInactivityReminder,
  setNotificationsEnabledPref,
  syncVisitWithServiceWorker,
} from "@/services/notifications";

export const SmileSVG = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full opacity-90 drop-shadow-sm" fill="none">
    <path d="M 30 65 Q 50 80 70 65" stroke="white" strokeWidth="8" strokeLinecap="round" />
    <circle cx="35" cy="40" r="7" fill="white" />
    <circle cx="65" cy="40" r="7" fill="white" />
  </svg>
);

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { t, lang } = useLanguage();
  const { kidsMode, setKidsMode, kidsPin, setKidsPin } = useSettings();
  const authPath = useAuthPath();

  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinMode, setPinMode] = useState<"set" | "verify">("set");
  const [pendingKidsMode, setPendingKidsMode] = useState<boolean | null>(null);
  const [notifEnabled, setNotifEnabled] = useState<boolean>(() => isNotificationsEnabled());

  const handleToggleNotifications = async (val: boolean) => {
    if (val) {
      const granted = await requestNotificationPermission();
      setNotifEnabled(granted);
      if (granted) {
        syncVisitWithServiceWorker(lang);
        await sendLocalNotification({
          title: lang === "ar" ? "تم تفعيل إشعارات BNKhub!" : "Notifications BNKhub activées !",
          body:
            lang === "ar"
              ? "ستصلك تنبيهات عند صدور حلقات جديدة من مسلسلاتك المفضلة."
              : "Vous recevrez des alertes pour les nouveaux épisodes de vos séries.",
          url: "/",
        });
      } else {
        toast.error(
          lang === "ar"
            ? "يرجى السماح بالإشعارات من إعدادات المتصفح"
            : "Veuillez autoriser les notifications dans votre navigateur"
        );
      }
    } else {
      setNotificationsEnabledPref(false);
      syncVisitWithServiceWorker(lang);
      setNotifEnabled(false);
      toast.info(lang === "ar" ? "تم إيقاف الإشعارات" : "Notifications désactivées");
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      setLoading(false);
      return;
    }
    if (!user) return;

    const timeout = setTimeout(() => setLoading(false), 5000);

    getMyProfile(user.id)
      .then((p) => {
        if (p) {
          setUsername(p.username ?? "");
        }
      })
      .catch((err) => console.error("Profile fetch error:", err))
      .finally(() => {
        clearTimeout(timeout);
        setLoading(false);
      });

    return () => clearTimeout(timeout);
  }, [user, authLoading]);

  const handleKidsModeToggle = (newVal: boolean) => {
    if (newVal === false && kidsPin) {
      setPendingKidsMode(newVal);
      setPinMode("verify");
      setPinModalOpen(true);
    } else if (newVal === true && !kidsPin) {
      setPendingKidsMode(newVal);
      setPinMode("set");
      setPinModalOpen(true);
    } else {
      setKidsMode(newVal);
    }
  };

  const handlePinSuccess = (pin?: string) => {
    if (pinMode === "set" && pendingKidsMode !== null && pin) {
      setKidsPin(pin);
      setKidsMode(pendingKidsMode);
      setPendingKidsMode(null);
    } else if (pinMode === "set" && pendingKidsMode === null && pin) {
      setKidsPin(pin);
    } else if (pendingKidsMode !== null) {
      setKidsMode(pendingKidsMode);
      setPendingKidsMode(null);
    }
    setPinModalOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success(t("profile_signout_success"));
    navigate("/");
  };

  if (!authLoading && !user) {
    return (
      <Layout>
        <div className="container max-w-2xl pt-28 pb-20">
          <div className="bg-surface-card/60 backdrop-blur-xl border border-border rounded-2xl p-6 md:p-8 shadow-card-luxe animate-fade-slide-up transform-gpu will-change-transform">
            <h1 className="font-display text-3xl text-gradient-accent mb-6">{t("profile_title")}</h1>

            {/* Sign-in prompt */}
            <div className="mb-8 p-4 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{t("profile_signin_prompt")}</p>
              <Link
                to={authPath}
                className="inline-flex items-center gap-2 bg-accent text-accent-foreground font-semibold px-5 py-2 rounded-full text-sm"
              >
                {t("profile_signin_cta")}
              </Link>
            </div>
            
            {/* Kids Mode */}
            <div className="mb-6 flex items-center justify-between p-4 rounded-xl bg-surface-primary border border-border">
              <div>
                <p className="text-sm font-semibold">{t("profile_kids_mode") || "Mode Enfants"}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("profile_kids_mode_desc") || "Filtrer le contenu non adapté aux plus jeunes"}</p>
              </div>
              <Switch
                checked={kidsMode}
                onCheckedChange={handleKidsModeToggle}
                className="data-[state=checked]:bg-accent"
              />
            </div>

            {/* Notifications (Guest) */}
            <div className="mb-4 flex flex-col gap-3 p-4 rounded-xl bg-surface-primary border border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Bell className="w-4 h-4 text-accent" />
                    {t("profile_notifications") || "Notifications"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {lang === "ar"
                      ? "تنبيهات الحلقات الجديدة وتذكير الزيارة اليومية"
                      : t("profile_notifications_desc") || "Recevoir des alertes pour les nouveautés"}
                  </p>
                </div>
                <Switch
                  checked={notifEnabled}
                  onCheckedChange={handleToggleNotifications}
                  className="data-[state=checked]:bg-accent"
                />
              </div>
              {notifEnabled && (
                <button
                  type="button"
                  onClick={() => sendInactivityReminder(lang)}
                  className="text-xs text-accent hover:text-accent/80 self-end underline underline-offset-4"
                >
                  {lang === "ar" ? "تجربة إشعار التذكير اليومي" : "Tester le rappel quotidien"}
                </button>
              )}
            </div>
          </div>
        </div>
        <KidsPinModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          onSuccess={handlePinSuccess}
          mode={pinMode}
          currentPin={kidsPin}
        />
      </Layout>
    );
  }

  if (loading || authLoading) {
    return (
      <Layout>
        <div className="container pt-28 pb-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-2xl pt-28 pb-20">
        <div className="bg-surface-card/60 backdrop-blur-xl border border-border rounded-2xl p-6 md:p-8 shadow-card-luxe animate-fade-slide-up transform-gpu will-change-transform">
          <div className="flex items-center justify-between mb-8">
            <h1 className="font-display text-3xl text-gradient-accent">{t("profile_title")}</h1>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-destructive transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {t("profile_signout")}
            </button>
          </div>

          {/* Avatar Display */}
          <div className="mb-10 flex justify-center">
            <div className="relative w-32 h-32 rounded-full overflow-hidden shadow-glow ring-4 ring-accent ring-offset-4 ring-offset-background bg-accent">
              <SmileSVG />
            </div>
          </div>

          {/* Pseudo (Read-only) */}
          <div className="mb-10">
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
              {t("profile_username")}
            </p>
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-primary border border-border">
              <span className="font-semibold text-foreground">{username || user?.email}</span>
              <Lock className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              {lang === "ar" ? "لا يمكن تغيير اسم المستخدم بعد إنشاء الحساب." : "Username cannot be changed after account creation."}
            </p>
          </div>

          {/* Kids Mode */}
          <div className="mb-6 flex flex-col gap-3 p-4 rounded-xl bg-surface-primary border border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{t("profile_kids_mode") || "Mode Enfants"}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("profile_kids_mode_desc") || "Filtrer le contenu non adapté aux plus jeunes"}</p>
              </div>
              <Switch
                checked={kidsMode}
                onCheckedChange={handleKidsModeToggle}
                className="data-[state=checked]:bg-accent"
              />
            </div>
            {kidsPin && (
              <button
                onClick={() => {
                  setPinMode("set");
                  setPendingKidsMode(null);
                  setPinModalOpen(true);
                }}
                className="text-xs text-accent hover:text-accent/80 flex items-center gap-1 self-end"
              >
                <Pencil className="w-3 h-3" /> تغيير الرقم السري
              </button>
            )}
          </div>

          {/* Notifications */}
          <div className="mb-6 flex flex-col gap-3 p-4 rounded-xl bg-surface-primary border border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold flex items-center gap-2">
                  <Bell className="w-4 h-4 text-accent" />
                  {t("profile_notifications") || "Notifications"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {lang === "ar"
                    ? "تنبيهات الحلقات الجديدة وتذكير الزيارة اليومية"
                    : t("profile_notifications_desc") || "Recevoir des alertes pour les nouveautés"}
                </p>
              </div>
              <Switch
                checked={notifEnabled}
                onCheckedChange={handleToggleNotifications}
                className="data-[state=checked]:bg-accent"
              />
            </div>
            {notifEnabled && (
              <button
                type="button"
                onClick={() => sendInactivityReminder(lang)}
                className="text-xs text-accent hover:text-accent/80 self-end underline underline-offset-4"
              >
                {lang === "ar" ? "تجربة إشعار التذكير اليومي" : "Tester le rappel quotidien"}
              </button>
            )}
          </div>

          {/* Remote Control Pairing */}
          <div className="p-6 rounded-2xl bg-surface-primary border border-border flex flex-col md:flex-row items-center gap-6 animate-fade-in">
            <div className="bg-white p-3 rounded-xl shadow-glow">
              <QRCodeSVG
                value={`${window.location.origin}/remote?session=${(window as any).tvSessionId || 'default'}`}
                size={100}
              />
            </div>
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-lg font-bold flex items-center justify-center md:justify-start gap-2 mb-2">
                <Tablet className="w-5 h-5 text-accent" />
                {lang === "ar" ? "تحويل الهاتف إلى ريموت" : "Phone as Remote"}
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                {lang === "ar"
                  ? "امسح الكود بهاتفك للتحكم في التلفاز والكتابة بسهولة."
                  : "Scan this code with your phone to control the TV and type easily."}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-bold text-accent">
                SESSION ID: {(window as any).tvSessionId || '...'}
              </div>
            </div>
          </div>

        </div>
      </div>
      <KidsPinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onSuccess={handlePinSuccess}
        mode={pinMode}
        currentPin={kidsPin}
      />
    </Layout>
  );
};

export default ProfilePage;
