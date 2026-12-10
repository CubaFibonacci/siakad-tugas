/*
  Widen login to phone numbers for every non-Admin role.

  Adds `User.phone` (unique + indexed) as the canonical login phone in the
  `628xxxxxxxxx` format, then backfills it from the existing `Parent.noHp`
  values so Orang Tua accounts can still sign in with their phone number.
*/
ALTER TABLE "User" ADD COLUMN "phone" TEXT;

-- Backfill dari nomor HP orang tua yang sudah tersimpan.
-- Hanya nomor valid yang di-backfill, dan hanya satu akun per nomor sehingga
-- pembuatan unique index di bawah selalu berhasil (sisanya tetap bisa login
-- lewat email atau diperbarui Admin).
WITH candidates AS (
  SELECT DISTINCT ON (phone) user_id, phone
  FROM (
    SELECT
      p."userId" AS user_id,
      CASE
        WHEN regexp_replace(p."noHp", '\D', '', 'g') ~ '^0[0-9]+$'
          THEN '62' || substring(regexp_replace(p."noHp", '\D', '', 'g') FROM 2)
        WHEN regexp_replace(p."noHp", '\D', '', 'g') ~ '^8[0-9]+$'
          THEN '62' || regexp_replace(p."noHp", '\D', '', 'g')
        ELSE regexp_replace(p."noHp", '\D', '', 'g')
      END AS phone
    FROM "Parent" p
  ) normalized
  WHERE phone ~ '^628[1-9][0-9]{6,11}$'
  ORDER BY phone, user_id
)
UPDATE "User" u
SET "phone" = c.phone
FROM candidates c
WHERE u."id" = c.user_id
  AND u."phone" IS NULL;

CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
