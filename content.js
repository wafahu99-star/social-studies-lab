/* محتوى المعمل: لإضافة مادة جديدة انسخي سطرًا كاملًا بين القوسين { } وغيّري بياناته.
   type : game لعبة ، video فيديو ، lab مختبر افتراضي
   grade: 1 أول متوسط ، 2 ثاني متوسط ، 3 ثالث متوسط ، 5 ثاني ثانوي (يمكن كتابة أكثر من صف)
   القسم الذي لا توجد فيه مواد لا يظهر في الموقع. */
const CONTENT = [
  { type: 'game', grade: [1], title: 'تحدي المجموعة الشمسية', lesson: 'الدرس الأول: المجموعة الشمسية', image: 'images/solar-system.webp', link: 'games/solar-system.html' },
  { type: 'game', grade: [2], title: 'رحلة إلى باطن الأرض', lesson: 'طبقات الأرض وأنواع الصخور', image: 'images/inside-earth.webp', link: 'games/inside-earth.html' },
  { type: 'game', grade: [3], title: 'أبطال العطاء', lesson: 'التنمية الاجتماعية', image: 'images/heroes-of-giving.webp', link: 'games/heroes-of-giving.html' },
  { type: 'game', grade: [5], title: 'خريطة الوحدة', lesson: 'التاريخ: المرحلة الأولى لتوحيد البلاد', image: 'images/unity-map.webp', link: 'games/unity-map.html' },
  { type: 'video', grade: [2], title: 'بركان حرة رهاط', lesson: 'كيف ثار البركان عام 654هـ؟', image: 'images/harrat-rahat.webp', link: 'videos/harrat-rahat.mp4' },
  { type: 'lab', grade: [1, 2, 3], title: 'الصفائح التكتونية وحركتها', lesson: 'مجسم ثلاثي الأبعاد للحركات الثلاث', image: 'images/tectonic-plates.webp', link: 'lab/tectonic-plates/index.html' }
];

const GRADES = { 1: 'الأول المتوسط', 2: 'الثاني المتوسط', 3: 'الثالث المتوسط', 4: 'الأول الثانوي', 5: 'الثاني الثانوي', 6: 'الثالث الثانوي' };

/* cover: صورة غلاف القسم، واتركيها فارغة إذا لا يوجد غلاف */
const SECTIONS = [
  { type: 'game', id: 'games', title: 'الألعاب التعليمية', action: 'ابدئي اللعب', cover: 'images/cover-games.webp' },
  { type: 'video', id: 'videos', title: 'الفيديوهات التعليمية', action: 'شاهدي الفيديو', cover: 'images/cover-videos.webp' },
  { type: 'lab', id: 'lab', title: 'المختبر الافتراضي', action: 'ادخلي المختبر', cover: 'images/cover-lab.webp' }
];
