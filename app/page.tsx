"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  GlassStage,
  GlassSurface,
  GlassScrollEdge,
} from "@pavlonekrasov/liquid-glass-web";
import type { ResolvedGlassTier } from "@pavlonekrasov/liquid-glass-web";
import dynamic from "next/dynamic";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { useIsDark } from "@/lib/use-is-dark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BodyMetricsCard } from "@/components/BodyMetricsCard";
import { EnergyBalanceCard } from "@/components/EnergyBalanceCard";
import { FastingTracker } from "@/components/FastingTracker";
import { FloatingActionCapsule } from "@/components/FloatingActionCapsule";
import { MealLogCard } from "@/components/MealLogCard";
import { MealPlanner } from "@/components/MealPlanner";
import { MilestoneBar } from "@/components/MilestoneBar";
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
      <div className="animate-shimmer p-5 sm:p-6">
        <div className="h-4 w-40 rounded skeleton-sheen" />
        <div className="mt-2 h-3 w-64 rounded skeleton-sheen" />
        <div className="animate-shimmer mt-5 h-40 rounded-s-md skeleton-sheen" />
      </div>
    </Card>
  );
}

/**
 * 首屏骨架（mounted 门控期间，服务端直出）：与真实布局同容器、同间距、
 * 同卡片高度（高度为本地实测：桌面 1440 / 移动 390，种档案态），
 * 骨架块在 FCP 即绘制成为 LCP，切换真实内容时不产生 CLS。
 * 纯静态 JSX，不读 store / 浏览器 API；灰块用 s-grey token 适配明暗。
 */
function HomeSkeleton() {
  return (
    <div className="s-page relative min-h-dvh">
      <div aria-hidden className="s-page-aurora pointer-events-none absolute inset-0" />
      <p role="status" className="sr-only">
        加载中
      </p>
      <div aria-hidden="true">
        {/* 顶栏占位：与玻璃顶栏同高 52px，logo + 字样保留品牌识别 */}
        <div
          className="fixed inset-x-0 top-0 z-50"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          <div className="flex h-[52px] items-center gap-2.5 px-3 md:px-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] s-grad-primary text-white shadow-[0_6px_16px_rgba(53,99,232,0.35)]">
              <SIcon name="activity" size={16} />
            </div>
            <span className="text-base font-semibold text-s-grey-900">
              GlucoFit
            </span>
            <div className="ml-auto flex items-center gap-2">
              <div className="h-[34px] w-[34px] animate-shimmer rounded-full skeleton-sheen" />
              <div className="h-[34px] w-[34px] animate-shimmer rounded-full skeleton-sheen" />
              <div className="h-[34px] w-20 animate-shimmer rounded-s-pill skeleton-sheen" />
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1120px] px-3 pb-40 pt-[calc(3.25rem+env(safe-area-inset-top)+0.625rem)] md:px-6 md:pb-36 md:pt-[calc(3.25rem+env(safe-area-inset-top)+0.375rem)]">
          {/* 里程碑条占位（真实高度：移动 116 / 桌面 70） */}
          <div className="mb-2">
            <Card className="h-[116px] md:h-[70px]">
              <div className="animate-shimmer p-4">
                <div className="animate-shimmer h-4 w-48 rounded skeleton-sheen" />
                <div className="animate-shimmer mt-3 h-2.5 w-full rounded-s-pill skeleton-sheen" />
                <div className="animate-shimmer mt-3 h-3 w-64 rounded skeleton-sheen md:hidden" />
              </div>
            </Card>
          </div>

          {/* 潮汐卡占位（真实高度：移动 371 / 桌面 316） */}
          <div className="mb-2">
            <Card className="h-[371px] md:h-[316px]">
              <div className="p-5 sm:p-6">
                <CardTitle>代谢数字孪生 · 血糖/胰岛素潮汐</CardTitle>
                <CardDescription>
                  虚拟 CGM 实时推演 · 未来 3 小时预测（虚线）
                </CardDescription>
                <div className="mt-5 h-44 animate-shimmer rounded-s-md skeleton-sheen md:h-40" />
                <div className="mt-4 flex gap-2">
                  <div className="animate-shimmer h-6 w-28 rounded-s-pill skeleton-sheen" />
                  <div className="animate-shimmer h-6 w-28 rounded-s-pill skeleton-sheen" />
                  <div className="animate-shimmer hidden h-6 w-24 rounded-s-pill skeleton-sheen sm:block" />
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <div className="flex flex-col gap-3.5">
              {/* 断食卡占位（真实高度：移动 370 / 桌面 362） */}
              <Card className="h-[370px] md:h-[362px]">
                <div className="p-5 sm:p-6">
                  <CardTitle>断食进度</CardTitle>
                  <CardDescription>间歇断食</CardDescription>
                  <div className="mx-auto mt-6 h-32 w-32 animate-shimmer rounded-full skeleton-sheen" />
                  <div className="animate-shimmer mx-auto mt-6 h-4 w-48 rounded skeleton-sheen" />
                  <div className="animate-shimmer mt-5 h-10 w-full rounded-s-pill skeleton-sheen" />
                </div>
              </Card>
              {/* 能量卡占位（真实高度：移动 327 / 桌面 335） */}
              <Card className="h-[327px] md:h-[335px]">
                <div className="p-5 sm:p-6">
                  <CardTitle>今日热量收支</CardTitle>
                  <CardDescription>
                    净热量 = 摄入 − (静态 TDEE + 运动消耗)
                  </CardDescription>
                  <div className="mx-auto mt-6 h-32 w-32 animate-shimmer rounded-full skeleton-sheen" />
                  <div className="mt-6 grid grid-cols-3 gap-2">
                    <div className="animate-shimmer h-12 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-12 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-12 rounded-s-md skeleton-sheen" />
                  </div>
                </div>
              </Card>
            </div>
            {/* 右列首卡占位（桌面 376，移动端在首屏以下不做） */}
            <div className="hidden flex-col gap-3.5 md:flex">
              <Card className="h-[376px]">
                <div className="p-5 sm:p-6">
                  <CardTitle>体脂秤最新状态</CardTitle>
                  <CardDescription>身体成分与代谢评估</CardDescription>
                  <div className="mt-5 grid grid-cols-4 gap-2">
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                    <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
                  </div>
                  <div className="animate-shimmer mt-5 h-16 rounded-s-md skeleton-sheen" />
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

const VirtualMetabolicWave = dynamic(
  () =>
    import("@/components/VirtualMetabolicWave").then((m) => m.VirtualMetabolicWave),
  { ssr: false, loading: () => <ChartSkeleton className="min-h-[306px] sm:min-h-[316px]" /> }
);

const CompositionCharts = dynamic(
  () =>
    import("@/components/CompositionCharts").then((m) => m.CompositionCharts),
  { ssr: false, loading: () => <ChartSkeleton className="min-h-[560px] sm:min-h-[620px]" /> }
);

/**
 * 弹窗组件关闭时不渲染内容，改为按需加载：首屏 JS 不再包含 7 个弹窗
 * 及其依赖（图片上传、语音等），降低水合与首绘延迟。ssr:false 与图表一致；
 * OnboardingModal 首访自动打开时 chunk 加载完即弹出，行为不变。
 */
const AuthModal = dynamic(
  () => import("@/components/AuthModal").then((m) => m.AuthModal),
  { ssr: false }
);

const BodyCompositionDialog = dynamic(
  () =>
    import("@/components/BodyCompositionDialog").then(
      (m) => m.BodyCompositionDialog
    ),
  { ssr: false }
);

const CravingSosDialog = dynamic(
  () =>
    import("@/components/CravingSosDialog").then((m) => m.CravingSosDialog),
  { ssr: false }
);

const ExerciseLogDialog = dynamic(
  () =>
    import("@/components/ExerciseLogDialog").then(
      (m) => m.ExerciseLogDialog
    ),
  { ssr: false }
);

const MealLogDialog = dynamic(
  () => import("@/components/MealLogDialog").then((m) => m.MealLogDialog),
  { ssr: false }
);

const OnboardingModal = dynamic(
  () =>
    import("@/components/OnboardingModal").then((m) => m.OnboardingModal),
  { ssr: false }
);

const SettingsDialog = dynamic(
  () =>
    import("@/components/SettingsDialog").then((m) => m.SettingsDialog),
  { ssr: false }
);

/**
 * AI 洞察卡延后挂载：它的文本块是首屏最大 contentful 元素（实测面积
 * 16779px²），随真实内容约 2 秒绘制并成为 LCP。改为 dynamic 懒加载 +
 * requestIdleCallback 空闲时挂载，让它退出首屏关键渲染批次；延后期间
 * 渲染等高占位（实测高度：移动 411 / 桌面 329，种档案态），占位只放
 * 小标题文本 + 灰块，不放大文本块，避免占位本身成为 LCP。真实卡有
 * 缓存报告时可能更高，占位用固定高度、真实卡自然生长（挂载时多在
 * 首屏下半部/折叠以下，不产生可见跳版）。
 */
function AIDiagnosisPlaceholder() {
  return (
    <Card className="h-[411px] md:h-[329px]" aria-hidden="true">
      <div className="p-5 sm:p-6">
        <CardTitle>AI 代谢诊断</CardTitle>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
          <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
          <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
          <div className="animate-shimmer h-16 rounded-s-md skeleton-sheen" />
        </div>
        <div className="animate-shimmer mt-4 h-24 rounded-s-md skeleton-sheen" />
      </div>
    </Card>
  );
}

const AIDiagnosisCard = dynamic(
  () =>
    import("@/components/AIDiagnosisCard").then((m) => m.AIDiagnosisCard),
  // chunk 加载期间继续占位，否则卡片塌陷把下方图表顶进视口产生 CLS
  { ssr: false, loading: () => <AIDiagnosisPlaceholder /> }
);

function DeferredAIDiagnosisCard() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const show = () => {
      if (!cancelled) setReady(true);
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(show, { timeout: 2000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = setTimeout(show, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (ready) return <AIDiagnosisCard />;

  return <AIDiagnosisPlaceholder />;
}

/** 玻璃浮层：Tier 0（html-in-canvas）下 Chrome 已是视口层，用 absolute；其余 tier 用 fixed。
    zIndex 40（第三轮从 60 下调）：弹窗遮罩与内容都是 z-50，玻璃层必须在弹窗之下，
    否则手机端底部抽屉式弹窗的底部按钮会被悬浮 Dock 盖住、点不到（实测：390px 下
    引导弹窗的“稍后”按钮被 Dock 的“记运动”按钮拦截）。下调后弹窗打开时 Dock 与顶栏
    会被遮罩正常压暗、不可点，符合弹窗语义；Toast（页面内 z-50）仍在玻璃层之上。 */
const glassOverlay = (tier: ResolvedGlassTier | null): CSSProperties => ({
  position: tier === "html-in-canvas" ? "absolute" : "fixed",
  inset: 0,
  zIndex: 40,
  pointerEvents: "none",
});

export default function Home() {
  const isDark = useIsDark();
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
  /** 当前液态玻璃渲染 tier（决定 Chrome 浮层用 fixed 还是 absolute） */
  const [glassTier, setGlassTier] = useState<ResolvedGlassTier | null>(null);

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
    // 避免 Zustand persist 在 SSR 水合时产生不匹配；门控期间渲染与真实
    // 首屏对齐的静态骨架屏（服务端直出），骨架块 FCP 即绘制成为 LCP
    return <HomeSkeleton />;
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

  // 液态玻璃：engine 固定 "svg-backdrop"（Tier 1），而不是 skill 默认的 "auto"。
  // 实测结论（Chromium 160，Tier 0 html-in-canvas 已激活）：
  // - Tier 0 下页面背景变纯黑（body 的 #f5f5f5 不会画进 stage 的 canvas 场景）；
  // - Tier 0 把滚动收进 stage 内部的滚动容器，window.scrollTo / window scroll 监听全部失效
  //   （回到顶部按钮永远不出现），而本页的 FloatingActionCapsule 依赖 window 滚动；
  // - Tier 0 下滚动后顶栏玻璃重绘发糊，标题/操作对比度明显下降。
  // Tier 1 在 Chromium 上仍是真实折射 + polySmin 融合，且保持窗口滚动与正常背景；
  // 库自身的 resolveEngineTier 会在不支持 backdrop 的浏览器（Safari/Firefox）上
  // 回退到 svg-content（Tier 2），所以强制该偏好是跨浏览器安全的。
  // 等上游修好 Tier 0 的背景/滚动问题后，可再改回 "auto"。
  return (
    <GlassStage engine="svg-backdrop" adaptiveContrast={false} onTierChange={setGlassTier}>
      <div className="relative min-h-dvh">
      {/* 顶部氛围光（第三轮，第四轮加强）：一层蓝色光晕，只在页面顶部约 480px，
          给静止的顶栏玻璃一点可折射的内容变化；随页面滚动，不影响可读性 */}
      <div aria-hidden className="s-page-aurora pointer-events-none absolute inset-0" />
      {/* 顶栏已移入下方的 <GlassStage.Chrome>（液态玻璃），不再是 sticky 白条 */}
      {/* 仪表盘：Bento Grid —— 移动端单列，md+ 双列便当盒 */}
      <main className="mx-auto w-full max-w-[1120px] px-3 pb-40 pt-[calc(3.25rem+env(safe-area-inset-top)+0.625rem)] md:px-6 md:pb-36 md:pt-[calc(3.25rem+env(safe-area-inset-top)+0.375rem)]">
        {/* 减重里程碑条（建档后常驻顶部） */}
        {profile && (
          <div className="mb-2 animate-fade-up">
            <MilestoneBar />
          </div>
        )}

        {/* v3.0 核心：虚拟血糖/胰岛素潮汐引擎（代谢数字孪生） */}
        <div className="mb-2 animate-fade-up [animation-delay:60ms]">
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
                    <span className="s-icon-tile">
                      <SIcon name="utensils" size={18} />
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
                  <div className="s-empty m-5 flex-1">
                    <span className="s-empty-icon">
                      <SIcon name="utensils" size={22} />
                    </span>
                    <p className="s-empty-title">今日尚无餐食记录</p>
                    <p className="s-empty-desc">
                      点击底部「记饮食」打卡，支持拍照识别与语音快记
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--s-mat-hairline)]">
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
            <DeferredAIDiagnosisCard />
            <CompositionCharts />
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-s-grey-800">
          控糖理念：进食顺序 蔬菜 → 蛋白脂肪 → 慢碳 · 餐后 30 分钟内激活肌肉泵（散步 / 提踵）· 热量赤字 300-500 kcal · 关注脂肪量下降与蛋白质量维持
        </p>
      </main>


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
      <GlassStage.Chrome>
        <div style={glassOverlay(glassTier)}>
          {/* 第十一轮：顶栏下沿过渡带收窄（库默认 height 112 / fadeDistance 72
              太宽，缓慢滚动时带内文字模糊但可辨认）；与底部同档 56/28，
              文字在过渡带内也不可辨认。只影响渐隐带，不动布局高度。 */}
          <GlassScrollEdge position="top" tintColor="var(--s-page)" height={56} fadeDistance={28} />
          {/* 顶栏：液态玻璃面（radius 0 全宽条），AppBar 本体透明、阴影由玻璃提供 */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              // 高于 GlassScrollEdge 的 z-45：滚动边缘只应淡化内容，不能盖住/模糊顶栏
              zIndex: 50,
              paddingTop: "env(safe-area-inset-top)",
            }}
          >
            {/* 顶栏：液态玻璃面（全宽条），AppBar 本体透明、阴影由玻璃提供。
                第十轮根源：此前 radius=0，库在 outerRadius<2 时直接 return，
                顶栏玻璃面从未被点亮（无体色、无磨砂、backdrop 只有默认
                blur(2px)）——这就是它一直比卡片/Dock 更透更蓝、滚动拖影
                可辨认的原因，调 bodyOpacity/frost 毫无作用。radius 改 2
                （全宽条上不可见）后真正点亮；bodyOpacity .66 + frost 16
                （库 frost 上限 16）与表面层 .60/Dock .56 同档磨砂，静止与
                卡片/Dock 同色，滚动栏下文字不可辨；仍是磨砂玻璃非实色条。 */}
            <GlassSurface
              variant="regular"
              applyScrim={false}
              radius={2}
              refraction={1.25}
              frost={16}
              // 2026-12-16 用户截图：深色顶栏上下沿一条亮白硬边框线与深蓝磨砂不搭
              // （edgeRing 0.45 + specular 1 在全宽条上读成硬描边）。深色 edgeRing
              // 降到 0.08、specular 0.3，改低对比蓝调描边渐隐（像素实测上沿
              // 204→126 仍偏亮，再降一档）；浅色白边与浅底
              // 本就融入，同步微降到 0.34/0.8 去掉下沿白线。radius 2 保持点亮，
              // adaptiveContrast 保持关（既往坑），只动宿主 optics 不动引擎。
              optics={{ tintColor: isDark ? "#171f35" : "#ffffff", bodyOpacity: 0.5, edgeRingAlpha: isDark ? 0.08 : 0.34, specular: isDark ? 0.3 : 0.8, foreground: isDark ? "light" : "dark", shadeAlpha: 0.06 }}
            >
              <div className="glass-topbar">
              <AppBar
                className="bg-transparent"
                title="GlucoFit"
                leading={
                  <div className="flex h-8 w-8 items-center justify-center rounded-[10px] s-grad-primary text-white shadow-[0_6px_16px_rgba(53,99,232,0.35)]">
                    <SIcon name="activity" size={16} />
                  </div>
                }
                actions={
                  <>
                    <div className="hidden h-[34px] items-center gap-1.5 rounded-s-pill border border-[var(--s-mat-hairline)] bg-[var(--s-mat-control)] px-3.5 text-xs tabular text-s-grey-800 shadow-[var(--s-mat-highlight)] lg:flex">
                      <SIcon name="calendar" size={14} className="text-s-icon" />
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
                        className="s-icon-btn hit-target hidden disabled:opacity-40 sm:inline-flex"
                      >
                        {syncing ? (
                          <SIcon name="loader" size={16} className="animate-spin" />
                        ) : (
                          <SIcon name="upload-cloud" size={16} />
                        )}
                      </button>
                    )}

                    <ThemeToggle />

                    <button
                      type="button"
                      aria-label="设置"
                      title="设置"
                      onClick={() => setSettingsOpen(true)}
                      className="s-icon-btn hit-target"
                    >
                      <SIcon name="gear" size={16} />
                    </button>

                    {/* 账户状态：桌面保留邮箱 pill；移动端收成首字母头像 + 下拉菜单 */}
                    {user ? (
                      <>
                        <span
                          className="hidden h-[34px] max-w-[170px] items-center truncate rounded-s-pill border border-[var(--s-mat-hairline)] bg-[var(--s-mat-panel-strong)] px-3.5 text-xs font-medium text-s-grey-800 shadow-[var(--s-mat-highlight)] sm:flex"
                          title={user.email}
                        >
                          {user.email}
                        </span>
                        <button
                          type="button"
                          aria-label="退出登录"
                          title="退出登录"
                          onClick={handleSignOut}
                          className="s-icon-btn hit-target hidden hover:!bg-[var(--s-red-soft)] hover:!text-s-danger-text sm:inline-flex"
                        >
                          <SIcon name="sign-in" size={16} className="rotate-180" />
                        </button>
                        <div className="relative sm:hidden">
                          <button
                            type="button"
                            aria-label={`账户 ${user.email}`}
                            aria-expanded={accountMenuOpen}
                            onClick={() => setAccountMenuOpen((v) => !v)}
                            className="s-icon-btn hit-target text-xs font-bold uppercase"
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
                              <div className="s-mat-card absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-[16px] p-1.5">
                                <div className="truncate px-2 py-1 text-xs text-s-grey-700" title={user.email}>
                                  {user.email}
                                </div>
                                <button
                                  type="button"
                                  className="flex min-h-11 w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-s-danger-text hover:bg-[var(--s-red-soft)]"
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
                        className="h-[34px] px-4"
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
            </GlassSurface>
          </div>
          <FloatingActionCapsule
            onOpenMeal={() => openMealDialog()}
            onOpenExercise={() => setExerciseDialogOpen(true)}
            onOpenBody={() => setBodyDialogOpen(true)}
            onOpenSos={() => setSosOpen(true)}
          />
          {/* 第五轮：底部渐隐带收窄（默认 height 112 / fadeDistance 72 会把折叠线
              附近的行遮掉一半），height 56 / fadeDistance 28 让渐隐从更靠近 Dock
              的位置开始，折叠线附近内容不再半隐半现。
              第十一轮：再收一档 44/20，Dock 上沿过渡带内文字同样不可辨认；
              只影响渐隐带，时间行/页脚布局高度不动。 */}
          <GlassScrollEdge position="bottom" tintColor="var(--s-page)" height={44} fadeDistance={20} />
        </div>
      </GlassStage.Chrome>
    </GlassStage>
  );
}
