"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { AIDiagnosisCard } from "@/components/AIDiagnosisCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthModal } from "@/components/AuthModal";
import { BodyMetricsCard } from "@/components/BodyMetricsCard";
import { BodyCompositionDialog } from "@/components/BodyCompositionDialog";
import { CravingSosDialog } from "@/components/CravingSosDialog";
import { EnergyBalanceCard } from "@/components/EnergyBalanceCard";
import { ExerciseLogDialog } from "@/components/ExerciseLogDialog";
import { FastingTracker } from "@/components/FastingTracker";
import { FloatingActionCapsule } from "@/components/FloatingActionCapsule";
import { MealLogCard } from "@/components/MealLogCard";
import { MealLogDialog } from "@/components/MealLogDialog";
import { MealPlanner } from "@/components/MealPlanner";
import { MilestoneBar } from "@/components/MilestoneBar";
import { OnboardingModal } from "@/components/OnboardingModal";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppBar } from "@/components/ui/smartisan/appbar";
import { Toast, ToastHost } from "@/components/ui/smartisan/toast";
import { useGlucoFitStore } from "@/lib/storage";
import { useProfileStore } from "@/lib/profile";
import { useAuthStore } from "@/lib/auth-store";
import { syncAll, useSyncRuntimeStore, useSyncMetaStore, applyAuthScope } from "@/lib/cloud";
import { GUEST_SCOPE, migrateLegacyKeys, onStorageQuotaExceeded } from "@/lib/persist-scope";
import { migrateLegacyImages } from "@/lib/image-migrate";
import { fmtDate } from "@/lib/utils";
import type { MealLog, MealLogPrefill, MealRecommendation } from "@/types";

/**
 * Recharts 体积较大（约占首屏 chunk 的主要部分），改为客户端按需加载：
 * ssr:false 让图表 chunk 延后到水合后拉取，首屏 HTML/JS 不再包含 Recharts。
 * loading 占位使用固定高度，避免图表挂载时引发布局跳动（CLS）。
 */
function ChartSkeleton({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <div className="animate-pulse p-5 sm:p-6">
        <div className="h-4 w-40 rounded bg-s-grey-100" />
        <div className="mt-2 h-3 w-64 rounded bg-s-grey-100" />
        <div className="mt-5 h-40 rounded-s-md bg-s-grey-200" />
      </div>
    </Card>
  );
}

const VirtualMetabolicWave = dynamic(
  () =>
    import("@/components/VirtualMetabolicWave").then((m) => m.VirtualMetabolicWave),
  { ssr: false, loading: () => <ChartSkeleton className="min-h-[360px] sm:min-h-[410px]" /> }
);

const CompositionCharts = dynamic(
  () =>
    import("@/components/CompositionCharts").then((m) => m.CompositionCharts),
  { ssr: false, loading: () => <ChartSkeleton className="min-h-[560px] sm:min-h-[620px]" /> }
);

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [bodyDialogOpen, setBodyDialogOpen] = useState(false);
  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [mealPrefill, setMealPrefill] = useState<MealLogPrefill | null>(null);
  const [exerciseDialogOpen, setExerciseDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  /** 移动端账户菜单（邮箱 + 退出登录收进头像里） */
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const mealLogs = useGlucoFitStore((s) => s.mealLogs);
  const deleteMealLog = useGlucoFitStore((s) => s.deleteMealLog);
  const profile = useProfileStore((s) => s.profile);
  const onboardingDismissed = useProfileStore((s) => s.onboardingDismissed);
  const user = useAuthStore((s) => s.user);
  const checking = useAuthStore((s) => s.checking);
  const refreshAuth = useAuthStore((s) => s.refresh);
  const signOut = useAuthStore((s) => s.signOut);
  const syncing = useSyncRuntimeStore((s) => s.syncing);
  const lastSyncAt = useSyncMetaStore((s) => s.lastSyncAt);

  useEffect(() => {
    setMounted(true);
    void (async () => {
      await refreshAuth();
      const { user: u } = useAuthStore.getState();
      // 旧版未按账号分域的 localStorage：先并入当前作用域，再切换到真实作用域
      migrateLegacyKeys(u?.id ?? GUEST_SCOPE);
      await applyAuthScope(u?.id ?? null);
      // 历史 Base64 大图转存 IndexedDB，释放 localStorage
      await migrateLegacyImages();
      // 已有会话但本机无档案（如新设备曾登录但未完成同步）：静默拉取云端建档
      if (u && !useProfileStore.getState().profile) {
        syncAll().catch(() => null);
      }
    })();
  }, [refreshAuth]);

  // 首访 Onboarding：无档案且未跳过时自动弹出（已登录用户档案应来自云端同步，不弹）。
  // 等会话探测完成（!checking）再判断，避免已登录用户在 /me 返回前闪现弹窗
  useEffect(() => {
    if (mounted && !checking && !user && !profile && !onboardingDismissed) {
      setOnboardingOpen(true);
    }
  }, [mounted, checking, user, profile, onboardingDismissed]);

  // 轻提示自动消失
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // 本地存储配额耗尽（localStorage 写入失败）：明确提示，不静默丢数据
  // 必须在 mounted 提前 return 之前注册，保证 hooks 调用顺序恒定
  useEffect(
    () =>
      onStorageQuotaExceeded(() => {
        setToast({
          ok: false,
          message: "本地存储空间已满：本次修改可能未保存，请删除旧记录或清理浏览器存储",
        });
      }),
    []
  );

  const todayMeals = useMemo(() => {
    const today = fmtDate(new Date());
    return mealLogs
      .filter((l) => fmtDate(new Date(l.timestamp)) === today)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [mealLogs]);

  const avgScore = todayMeals.length
    ? Math.round(todayMeals.reduce((s, l) => s + l.score, 0) / todayMeals.length)
    : null;

  if (!mounted) {
    // 避免 Zustand persist 在 SSR 水合时产生不匹配
    return (
      <div className="s-page flex min-h-dvh items-center justify-center">
        <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-s-lg border-s-md border-s-blue-500 s-grad-primary text-white">
          <SIcon name="activity" size={28} className="text-white" />
        </div>
      </div>
    );
  }

  const todayLabel = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  const openMealDialog = (prefill: MealLogPrefill | null = null) => {
    setMealPrefill(prefill);
    setMealDialogOpen(true);
  };

  /** 编辑已有餐记录：整条回填打卡弹窗 */
  const handleEditMeal = (log: MealLog) => {
    openMealDialog({
      id: log.id,
      timestamp: log.timestamp,
      imageUrl: log.imageUrl,
      mealType: log.mealType,
      followedSequence: log.followedSequence,
      avoidedRefinedCarb: log.avoidedRefinedCarb,
      postMealActivity: log.postMealActivity,
      energyReaction: log.energyReaction,
      satietyDuration: log.satietyDuration ?? null,
      foodSummary: log.foodSummary,
      nutrition: log.nutrition,
    });
  };

  const handleDeleteMeal = (id: string) => {
    deleteMealLog(id);
    showToast(true, "已删除该餐记录，下次同步时将自云端移除");
  };

  const handleAdoptRecommendation = (rec: MealRecommendation) => {
    openMealDialog({
      mealType: rec.mealType,
      foodSummary: `${rec.title}（${
        Array.isArray(rec.ingredients) ? rec.ingredients.join("、") : rec.ingredients
      }）`,
      nutrition: {
        calories: Math.round(rec.estimatedCalories),
        carbsG: Math.round(rec.macros.carbs),
        proteinG: Math.round(rec.macros.protein),
        fatG: Math.round(rec.macros.fat),
      },
      sourceNote: rec.recommendedSequence,
    });
  };

  const showToast = (ok: boolean, message: string) => setToast({ ok, message });

  const handleSync = async () => {
    try {
      await syncAll();
      showToast(true, "云端同步完成");
    } catch (e) {
      showToast(false, e instanceof Error ? e.message : "同步失败");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    // 切回游客作用域：避免下一账号登录时把上一账号的本机数据全量上行
    await applyAuthScope(null);
    showToast(true, "已退出登录，游客数据仍保留在本机");
  };

  return (
    <div className="min-h-dvh">
      {/* 顶栏：Smartisan AppBar 48px，标题绝对居中，右侧操作间距 18 */}
      <div className="sticky top-0 z-40 bg-s-white pt-[env(safe-area-inset-top)]">
        <AppBar
          title="GlucoFit"
          leading={
            <div className="flex h-8 w-8 items-center justify-center rounded-s-md border-s-xs border-s-blue-500 s-grad-primary text-white">
              <SIcon name="activity" size={16} />
            </div>
          }
          actions={
            <>
              <div className="hidden items-center gap-1.5 text-xs tabular text-s-grey-700 lg:flex">
                <SIcon name="calendar" size={16} className="text-s-icon" />
                <span className="whitespace-nowrap">{todayLabel}</span>
              </div>

              {/* 云同步：仅登录后显示（游客数据仅存本机，无同步语义） */}
              {user && (
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={syncing}
                  aria-label="同步数据"
                  title={
                    lastSyncAt
                      ? `上次同步 ${new Date(lastSyncAt).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}`
                      : "同步数据至云端"
                  }
                  className="hidden h-9 w-9 items-center justify-center rounded-s-md text-s-icon transition-colors duration-s-press active:text-s-grey-800 disabled:opacity-40 sm:flex"
                >
                  {syncing ? (
                    <SIcon name="loader" size={18} className="animate-spin" />
                  ) : (
                    <SIcon name="upload-cloud" size={18} />
                  )}
                </button>
              )}

              <ThemeToggle />

              <button
                type="button"
                aria-label="设置"
                title="设置"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-s-md text-s-icon transition-colors duration-s-press active:text-s-grey-800"
              >
                <SIcon name="gear" size={18} />
              </button>

              {/* 账户状态：桌面保留邮箱 pill；移动端收成首字母头像 + 下拉菜单 */}
              {user ? (
                <>
                  <div className="hidden h-[30px] items-center gap-1 rounded-s-pill border-s-xs border-s-chip-grey-border bg-s-chip-grey-bg pl-3 pr-1 sm:flex">
                    <span
                      className="max-w-[140px] truncate text-xs font-medium text-s-grey-700"
                      title={user.email}
                    >
                      {user.email}
                    </span>
                    <button
                      type="button"
                      aria-label="退出登录"
                      title="退出登录"
                      onClick={handleSignOut}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-s-icon transition-colors duration-s-press active:text-s-grey-800"
                    >
                      <SIcon name="sign-in" size={16} className="rotate-180" />
                    </button>
                  </div>
                  <div className="relative sm:hidden">
                    <button
                      type="button"
                      aria-label={`账户 ${user.email}`}
                      aria-expanded={accountMenuOpen}
                      onClick={() => setAccountMenuOpen((v) => !v)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-s-xs border-s-grey-400 bg-s-grey-100 text-xs font-bold uppercase text-s-grey-700 active:bg-s-grey-200"
                    >
                      {user.email.trim().charAt(0) || "U"}
                    </button>
                    {accountMenuOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="关闭账户菜单"
                          className="fixed inset-0 z-40 cursor-default"
                          onClick={() => setAccountMenuOpen(false)}
                        />
                        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-56 rounded-s-md border-s-md border-s-grey-400 bg-s-white p-1.5 shadow-s-card">
                          <div className="truncate px-2 py-1 text-xs text-s-grey-700" title={user.email}>
                            {user.email}
                          </div>
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 rounded-s-sm px-2 py-2.5 text-[13px] font-medium text-s-grey-800 active:bg-s-grey-200"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              void handleSignOut();
                            }}
                          >
                            <SIcon name="sign-in" size={16} className="rotate-180" />
                            退出登录
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <Button
                  size="sm"
                  className="h-9 px-3"
                  onClick={() => setAuthOpen(true)}
                  disabled={checking}
                >
                  <SIcon name="sign-in" size={16} />
                  <span className="hidden sm:inline">登录 / 注册</span>
                </Button>
              )}
            </>
          }
        />
      </div>

      {/* 仪表盘：Bento Grid —— 移动端单列，md+ 双列便当盒 */}
      <main className="mx-auto w-full max-w-[1120px] px-3 pb-32 pt-3.5 md:px-6 md:pb-28 md:pt-5">
        {/* 减重里程碑条（建档后常驻顶部） */}
        {profile && (
          <div className="mb-3.5 animate-fade-up">
            <MilestoneBar />
          </div>
        )}

        {/* v3.0 核心：虚拟血糖/胰岛素潮汐引擎（代谢数字孪生） */}
        <div className="mb-3.5 animate-fade-up [animation-delay:60ms]">
          <VirtualMetabolicWave />
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* 左列：代谢监控与即时状态 */}
          <div className="flex flex-col gap-3.5">
            <FastingTracker />
            <EnergyBalanceCard />

            {/* 今日饮食记录卡片流 */}
            <Card className="flex flex-col">
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="space-y-1.5">
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-s-md bg-s-blue-100 text-s-info-text">
                      <SIcon name="utensils" size={16} />
                    </span>
                    今日餐食稳糖追踪
                  </CardTitle>
                  <CardDescription>
                    {todayMeals.length > 0
                      ? `${todayMeals.length} 次进食 · 平均稳糖分 ${avgScore} 分`
                      : "今日尚无打卡记录"}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col p-0">
                {todayMeals.length === 0 ? (
                  <div className="m-5 flex flex-1 flex-col items-center justify-center gap-3 rounded-s-md border-s-xs border-dashed border-s-grey-400 py-10 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-s-grey-100">
                      <SIcon name="utensils" size={20} className="text-s-icon" />
                    </span>
                    <p className="max-w-[260px] text-[13px] leading-relaxed text-s-grey-700">
                      点击右下角「记饮食」打卡，支持拍照识别与语音快记
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-s-grey-200">
                    {todayMeals.map((log) => (
                      <MealLogCard
                        key={log.id}
                        log={log}
                        onEdit={handleEditMeal}
                        onDelete={handleDeleteMeal}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 热量预算 + AI 控糖三餐推荐（紧随餐食记录的使用动线） */}
            <MealPlanner
              onAdopt={handleAdoptRecommendation}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </div>

          {/* 右列：体征趋势与智能分析 */}
          <div className="flex flex-col gap-3.5">
            <BodyMetricsCard />
            <AIDiagnosisCard />
            <CompositionCharts />
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-s-grey-700 sm:text-xs">
          控糖理念：进食顺序 蔬菜 → 蛋白脂肪 → 慢碳 · 餐后 30 分钟内激活肌肉泵（散步 / 提踵）· 热量赤字 300-500 kcal · 关注脂肪量下降与蛋白质量维持
        </p>
      </main>

      {/* 右下角常驻悬浮胶囊动作条 */}
      <FloatingActionCapsule
        onOpenMeal={() => openMealDialog()}
        onOpenExercise={() => setExerciseDialogOpen(true)}
        onOpenBody={() => setBodyDialogOpen(true)}
        onOpenSos={() => setSosOpen(true)}
      />

      {/* 同步结果轻提示 */}
      {toast && (
        <ToastHost>
          <Toast
            tone={toast.ok ? "default" : "danger"}
            className="pointer-events-auto max-w-[92vw] gap-2 whitespace-normal px-4 py-2.5 text-left text-[13px]"
          >
            <span className="truncate">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="关闭提示"
              className="shrink-0 opacity-70"
            >
              <SIcon name="close" size={16} />
            </button>
          </Toast>
        </ToastHost>
      )}

      {/* 全局弹窗 */}
      <BodyCompositionDialog open={bodyDialogOpen} onOpenChange={setBodyDialogOpen} />
      <MealLogDialog
        open={mealDialogOpen}
        onOpenChange={setMealDialogOpen}
        prefill={mealPrefill}
      />
      <ExerciseLogDialog open={exerciseDialogOpen} onOpenChange={setExerciseDialogOpen} />
      <CravingSosDialog open={sosOpen} onOpenChange={setSosOpen} />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onOpenOnboarding={() => setOnboardingOpen(true)}
      />
      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
      <OnboardingModal open={onboardingOpen} onOpenChange={setOnboardingOpen} />
    </div>
  );
}
