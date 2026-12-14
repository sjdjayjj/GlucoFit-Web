import { ImageResponse } from "next/og";

// PWA 图标运行时生成（仓库只存文本文件，PNG 由此路由输出）
// /pwa-icon/192 | /pwa-icon/512 | /pwa-icon/maskable-512 | /pwa-icon/apple-180
// Next 16 已弃用 Edge Runtime，默认 Node.js runtime 即可

const VARIANTS: Record<string, { size: number; maskable: boolean }> = {
  "192": { size: 192, maskable: false },
  "512": { size: 512, maskable: false },
  "maskable-512": { size: 512, maskable: true },
  "apple-180": { size: 180, maskable: true },
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ variant: string }> }
) {
  const { variant } = await params;
  const v = VARIANTS[variant] ?? VARIANTS["512"];
  const s = v.size;
  // maskable 全幅底、脉冲缩进安全区；普通版圆角
  const radius = v.maskable ? 0 : Math.round(s * 0.22);
  const pulseScale = v.maskable ? 0.62 : 0.78;
  const w = Math.round(s * pulseScale);
  const h = Math.round(w * 0.52);
  const stroke = Math.max(6, Math.round(s * 0.075));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #5b8cff 0%, #3563e8 100%)",
          borderRadius: radius,
        }}
      >
        <svg width={w} height={h} viewBox="0 0 100 52">
          <polyline
            points="2,26 30,26 42,6 56,46 66,26 98,26"
            fill="none"
            stroke="#ffffff"
            strokeWidth={(stroke / w) * 100}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { width: s, height: s }
  );
}
