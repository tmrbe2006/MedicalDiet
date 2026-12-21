/**
 * Phase 2: Evidence-based Bilingual Patient Education Handouts (8 Clinical Conditions)
 * Clean printable A4 leaflets & WhatsApp-ready guidance.
 */

export interface EducationHandout {
  id: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  accent: string;
  coreRuleAr: string;
  coreRuleEn: string;
  eatFreelyAr: string[];
  eatFreelyEn: string[];
  limitAvoidAr: string[];
  limitAvoidEn: string[];
  dailyTipsAr: string[];
  dailyTipsEn: string[];
  redFlagsAr: string;
  redFlagsEn: string;
}

export const EDUCATION_HANDOUTS: EducationHandout[] = [
  {
    id: 'diabetes_t2',
    titleAr: 'دليل مريض السكري من النوع الثاني',
    titleEn: 'Type 2 Diabetes Nutrition Guide',
    subtitleAr: 'طريقة الطبق المتوازن وتنظيم سكر الدم',
    subtitleEn: 'Balanced Plate Method & Glycemic Control',
    accent: '#0284c7',
    coreRuleAr: 'نصف الطبق خضروات غير نشوية · ربع الطبق بروتين قليل الدهون · ربع الطبق نشويات معقدة عالية الألياف.',
    coreRuleEn: 'Half plate non-starchy vegetables · Quarter lean protein · Quarter high-fiber complex carbs.',
    eatFreelyAr: ['الخضروات الورقية، الخيار، الكوسا، البروكلي، الفاصوليا الخضراء', 'البروتين: دجاج، سمك، بيض، تونة، زبادي يوناني، جبن قريش', 'النشويات الذكية: شوفان، برغل، عدس، حمص، خبز حبوب كاملة بكميات محسوبة', 'الدهون الصحية: زيت زيتون بكر، أفوكادو، حفنة صغيرة من اللوز أو الجوز'],
    eatFreelyEn: ['Leafy greens, cucumber, zucchini, broccoli, green beans', 'Lean protein: chicken, fish, eggs, tuna, Greek yogurt, cottage cheese', 'Smart carbs: oats, bulgur, lentils, chickpeas, whole-grain bread in measured portions', 'Healthy fats: olive oil, avocado, small handful of raw almonds/walnuts'],
    limitAvoidAr: ['المشروبات الغازية، العصائر حتى الطبيعية، والشاي/القهوة المحلاة بالسكر', 'الخبز الأبيض، المعجنات، الحلويات، والأرز الأبيض بكميات كبيرة', 'الوجبات السريعة والمقليات واللحوم المصنعة'],
    limitAvoidEn: ['Soda, fruit juices, and sugar-sweetened tea/coffee', 'White bread, pastries, sweets, and large portions of white rice', 'Fast food, deep-fried foods, and processed meats'],
    dailyTipsAr: ['ابدأ وجبتك بالسلطة والبروتين قبل النشويات لتخفيف ارتفاع السكر بعد الأكل.', 'امشِ 10–15 دقيقة بعد الوجبات الرئيسية.', 'احرص على قياس السكر الصائم وبعد الأكل بساعتين وتدوين القراءات.'],
    dailyTipsEn: ['Eat salad and protein before starches to blunt post-meal glucose spikes.', 'Walk 10–15 minutes after main meals.', 'Log fasting and 2-hour post-meal glucose readings regularly.'],
    redFlagsAr: 'راجع الطبيب فوراً عند تكرار الهبوط (<70 mg/dL) أو الارتفاع (>300 mg/dL) أو أعراض العطش الشديد والقيء.',
    redFlagsEn: 'Contact your physician promptly for repeated hypoglycemia (<70 mg/dL), severe hyperglycemia (>300 mg/dL), or vomiting.',
  },
  {
    id: 'insulin_resistance',
    titleAr: 'دليل مقاومة الإنسولين وتكيّس المبايض',
    titleEn: 'Insulin Resistance & PCOS Guide',
    subtitleAr: 'تحسين حساسية الخلايا للإنسولين واستقرار الطاقة',
    subtitleEn: 'Improving Insulin Sensitivity & Steady Energy',
    accent: '#7c3aed',
    coreRuleAr: '3 وجبات مشبعة غنية بالبروتين والألياف وتقليل التناول المتكرر للسكريات بين الوجبات.',
    coreRuleEn: '3 satiating protein- and fiber-rich meals; avoid frequent sugary snacking.',
    eatFreelyAr: ['بروتين في كل وجبة: بيض، أسماك دهنية، دجاج، بقوليات', 'خضروات غنية بالألياف مع القرفة والشاي الأخضر غير المحلى', 'مكسرات نيئة، بذور الشيا أو الكتان، وزيت زيتون'],
    eatFreelyEn: ['Protein at every meal: eggs, fatty fish, poultry, legumes', 'High-fiber vegetables, cinnamon, unsweetened green tea', 'Raw nuts, chia/flax seeds, extra virgin olive oil'],
    limitAvoidAr: ['الحلويات على معدة فارغة، الكيك، الكورن فليكس، والمخبوزات البيضاء', 'العصائر المعلبة والمشروبات المحلاة والمقرمشات', 'تناول النشويات وحدها بدون بروتين أو دهون صحية'],
    limitAvoidEn: ['Sweets on an empty stomach, cakes, refined cereals, white pastries', 'Packaged juices, sweetened drinks, refined crackers', 'Eating carbs alone without protein or healthy fat'],
    dailyTipsAr: ['لا تأكل النشويات «عارية» — ادمجها دائماً مع بروتين أو ألياف.', 'تمارين المقاومة 3 مرات أسبوعياً ترفع حساسية الإنسولين بفعالية عالية.', 'النوم الكافي (7–8 ساعات) يقلل هرمونات التوتر والجوع.'],
    dailyTipsEn: ['Pair every carb with protein, fat, or fiber.', 'Strength training 3x/week powerfully improves insulin sensitivity.', '7–8 hours of sleep lowers cortisol and sugar cravings.'],
    redFlagsAr: 'استشر طبيبك عند تأخر الدورة الطويل، تساقط الشعر المفاجئ، أو ظهور بقع داكنة في الرقبة.',
    redFlagsEn: 'Consult your physician for prolonged irregular cycles or rapid worsening symptoms.',
  },
  {
    id: 'dyslipidemia',
    titleAr: 'دليل خفض الكوليسترول والدهون الثلاثية',
    titleEn: 'Cholesterol & Triglycerides Guide',
    subtitleAr: 'نمط البحر المتوسط لحماية القلب والشرايين',
    subtitleEn: 'Mediterranean Heart-Healthy Pattern',
    accent: '#059669',
    coreRuleAr: 'استبدال الدهون المشبعة والمتحولة بزيت الزيتون والأسماك، ورفع الألياف الذائبة يومياً.',
    coreRuleEn: 'Swap saturated/trans fats for olive oil and fish; boost soluble fiber daily.',
    eatFreelyAr: ['الشوفان، الشعير، البقوليات، التفاح، بذور الكتان (ألياف ذائبة تخفض LDL)', 'الأسماك الدهنية مرتين أسبوعياً (سلمون، سردين، ماكريل)', 'زيت الزيتون البكر، اللوز، الجوز، الخضروات الملونة'],
    eatFreelyEn: ['Oats, barley, legumes, apples, ground flaxseed (soluble fiber lowers LDL)', 'Fatty fish twice weekly (salmon, sardines, mackerel)', 'Extra virgin olive oil, almonds, walnuts, colorful vegetables'],
    limitAvoidAr: ['السمن المهدرج، الزبدة الزائدة، جلد الدجاج، واللحوم الدسمة والمصنعة', 'المخبوزات التجارية، الكريمة، والأجبان كاملة الدسم بكثرة', 'السكريات والدقيق الأبيض (يرفعان الدهون الثلاثية TG بسرعة)'],
    limitAvoidEn: ['Hydrogenated oils, excess butter, chicken skin, fatty/processed meats', 'Commercial pastries, heavy cream, excess full-fat cheeses', 'Added sugars and white flour (rapidly raise triglycerides)'],
    dailyTipsAr: ['ملعقة كبيرة من بذور الكتان المطحونة يومياً تدعم خفض LDL.', 'المشي السريع 150 دقيقة أسبوعياً يرفع الكوليسترول النافع HDL.', 'أعد تحليل الدهون صائماً (9–12 ساعة) بعد 8–12 أسبوعاً من الالتزام.'],
    dailyTipsEn: ['1 tbsp ground flaxseed daily supports lower LDL.', '150 min/week brisk walking raises protective HDL.', 'Re-check fasting lipid panel after 8–12 weeks.'],
    redFlagsAr: 'عند ارتفاع الدهون الثلاثية ≥500 mg/dL أو وجود ألم صدري راجع الطبيب فوراً.',
    redFlagsEn: 'Seek prompt medical care for triglycerides ≥500 mg/dL or any chest pain.',
  },
  {
    id: 'hypertension_dash',
    titleAr: 'دليل ارتفاع ضغط الدم (حمية DASH)',
    titleEn: 'Hypertension & DASH Diet Guide',
    subtitleAr: 'خفض الصوديوم ورفع البوتاسيوم والمغنيسيوم طبيعياً',
    subtitleEn: 'Low Sodium · High Potassium & Magnesium',
    accent: '#e11d48',
    coreRuleAr: 'الهدف: أقل من 1500–2300 ملجم صوديوم يومياً (حوالي ملعقة صغيرة ملح على الأكثر من جميع المصادر).',
    coreRuleEn: 'Goal: <1500–2300 mg sodium/day from ALL sources combined.',
    eatFreelyAr: ['الخضروات الورقية، الطماطم، البنجر، الموز، البرتقال، البطاطا (غنية بالبوتاسيوم)', 'الحليب والزبادي قليل الدسم (كالسيوم يدعم توازن الضغط)', 'الثوم، الليمون، الكمون، والأعشاب الطبيعية بديلاً عن الملح'],
    eatFreelyEn: ['Leafy greens, tomatoes, beetroot, banana, orange, potato (potassium-rich)', 'Low-fat milk and yogurt (calcium support)', 'Garlic, lemon, cumin, and herbs as salt substitutes'],
    limitAvoidAr: ['المخللات، الزيتون المالح، الأجبان المالحة (رومي/قديمة)، والمعلبات', 'مرقة الدجاج الجاهزة، الصويا صوص، الكاتشب، واللحوم المصنعة', 'المقرمشات المملحة والوجبات السريعة'],
    limitAvoidEn: ['Pickles, salty olives, aged salty cheeses, canned soups', 'Bouillon cubes, soy sauce, ketchup, deli/processed meats', 'Salted snacks and fast foods'],
    dailyTipsAr: ['اقرأ الملصق الغذائي: اختر المنتجات الأقل من 140 mg صوديوم للحصة.', 'تجنب وضع المملحة على المائدة أثناء الأكل.', 'قلّل الكافيين وتجنب التدخين لخفض قراءات الضغط.'],
    dailyTipsEn: ['Check food labels: prefer items with <140 mg sodium/serving.', 'Keep the salt shaker off the dining table.', 'Limit caffeine and avoid smoking.'],
    redFlagsAr: 'لا تضف بدائل ملح البوتاسيوم إلا بعد استشارة الطبيب إذا كنت تتناول أدوية ضغط أو لديك مرض كلوي.',
    redFlagsEn: 'Check with your doctor before using potassium salt substitutes, especially with ACEi/ARB or CKD.',
  },
  {
    id: 'ibs_low_fodmap',
    titleAr: 'دليل القولون العصبي (Low-FODMAP)',
    titleEn: 'IBS Low-FODMAP Starter Guide',
    subtitleAr: 'تهدئة الانتفاخ والغازات وتنظيم حركة الأمعاء',
    subtitleEn: 'Calm Bloating & Identify Food Triggers',
    accent: '#0f766e',
    coreRuleAr: 'مرحلة إقصاء مؤقتة (2–6 أسابيع) للأطعمة عالية التخمّر، ثم إعادة إدخال تدريجي لمعرفة المحفّزات.',
    coreRuleEn: 'Short elimination phase (2–6 weeks) followed by structured reintroduction.',
    eatFreelyAr: ['الخضروات الآمنة: خيار، كوسا، جزر، باذنجان، بطاطس، سبانخ، خس', 'الفواكه الآمنة: فراولة، توت، برتقال، كيوي، موز غير ناضج تماماً', 'الأرز، الشوفان، الكينوا، الدجاج، السمك، البيض، وزبادي خالي لاكتوز'],
    eatFreelyEn: ['Low-FODMAP veg: cucumber, zucchini, carrot, eggplant, potato, spinach, lettuce', 'Low-FODMAP fruits: strawberry, berries, orange, kiwi, unripe banana', 'Rice, oats, quinoa, chicken, fish, eggs, lactose-free yogurt'],
    limitAvoidAr: ['الثوم والبصل (استبدلهما بزيت منقوع بالثوم)، القرنبيط، والكرنب بكميات كبيرة', 'التفاح، البطيخ، المانجو، العسل، والمحليات التي تنتهي بـ (-ol)', 'البقوليات غير المنقوعة والحليب العادي والقمح بكثرة'],
    limitAvoidEn: ['Garlic, onion, large portions of cauliflower/cabbage', 'Apple, watermelon, mango, honey, sugar alcohols (-ol)', 'Excess beans/lentils, regular milk, large wheat servings'],
    dailyTipsAr: ['امضغ الطعام ببطء وتناول وجبات أصغر وأكثر انتظاماً.', 'احتفظ بمفكرة بسيطة تربط الأطعمة بأعراض الانتفاخ.', 'اشرب ماء كافياً وشاي النعناع الدافئ لتهدئة المغص.'],
    dailyTipsEn: ['Chew slowly and enjoy smaller, regular meals.', 'Keep a simple symptom & food trigger diary.', 'Stay hydrated; warm peppermint tea can ease cramping.'],
    redFlagsAr: 'راجع الطبيب عند وجود دم في البراز، نقص وزن غير مبرر، أو ألم يوقظك من النوم.',
    redFlagsEn: 'See a doctor for blood in stool, unexplained weight loss, or nighttime pain.',
  },
  {
    id: 'gout_uric',
    titleAr: 'دليل النقرس وارتفاع حمض اليوريك',
    titleEn: 'Gout & High Uric Acid Guide',
    subtitleAr: 'خفض البيورينات والفركتوز وترطيب الكلى',
    subtitleEn: 'Low-Purine, Low-Fructose & Hydration Plan',
    accent: '#b45309',
    coreRuleAr: 'أهم عنصرين لخفض حمض اليوريك: شرب 2.5–3 لتر ماء يومياً وتقليل اللحوم الحمراء والمشروبات السكرية.',
    coreRuleEn: 'Top levers: drink 2.5–3 L water daily and cut red/organ meats plus sugary drinks.',
    eatFreelyAr: ['الألبان قليلة الدسم (تساعد الكلى على إخراج اليوريك)', 'الكرز، الحمضيات، التوت (فيتامين C يخفض اليوريك بشكل متواضع)', 'البيض، الحبوب الكاملة، معظم الخضروات الطازجة، والماء بوفرة'],
    eatFreelyEn: ['Low-fat dairy (promotes uric acid excretion)', 'Cherries, citrus, berries (vitamin C support)', 'Eggs, whole grains, fresh vegetables, generous water'],
    limitAvoidAr: ['الأحشاء الداخلية (كبدة، كلاوي، مخ)، السردين، الأنشوجة، والمحار', 'مرقة اللحم الكثيفة واللحوم الحمراء بكميات كبيرة', 'المشروبات الغازية والعصائر المركزة الغنية بالفركتوز (HFCS)'],
    limitAvoidEn: ['Organ meats (liver, kidney), sardines, anchovies, shellfish', 'Rich meat gravies and heavy red meat portions', 'Soda and high-fructose corn syrup beverages'],
    dailyTipsAr: ['اخفض الوزن تدريجياً وتجنب الصيام القاسي المفاجئ لأنه قد يثير نوبة نقرس.', 'كوب ماء قبل النوم يساعد على تقليل تركيز البول ليلاً.'],
    dailyTipsEn: ['Lose weight gradually — crash diets can trigger gout flares.', 'Stay evenly hydrated day and evening.'],
    redFlagsAr: 'استشر طبيبك عند تكرار النوبات أو ألم المفاصل الشديد المترافق مع حرارة وتورم.',
    redFlagsEn: 'Contact your physician for recurrent acute flares or hot, swollen joints.',
  },
  {
    id: 'ckd_renal',
    titleAr: 'دليل التغذية لمرضى الكلى المزمن (CKD)',
    titleEn: 'Chronic Kidney Disease (CKD) Nutrition Guide',
    subtitleAr: 'حماية الكلى وضبط الصوديوم والبوتاسيوم والفوسفور',
    subtitleEn: 'Sodium, Potassium, Phosphorus & Protein Balance',
    accent: '#0369a1',
    coreRuleAr: 'تُضبط كمية البروتين والبوتاسيوم والفوسفور حسب مرحلة الكلى والتحاليل الدورية مع الطبيب.',
    coreRuleEn: 'Customize protein, potassium, and phosphorus to your CKD stage and latest labs.',
    eatFreelyAr: ['خضروات أقل بوتاسيوم (عند الحاجة): خيار، كوسا، خس، فلفل رومي، بصل', 'فواكه أقل بوتاسيوم: تفاح، توت، عنب، كمثرى بكميات معتدلة', 'زيوت صحية وتوابل طبيعية خالية من الملح'],
    eatFreelyEn: ['Lower-K+ veg (if restricted): cucumber, zucchini, lettuce, bell pepper', 'Lower-K+ fruits: apple, berries, grapes, pear in moderate portions', 'Heart-healthy oils and salt-free herbs'],
    limitAvoidAr: ['المضافات الفوسفاتية (المشروبات الغازية الداكنة، اللحوم المصنعة، الأجبان المطبوخة)', 'الملح الزائد والمعلبات ومكعبات المرق', 'الأطعمة عالية البوتاسيوم (موز، طماطم مركزة، بطاطس، سبانخ) فقط إذا كان البوتاسيوم مرتفعاً'],
    limitAvoidEn: ['Phosphate additives (dark colas, deli meats, processed cheeses)', 'Excess salt, canned foods, bouillon cubes', 'High-K+ foods (banana, tomato paste, potato, spinach) if serum K+ is elevated'],
    dailyTipsAr: ['سلق البطاطس والخضروات وتصفيتها يقلل جزءاً من البوتاسيوم.', 'اقرأ المكونات وتجنب أي كلمة تحتوي على (PHOS).'],
    dailyTipsEn: ['Boiling and draining diced potatoes/veg reduces potassium.', 'Scan ingredient labels and avoid any "PHOS" additives.'],
    redFlagsAr: 'راجع طبيب الكلى فوراً عند تورم الساقين، ضيق التنفس، قلة البول، أو ارتفاع البوتاسيوم (>5.5 mEq/L).',
    redFlagsEn: 'Seek urgent care for edema, shortness of breath, low urine output, or K+ >5.5 mEq/L.',
  },
  {
    id: 'post_bariatric',
    titleAr: 'دليل ما بعد جراحات السمنة (التكميم / التحويل)',
    titleEn: 'Post-Bariatric Surgery Nutrition Guide',
    subtitleAr: 'البروتين أولاً · السوائل منفصلة · المكملات مدى الحياة',
    subtitleEn: 'Protein First · Separate Fluids · Lifelong Vitamins',
    accent: '#4f46e5',
    coreRuleAr: 'القاعدة الذهبية: البروتين أولاً (60–80 جم يومياً) · افصل الشرب عن الأكل بـ 30 دقيقة.',
    coreRuleEn: 'Golden rule: Protein first (60–80g/day) · Separate drinking from eating by 30 min.',
    eatFreelyAr: ['بروتين طري عالي الجودة: زبادي يوناني، بيض، سمك، دجاج مفروم جيداً، عدس', 'مخفوق البروتين المعتمد لتغطية العجز في الشهور الأولى', 'الخضروات المطهوة جيداً بعد استقرار البروتين في الوجبة'],
    eatFreelyEn: ['Soft quality proteins: Greek yogurt, eggs, fish, tender minced chicken', 'Approved protein shakes to hit targets in early months', 'Well-cooked soft veggies after eating your protein portion'],
    limitAvoidAr: ['المشروبات الغازية، القشّة (الشاليموه)، والسكريات المركزة (خطر متلازمة الإغراق)', 'الأكل السريع أو اللقم الكبيرة أو الشرب أثناء الأكل', 'الخبز الطري والمقليات واللحوم الجافة في المراحل المبكرة'],
    limitAvoidEn: ['Carbonated drinks, straws, concentrated sugars (dumping risk)', 'Eating too fast, large bites, or drinking with meals', 'Doughy bread, fried foods, tough dry meats in early stages'],
    dailyTipsAr: ['التزم بمضغ كل لقمة 20–30 مرة والتوقف فور أول إحساس بالشبع.', 'الفيتامينات المخصصة لجراحات السمنة (B12، حديد، كالسيوم سترات، D) يومية ومدى الحياة.'],
    dailyTipsEn: ['Chew each bite 20–30 times and stop at first fullness.', 'Take bariatric multivitamin, B12, iron, calcium citrate, and Vit D daily.'],
    redFlagsAr: 'راجع الجرّاح فوراً عند القيء المستمر، ألم شديد بالبطن، خفقان، أو عدم القدرة على شرب السوائل.',
    redFlagsEn: 'Contact your surgical team immediately for persistent vomiting, severe abdominal pain, or inability to tolerate fluids.',
  },
];
