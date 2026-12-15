// ปิด service worker ของเว็บเวอร์ชัน Shinylive เดิม (ไฟล์นี้แทนที่ตัวเก่าเพื่อยกเลิกการลงทะเบียนในเบราว์เซอร์ผู้ใช้)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil(self.registration.unregister().then(() => self.clients.matchAll()).then(cs => cs.forEach(c => c.navigate(c.url))));
});
