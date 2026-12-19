export const PRESETS = [
  { id:'overview', label:'◈ المنظر العام', mode:'overview', pos:[8, 44, 82], target:[42, 3.2, 38], floor:-1, facade:true, ceil:false },
  { id:'front_ext', label:'الواجهة الأمامية', mode:'overview', pos:[39.2, 6.2, 66.5], target:[39.2, 4.9, 47.4], floor:-1, facade:true, ceil:true },
  { id:'lobby_in', label:'المدخل والبوابات', mode:'walk', pos:[39.2, 1.65, 45.8], yaw:0, pitch:0.06, floor:0, facade:true, ceil:true },
  { id:'lobby_rev', label:'زاوية الاستعلامات', mode:'walk', pos:[39.6, 1.81, 39.2], yaw:Math.PI, pitch:0.03, floor:0, facade:true, ceil:true },
  { id:'desk', label:'مكتب الاستعلامات', mode:'walk', pos:[40.3, 1.81, 38.9], yaw:0.06, pitch:-0.05, floor:0, facade:true, ceil:true },
  { id:'rear_in', label:'الباب الخلفي (داخلي)', mode:'walk', pos:[39.1, 1.81, 35.6], yaw:0, pitch:0, floor:0, facade:true, ceil:true },
  { id:'rear_ext', label:'الواجهة والمنحدر', mode:'overview', pos:[39.2, 5.2, 12.5], target:[39.2, 4.2, 29.0], floor:-1, facade:true, ceil:true },
  { id:'stairs_top', label:'السلم من الدور الثاني', mode:'walk', pos:[39.1, 6.28, 37.9], yaw:0, pitch:-0.14, floor:1, facade:true, ceil:true },
  { id:'f2_left', label:'البوابة الزجاجية', mode:'walk', pos:[38.4, 6.65, 39.5], yaw:Math.PI/2, pitch:0.0, floor:1, facade:true, ceil:true },
  { id:'f2_right', label:'ممر الاطلاع', mode:'walk', pos:[41.0, 6.65, 39.5], yaw:-Math.PI/2, pitch:0.0, floor:1, facade:true, ceil:true },
  { id:'books', label:'الكتب العربي', mode:'walk', pos:[60.9, 1.65, 45.1], yaw:0, pitch:0.04, floor:0, facade:true, ceil:true },
  { id:'tech_ops', label:'العمليات الفنية', mode:'walk', pos:[28.8, 6.65, 42.1], yaw:Math.PI, pitch:-0.08, floor:1, facade:true, ceil:true },
];
