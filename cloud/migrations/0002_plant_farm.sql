-- ต้นแต่ละต้นอยู่ในฟาร์ม หน้าการเจริญเติบโตแสดงเป็น ฟาร์ม -> ต้น (รหัส P-xxxx) -> ผลสแกน
ALTER TABLE "plants" ADD COLUMN "farm_id" BIGINT REFERENCES "farms"("id") ON DELETE SET NULL;
CREATE INDEX "plants_farm_id_foreign" ON "plants"("farm_id");
