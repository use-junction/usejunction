-- Release binary downloads through usejunction.dev/releases/download, counted
-- per day and place (country, region, city from Vercel's geo headers). No IP
-- or identifier is stored. New table, so it is safe to apply online.
CREATE TABLE IF NOT EXISTS "release_download_daily" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "version" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "release_download_daily_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "release_download_daily_key" ON "release_download_daily"("day", "version", "asset", "source", "country", "region", "city");
CREATE INDEX IF NOT EXISTS "release_download_daily_day_idx" ON "release_download_daily"("day");
