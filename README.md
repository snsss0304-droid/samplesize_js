# Sample Size Calculator — เวอร์ชัน JavaScript

เว็บคำนวณขนาดตัวอย่างสำหรับแพทย์และนักวิจัย 24 รูปแบบการศึกษา เขียนด้วย HTML/CSS/JavaScript ล้วน
ไม่ต้องใช้ R หรือเซิร์ฟเวอร์ เปิดได้ทันทีบนคอมพิวเตอร์และมือถือ (รวม iPhone และเบราว์เซอร์ในแอป LINE/Messenger)

## โครงสร้าง
```
index.html          หน้าเว็บ
css/style.css       สีและฟอนต์ (ชุดเดียวกับหน้านัดหมาย)
js/stats.js         ฟังก์ชันการแจกแจง: normal, t, F, chi-square, beta, binomial และ non-central t/F/chi-square
js/samplesize.js    สูตรขนาดตัวอย่างทั้งหมด (แปลงจากเวอร์ชัน R)
js/calculators.js   ช่องกรอก การคำนวณ และข้อความรายงานไทย/อังกฤษของทั้ง 16 หน้า
js/topics/          8 เครื่องคำนวณเพิ่มเติม แยกไฟล์ตามหัวข้อ (common.js = ตัวช่วยร่วม)
  topic1_noninferiority_equivalence.js   Non-inferiority / Equivalence
  topic2_casecontrol_cohort.js           Case-control และ Cohort พร้อม design effect
  topic3_survival.js                     Log-rank test
  topic4_kappa.js                        Cohen's Kappa
  topic5_regression.js                   Linear, Logistic, Cox, EPV
  topic6_mannwhitney_krejcie.js          Mann-Whitney และ Krejcie & Morgan
js/art.js           ไอคอนน่ารักของแต่ละหมวด (SVG)
img/                ภาพแบนเนอร์ โลโก้ภาควิชา และไอคอนแท็บเบราว์เซอร์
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

- หัวข้อใน js/topics/ 1,200 สถานการณ์: ตัวเลข ข้อความ สูตร ตาราง และข้อความผิดพลาดตรงกับแอป R Shiny ทุกตัวอักษร

รันทดสอบซ้ำได้ด้วย Node.js:
```
node tests/test_stats.js
node tests/test_ss.js
node tests/test_calcs.js
node tests/test_roc.js
node tests/test_topics.js
```

## อัปเดตบน GitHub Pages (repository samplesize_js)
1. เปิด https://github.com/snsss0304-droid/samplesize_js แล้วกด Add file > Upload files
2. ลากไฟล์และโฟลเดอร์ทั้งหมดในโฟลเดอร์นี้ไปวาง (ทับไฟล์เดิม) แล้วกด Commit changes
3. รอ 1–2 นาที แล้วเปิด https://snsss0304-droid.github.io/samplesize_js/ (ถ้ายังเห็นแบบเดิมให้กด Ctrl+F5)
