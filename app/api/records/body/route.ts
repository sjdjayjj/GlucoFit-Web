import { requireSession } from "@/lib/auth";
import {
  chunkInsert,
  d1Query,
  ensureSchema,
  execStatements,
  rowToBodyRecord,
} from "@/lib/db";
import type { BodyCompositionRecord } from "@/types";

/** 云端只存缩略图（超长 Base64 原图仍仅保存在本机） */
const cloudImage = (url?: string): string | null =>
  typeof url === "string" && url.length <= 60_000 ? url : null;

/** 体脂秤记录：GET 读取列表 / POST 新增（支持数组批量上行） */
export async function GET(req: Request) {
  const auth = await requireSession(req);
  if ("error" in auth) return auth.error;
  try {
    await ensureSchema();
    const res = await d1Query(
      "SELECT * FROM body_composition WHERE user_id = ? ORDER BY date ASC",
      [auth.userId]
    );
    const rows = (res?.[0]?.results ?? []) as Record<string, unknown>[];
    return Response.json({ records: rows.map(rowToBodyRecord) });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "读取体脂秤记录失败" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if ("error" in auth) return auth.error;
  try {
    const body = (await req.json().catch(() => null)) as {
      record?: BodyCompositionRecord;
      records?: BodyCompositionRecord[];
    } | null;
    const list = body?.records ?? (body?.record ? [body.record] : []);
    // 空数组视为成功（登录/首次同步 0 记录不应报错），且无需触碰数据库
    if (!list.length) {
      return Response.json({ ok: true, count: 0 });
    }
    await ensureSchema();

    const statements = chunkInsert(
      "body_composition",
      [
        "id", "user_id", "date", "weight_kg", "bmi", "body_fat_rate",
        "fat_mass_kg", "water_weight_kg", "bone_mass_kg",
        "protein_weight_kg", "body_score", "image_url", "updated_at",
      ],
      list.map((r) => [
        r.id, auth.userId, r.date, r.weightKg, r.bmi, r.bodyFatRate,
        r.fatMassKg, r.waterWeightKg ?? null, r.boneMassKg ?? null,
        r.proteinWeightKg ?? null, r.bodyScore ?? null, cloudImage(r.imageUrl),
        r.updatedAt ?? null,
      ])
    );
    await execStatements(statements);
    return Response.json({ ok: true, count: list.length });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "保存体脂秤记录失败" },
      { status: 500 }
    );
  }
}

/** DELETE 批量删除（同步端 tombstone，与 meal/exercise 同口径）：body = { ids: string[] }，
 *  只删本人记录、不存在的 id 视为已删（幂等，离线墓碑重放安全），按 90 个一组规避 D1 参数上限 */
export async function DELETE(req: Request) {
  const auth = await requireSession(req);
  if ("error" in auth) return auth.error;
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
    const ids = Array.isArray(body?.ids)
      ? body.ids.filter((x): x is string => typeof x === "string" && x.length > 0)
      : [];
    if (!ids.length) {
      return Response.json({ error: "缺少 ids" }, { status: 400 });
    }
    const CHUNK = 90; // D1 单语句绑定参数上限 100
    const statements = [];
    for (let i = 0; i < ids.length; i += CHUNK) {
      const slice = ids.slice(i, i + CHUNK);
      statements.push({
        sql: `DELETE FROM body_composition WHERE user_id = ? AND id IN (${slice
          .map(() => "?")
          .join(", ")})`,
        params: [auth.userId, ...slice],
      });
    }
    await execStatements(statements);
    return Response.json({ ok: true, count: ids.length });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "删除体脂秤记录失败" },
      { status: 500 }
    );
  }
}
