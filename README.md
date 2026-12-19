# Law Map (مكتبة كلية الحقوق)

خريطة تفاعلية ثلاثية الأبعاد لمكتبة كلية الحقوق - جامعة الإسكندرية.

## التشغيل محليًا
> مهم: المشروع يستخدم ES Modules لذلك لا يعمل بفتح `index.html` دبل-كليك. شغّله بسيرفر محلي:

```powershell
cd "E:\شغل كلية حقوق\library web map"
python -m http.server 8765 --bind 127.0.0.1
```
ثم افتح: http://127.0.0.1:8765/index.html

## أين تعدّل؟
- `data/floors.js` (+ `floors.json`): أسماء القاعات/الأدوار/المساحات/النوع/مكان الباب (أهم ملف للتعديل).
- `data/hotspots.json` / `data/hotspots.js`: نقاط التفاعل (E) والخدمات.
- `data/tour.js` / `data/tour.json`: خطوات الجولة التعريفية.
- `data/presets.js` / `data/presets.json`: اللقطات السريعة للكاميرا.
- `data/references.js` / `data/references.json`: ربط الصور بالمعروض.
- `assets/photos/`: الصور.
- `src/style.css`: شكل الواجهة.
- `src/main.js`: منطق الخريطة/3D (Three.js) والمزايا (المسار، الجولة، FPS، المخطط 2D).
- `src/state.js`: الحالة المشتركة.

## ملاحظات
- المسار يُحسب تلقائيًا من موقع القاعة (Wayfinding) ويظهر على الخريطة والـ minimap.
- للدقة الميدانية: حدّث الثوابت أعلى `src/main.js` (WALL_H1/FLOOR_H/إحداثيات المبنى) بعد قياس الليزر.
