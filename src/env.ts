import "dotenv/config";

/**
 * Prisma の SQLite URL は schema ファイル（prisma/）からの相対パスで解決される。
 */
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:../data/template.db";
}
