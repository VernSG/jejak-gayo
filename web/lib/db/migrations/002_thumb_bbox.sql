-- Migrasi 002: area citra bukti [minLon, minLat, maxLon, maxLat] dari ai-service.
-- UI memakai kolom ini untuk menggambar garis batas kebun di atas citra (ADR-011).
ALTER TABLE checks ADD COLUMN thumb_bbox_json TEXT;
