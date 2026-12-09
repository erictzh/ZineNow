// Project > Downloaded files…: everything this app keeps on the device after downloading it (AI models, the AI runtime, Chinese fonts)
// plus the automatic backups, each with a size and a way to delete it. Every row: { id, group, name, note, mb, remove() }.

import { aiSaved, deleteAi, deleteAiRuntime, deleteBg, deleteFace, deleteSam, deleteUpscale, downloadPlan } from "../../../../shared/js/ai/manager.js";
import { BG_CACHE, BG_MODELS } from "../../../../shared/js/ai/bgModel.js";
import { FACE_CACHE, FACE_MODEL } from "../../../../shared/js/ai/faceModel.js";
import { SAM_CACHE, SAM_MODEL } from "../../../../shared/js/ai/samModel.js";
import { UPSCALE_CACHE, UPSCALE_MODEL } from "../../../../shared/js/ai/upscaleModel.js";
import { DEFAULT_MODEL_URL, isModelSaved } from "../../../../shared/js/ai/modelStore.js";
import { clearBackups, listBackups } from "./autoBackup.js";
import { deleteOnDemandFont, onDemandStatus } from "./onDemandFonts.js";

export const GROUPS = ["AI models", "Chinese fonts", "Backups"];

async function safe(fn, fallback) { try { return await fn(); } catch (err) { return fallback; } }

export async function listDownloads() {
  const rows = [];
  const plan = await safe(downloadPlan, null);
  const saved = await safe(aiSaved, { model: false, runtime: false });
  const ai = (id, name, note, mb, remove) => rows.push({ id, group: "AI models", name, note, mb, remove });
  if (saved.model) ai("fill", "MI-GAN (AI fill)", "Fills in or removes parts of a picture", 28.2, deleteAi);
  for (const m of BG_MODELS) if (await safe(() => isModelSaved(m.url, BG_CACHE), false)) ai(m.key, m.label, "Removes a picture's background", m.mb, () => deleteBg(m.key));
  if (await safe(() => isModelSaved(FACE_MODEL.url, FACE_CACHE), false)) ai("face", FACE_MODEL.label, FACE_MODEL.about, FACE_MODEL.mb, deleteFace);
  if (await safe(() => isModelSaved(UPSCALE_MODEL.url, UPSCALE_CACHE), false)) ai("upscale", UPSCALE_MODEL.label, "Enlarges a picture", UPSCALE_MODEL.mb, deleteUpscale);
  if ((await safe(() => isModelSaved(SAM_MODEL.encoderUrl, SAM_CACHE), false)) && (await safe(() => isModelSaved(SAM_MODEL.decoderUrl, SAM_CACHE), false))) ai("sam", SAM_MODEL.label, "Select an object by clicking it", SAM_MODEL.mb, deleteSam);
  if (saved.runtime) ai("runtime", "AI runtime (shared)", "The engine the AI models run on. Removed automatically with the last model.", plan ? plan.runtimeMb : 30, deleteAiRuntime);
  for (const f of await safe(onDemandStatus, [])) if (f.saved) rows.push({ id: "font-" + f.family, group: "Chinese fonts", name: `${f.zh} ${f.family}`, note: f.note, mb: f.mb, remove: () => deleteOnDemandFont(f.family) });
  const backups = await safe(listBackups, []);
  if (backups.length) rows.push({ id: "backups", group: "Backups", name: `Automatic backups (${backups.length})`, note: "The last copies of your project kept in this browser. Delete only if you don't need them.", mb: backups.reduce((n, b) => n + (b.bytes || 0), 0) / 1048576, remove: clearBackups });
  return rows;
}

// "Delete all downloads": everything except the backups (those have their own button).
export async function deleteAllDownloads(rows) {
  const order = rows.filter((r) => r.group !== "Backups" && r.id !== "runtime");
  for (const r of order) await safe(r.remove);
  const runtime = rows.find((r) => r.id === "runtime");
  if (runtime) await safe(runtime.remove);
}

export const mbText = (mb) => (mb < 0.1 ? "<0.1 MB" : mb < 10 ? mb.toFixed(1) + " MB" : Math.round(mb) + " MB");
