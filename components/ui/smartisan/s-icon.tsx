import * as React from "react";
import {
  Alarm,
  ArrowUp,
  ArrowsClockwise,
  Barbell,
  Bone,
  Brain,
  Bread,
  CalendarBlank,
  Camera,
  Carrot,
  ChartLine,
  CheckCircle,
  ChefHat,
  Clock,
  CloudArrowUp,
  Coffee,
  Cookie,
  Crosshair,
  Desktop,
  Drop,
  Eye,
  EyeSlash,
  Fire,
  Flag,
  Footprints,
  ForkKnife,
  Gauge,
  Gear,
  Hourglass,
  ImageSquare,
  Info,
  Key,
  Lightbulb,
  Lightning,
  Microphone,
  Moon,
  PencilSimple,
  Plant,
  Pulse,
  Robot,
  Scales,
  SealCheck,
  ShieldCheck,
  ShieldWarning,
  SignIn,
  SlidersHorizontal,
  Sparkle,
  SpinnerGap,
  Stop,
  Sun,
  SunHorizon,
  Target,
  Timer,
  Trash,
  TrendDown,
  TrendUp,
  UserPlus,
  Wallet,
  Warning,
  Waves,
  Wind,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * 业务图标：统一走 Phosphor regular 描边，与全站图标同一线宽语言（第七轮）。
 * 只在这里登记一次，业务侧不要直接依赖 @phosphor-icons/react。
 */
const BUSINESS_ICONS = {
  "badge-check": SealCheck,
  bot: Robot,
  clock: Clock,
  loader: SpinnerGap,
  refresh: ArrowsClockwise,
  warning: Warning,
  waves: Waves,
  "upload-cloud": CloudArrowUp,
  "sign-in": SignIn,
  "user-plus": UserPlus,
  "image-plus": ImageSquare,
  pulse: Pulse,
  activity: Pulse,
  bone: Bone,
  drop: Drop,
  barbell: Barbell,
  dumbbell: Barbell,
  scales: Scales,
  "trend-down": TrendDown,
  "trend-up": TrendUp,
  "chart-line": ChartLine,
  carrot: Carrot,
  brain: Brain,
  "check-circle": CheckCircle,
  coffee: Coffee,
  "fork-knife": ForkKnife,
  utensils: ForkKnife,
  hourglass: Hourglass,
  lightbulb: Lightbulb,
  wind: Wind,
  flame: Fire,
  info: Info,
  trash: Trash,
  zap: Lightning,
  calendar: CalendarBlank,
  timer: Timer,
  "arrow-up": ArrowUp,
  cookie: Cookie,
  moon: Moon,
  pencil: PencilSimple,
  bread: Bread,
  sunrise: SunHorizon,
  camera: Camera,
  sparkles: Sparkle,
  "chef-hat": ChefHat,
  sliders: SlidersHorizontal,
  plant: Plant,
  mic: Microphone,
  stop: Stop,
  flag: Flag,
  gauge: Gauge,
  target: Target,
  crosshair: Crosshair,
  "shield-warning": ShieldWarning,
  "shield-check": ShieldCheck,
  eye: Eye,
  "eye-off": EyeSlash,
  key: Key,
  gear: Gear,
  monitor: Desktop,
  sun: Sun,
  alarm: Alarm,
  footprints: Footprints,
  wallet: Wallet,
} as const;

type SpriteIconName =
  | "add"
  | "back"
  | "check"
  | "chevron-down"
  | "chevron-right"
  | "chevron-up"
  | "clear"
  | "close"
  | "close-thin"
  | "confirm"
  | "delete"
  | "game-filled"
  | "like-outlined"
  | "list"
  | "menu-add"
  | "more"
  | "mute"
  | "play"
  | "playing"
  | "playlist"
  | "search"
  | "setting"
  | "star"
  | "star-fill"
  | "volume";

export type SBusinessIconName = keyof typeof BUSINESS_ICONS;
export type SIconName = SpriteIconName | SBusinessIconName;

export type SIconColoredName =
  | "check"
  | "redcheck"
  | "delete"
  | "unselected"
  | "clear"
  | "radio-on"
  | "radio-off";

export interface SIconProps extends React.SVGProps<SVGSVGElement> {
  name: SIconName | SIconColoredName;
  /** 规范尺寸：12 / 14 / 16 / 18 / 20 / 22 / 24 / 28；默认 24。 */
  size?: 12 | 14 | 16 | 18 | 20 | 22 | 24 | 28;
  /** 使用彩色图标（sprite 里的 si-c-*，自带渐变，不随 color 变色）。 */
  colored?: boolean;
  /** 传入可读标题时不再 aria-hidden。 */
  title?: string;
}

/**
 * Smartisan 图标入口：
 * - 系统/标记图标走内联 sprite（si-*），保持线框或规范彩色；
 * - 业务图标走 Phosphor regular 描边，统一线宽。
 */
export const SIcon = React.forwardRef<SVGSVGElement, SIconProps>(
  ({ name, size = 24, colored = false, title, className, style, ...props }, ref) => {
    const BusinessIcon = BUSINESS_ICONS[name as SBusinessIconName];

    if (BusinessIcon) {
      return (
        <BusinessIcon
          ref={ref}
          weight="regular"
          size={size}
          className={cn("s-icon", className)}
          style={style}
          aria-hidden={title ? undefined : true}
          aria-label={title}
        />
      );
    }

    return (
      <svg
        ref={ref}
        className={cn("s-icon", className)}
        style={{ width: size, height: size, ...style }}
        role={title ? "img" : undefined}
        aria-hidden={title ? undefined : true}
        {...props}
      >
        {title ? <title>{title}</title> : null}
        <use href={`#si-${colored ? "c-" : ""}${name}`} />
      </svg>
    );
  }
);
SIcon.displayName = "SIcon";
