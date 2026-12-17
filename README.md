# Sample Size Calculator — เวอร์ชัน JavaScript

เว็บคำนวณขนาดตัวอย่างสำหรับแพทย์และนักวิจัย 16 รูปแบบการศึกษา เขียนด้วย HTML/CSS/JavaScript ล้วน
ไม่ต้องใช้ R หรือเซิร์ฟเวอร์ เปิดได้ทันทีบนคอมพิวเตอร์และมือถือ (รวม iPhone และเบราว์เซอร์ในแอป LINE/Messenger)

## โครงสร้าง
```
index.html          หน้าเว็บ
css/style.css       สีและฟอนต์ (ชุดเดียวกับหน้านัดหมาย)
js/stats.js         ฟังก์ชันการแจกแจง: normal, t, F, chi-square, beta, binomial และ non-central t/F/chi-square
js/samplesize.js    สูตรขนาดตัวอย่างทั้งหมด (แปลงจากเวอร์ชัน R)
js/calculators.js   ช่องกรอก การคำนวณ และข้อความรายงานไทย/อังกฤษของทั้ง 16 หน้า
js/app.js           เมนู หน้าแรก หน้าเครื่องคำนวณ กราฟ รายงาน PDF — แก้ลิงก์นัดหมาย/อีเมลที่ CONFIG ด้านบนไฟล์
vendor/katex/       ตัวแสดงสูตรคณิตศาสตร์ (KaTeX, MIT license) — โหลดเมื่อเปิดแท็บ "สูตรที่ใช้"
shinylive-sw.js     ตัวยกเลิก service worker ของเวอร์ชัน Shinylive เดิม (คงไว้สักระยะ)
tests/              ชุดทดสอบเทียบกับค่าจาก R
```

## การตรวจสอบความถูกต้อง
- ฟังก์ชันการแจกแจงตรงกับ R ที่ความคลาดเคลื่อนสัมพัทธ์ ~1e-14 (non-central t ~1e-6 ในหางที่ค่า < 1e-8)
- สูตรขนาดตัวอย่าง 104 กรณี: ค่า n ตรงกับ R ทุกกรณี (ต่างกันไม่เกิน 1e-9)
- ROC curve 96 กรณี: 1 ROC ตรงกับ pROC::power.roc.test และ 2 ROC ตรงกับฟังก์ชัน Hanley & McNeil เดิม
- เครื่องคำนวณ 30 สถานการณ์: ตัวเลขและข้อความรายงานไทย/อังกฤษตรงกับแอป R ทุกตัวอักษร

รันทดสอบซ้ำได้ด้วย Node.js:
```
node tests/test_stats.js
node tests/test_ss.js
node tests/test_calcs.js
node tests/test_roc.js
```

## อัปเดตบน GitHub Pages (repository samplesize)
1. ลบไฟล์เวอร์ชัน Shinylive เดิมออก: โฟลเดอร์ `shinylive/`, `test/`, `v2/` และไฟล์ `app.json`
2. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ไว้ที่ root ของ repository (index.html, css/, js/, vendor/, shinylive-sw.js, .nojekyll)
3. รอ 1–2 นาที แล้วเปิด https://snsss0304-droid.github.io/samplesize/
