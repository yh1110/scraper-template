import type { Prisma } from "./generated/prisma/client";

/** 一覧・詳細の可変 JSON を型付けしたい場合はアプリ側で拡張する */
export type ListPayload = Prisma.JsonObject;
export type DetailPayload = Prisma.JsonObject;

export interface ListDetailTemplateOptions {
  /** 一覧ページを最大何ページまで辿るか（デモ既定: 2） */
  maxListPages?: number;
  /** Prisma の source 列（サイト／ジョブ単位の識別子） */
  source?: string;
}
