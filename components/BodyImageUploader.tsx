"use client";

import { useRef, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Chip } from "@/components/ui/smartisan/chip";
import { useAISettingsStore } from "@/lib/storage";
import { recognizeBodyReport, type BodyOcrResult } from "@/lib/ai-client";
import { downscaleImageFile } from "@/lib/image";

/**
 * 体脂秤截图 AI 识别上传区：
 * 上传报告截图 -> 视觉模型 OCR -> 回调识别结果与原图供预填表单。
 */
export function BodyImageUploader({
  onRecognized,
}: {
  onRecognized: (result: BodyOcrResult, imageDataUrl: string) => void;
}) {
  const aiSettings = useAISettingsStore((s) => s.aiSettings);
  const inputRef = useRef<HTMLInputElement>(null);
  const [recognizing, setRecognizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccess(false);
    try {
      if (!aiSettings.baseUrl || !aiSettings.apiKey) {
        throw new Error("请先在右上角「AI 模型设置」中配置 API 与视觉模型");
      }
      if (!aiSettings.visionModel) {
        throw new Error("当前未配置视觉模型，请在设置中补充后重试");
      }
      const dataUrl = await downscaleImageFile(file);
      setPreview(dataUrl);
      setRecognizing(true);
      const result = await recognizeBodyReport(aiSettings, dataUrl);
      onRecognized(result, dataUrl);
      setSuccess(true);
    } catch (e) {
      setError((e as Error).message || "识别失败，请重试");
    } finally {
      setRecognizing(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id="body-report-image"
        aria-label="上传体脂秤截图"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={recognizing}
        onClick={() => inputRef.current?.click()}
        className="s-tile flex min-h-[56px] w-full items-center justify-center gap-2 border-dashed px-4 py-3 text-sm font-semibold text-s-accent-text transition-opacity active:opacity-70 disabled:opacity-50"
      >
        {recognizing ? (
          <>
            <SIcon name="loader" size={20} className="animate-spin text-s-accent-text" />
            AI 正在识别报告，请稍候…
          </>
        ) : (
          <>
            <SIcon name="image-plus" size={20} className="text-s-accent-text" />
            上传体脂秤截图，AI 一键识别录入
          </>
        )}
      </button>

      {preview && (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="体脂秤报告截图"
            className="h-12 w-12 shrink-0 rounded-xl border border-[color:var(--s-mat-hairline)] object-cover"
          />
          {recognizing && (
            <Chip color="blue" disabled className="pointer-events-none max-w-full">
              识别中…
            </Chip>
          )}
          {!recognizing && success && (
            <Chip color="blue" disabled className="pointer-events-none max-w-full">
              识别完成，请核对下方数据
            </Chip>
          )}
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center gap-2">
          <Chip color="red" disabled className="pointer-events-none shrink-0">
            识别失败
          </Chip>
          <span className="min-w-0 flex-1 break-words text-xs text-s-grey-700">{error}</span>
        </div>
      )}
    </div>
  );
}
