// قائمة الأعمال الأساسية (مشتركة في الكود). البيانات الشخصية للمستخدم لا تُكتب هنا.

export type DeedKind =
  | { type: 'check' }
  | { type: 'multi'; parts: string[] } // عدة خانات منفصلة (مثل الصلوات الخمس)
  | { type: 'counter'; unit: string; target: number | TargetSetting } // كمّي بهدف (رقم ثابت أو من الإعدادات)
  | { type: 'fast' } // يقرأ ويكتب في جدول الصيام

/** أهداف عددية يحدّدها المستخدم من الإعدادات */
export type TargetSetting = 'quranTarget' | 'tahlilTarget' | 'salawatTarget' | 'qadaTarget'

export type Deed = {
  id: string
  title: string
  kind: DeedKind
  /** حقل نص اختياري تحت البند */
  note?: { placeholder: string }
  /** قائمة منسدلة اختيارية */
  select?: { placeholder: string; options: string[] }
  /** تلميح قصير يظهر تحت العنوان */
  hint?: string
  /** بند بارز (مثل عمل أم داود) */
  featured?: boolean
}

export const GENERAL_DEEDS: Deed[] = [
  {
    id: 'prayers',
    title: 'الصلوات الخمس في أول وقتها',
    kind: { type: 'multi', parts: ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'] },
  },
  {
    id: 'quran',
    title: 'ورد من القرآن',
    kind: { type: 'counter', unit: 'صفحة', target: 'quranTarget' },
  },
  {
    id: 'istighfar',
    title: 'الاستغفار ٧٠ مرة',
    hint: '«أستغفر الله وأتوب إليه»',
    kind: { type: 'multi', parts: ['صباحاً', 'مساءً'] },
  },
  {
    id: 'tahlil',
    title: 'التهليل',
    hint: '«لا إله إلّا الله»',
    kind: { type: 'counter', unit: 'مرة', target: 'tahlilTarget' },
  },
  {
    id: 'salawat-count',
    title: 'الصلاة على محمد وآل محمد',
    hint: '«اللهمّ صلّ على محمّدٍ وآلِ محمّد»',
    kind: { type: 'counter', unit: 'مرة', target: 'salawatTarget' },
  },
  {
    id: 'salat-layl',
    title: 'صلاة الليل',
    hint: 'إحدى عشرة ركعة: ثمانٍ نافلة الليل، وركعتا الشفع، وركعة الوتر',
    kind: { type: 'check' },
  },
  {
    id: 'rajab-two-rakaat',
    title: 'ركعتا شهر رجب',
    hint: 'كلّ ليلة ركعتان: الحمد، والكافرون ٣، والتوحيد، ثم التهليل',
    kind: { type: 'check' },
  },
  {
    id: 'qada',
    title: 'الصلاة الفائتة (القضاء)',
    hint: 'قضاء صلوات لم تُصلَّ سابقاً',
    kind: { type: 'counter', unit: 'صلاة', target: 'qadaTarget' },
  },
  {
    id: 'ya-man-arjuhu',
    title: 'دعاء «يا مَن أرجوه لكل خير»',
    hint: 'صباحاً ومساءً وبعد الصلوات',
    kind: { type: 'check' },
  },
  {
    id: 'post-prayer-duas',
    title: 'أدعية مأثورة بعد الفرائض',
    kind: { type: 'check' },
  },
  {
    id: 'sadaqa',
    title: 'الصدقة ولو يسيرة',
    kind: { type: 'check' },
    note: { placeholder: 'المبلغ أو نوع الصدقة (اختياري)' },
  },
  {
    id: 'ziyara',
    title: 'زيارة مأثورة',
    kind: { type: 'check' },
    select: {
      placeholder: 'أي زيارة؟ (اختياري)',
      options: ['زيارة الإمام الحسين (ع)', 'زيارة عاشوراء', 'زيارة آل ياسين', 'زيارة أمين الله', 'زيارة وارث', 'أخرى'],
    },
  },
  {
    id: 'muraqaba',
    title: 'مراقبة النفس وتجنّب المعاصي',
    hint: 'سلمتُ اليوم',
    kind: { type: 'check' },
    note: { placeholder: 'تقصير أريد تداركه (اختياري، يبقى على جهازك فقط)' },
  },
  {
    id: 'wudu-sleep',
    title: 'الوضوء قبل النوم',
    kind: { type: 'check' },
  },
]

const fast = (id: string, hint?: string): Deed => ({ id, title: 'صيام اليوم', hint, kind: { type: 'fast' } })
const check = (id: string, title: string, hint?: string, featured?: boolean): Deed => ({
  id,
  title,
  hint,
  featured,
  kind: { type: 'check' },
})

const WHITE_DAYS_PRAYER: Record<number, string> = {
  13: 'صلاة ليلة الثالث عشر: ركعتان',
  14: 'صلاة ليلة الرابع عشر: أربع ركعات',
  15: 'صلاة ليلة الخامس عشر: ست ركعات',
}

/** أعمال خاصة تُضاف فوق القائمة العامة في يوم بعينه */
export function specialDeedsFor(day: number): Deed[] {
  const list: Deed[] = []
  if (day === 1) {
    list.push(
      fast('fast', 'أول رجب'),
      check('ghusl', 'الغسل'),
      check('ziyara-husayn', 'زيارة الإمام الحسين (ع)'),
      check(
        'raghaib',
        'صلاة ليلة الرغائب (١٢ ركعة)',
        'بين المغرب والعشاء — تُصلّى تحديداً في ليلة أول جمعة من رجب (مساء أول خميس)، وليس بالضرورة اليوم الأول نفسه',
      ),
      check('salman', 'صلاة سلمان', 'مخففة: ركعتان، ويمكن الاكتفاء بركعة'),
    )
  }
  if (day >= 13 && day <= 15) {
    list.push(fast('fast', 'الأيام البيض'), check(`white-night-${day}`, WHITE_DAYS_PRAYER[day]))
  }
  if (day === 15) {
    list.push(
      check('umm-dawud', 'عمل أم داود', 'أهم عمل في هذا اليوم — عمل طويل يُؤدّى في منتصف النهار', true),
      check('ghusl', 'الغسل'),
      check('ziyara-husayn', 'زيارة الإمام الحسين (ع)'),
      check('ten-rakaat', 'عشر ركعات'),
      check('four-rakaat', 'أربع ركعات مع دعاء «يا مُذلّ كل جبّار»'),
    )
  }
  if (day === 27) {
    list.push(
      check('ghusl', 'الغسل'),
      fast('fast', 'المبعث — يعادل صيام ٧٠ سنة'),
      check('salawat-mabath', 'الإكثار من الصلاة على محمد وآل محمد'),
      check('ziyara-nabi-amir', 'زيارة النبي (ص) وأمير المؤمنين (ع)'),
      check('mabath-12', '١٢ ركعة مع دعاء «يا عُدّتي في مُدّتي»'),
      check('kaf-nun', 'دعاء «يا من أمره بين الكاف والنون»'),
    )
  }
  if (day >= 28 && day <= 30) {
    list.push(
      fast('fast', 'أواخر الشهر — صيام يومين أو ثلاثة من آخره'),
      check('muhasaba', 'محاسبة النفس (أسبوعية/شهرية)'),
      check('istighfar-end', 'الاستغفار قبل انقضاء الشهر'),
    )
  }
  return list
}

/** ملاحظات افتراضية لجدول الصيام */
export const DEFAULT_FAST_NOTES: Record<number, string> = {
  1: 'أول رجب',
  13: 'الأيام البيض',
  14: 'الأيام البيض',
  15: 'الأيام البيض',
  27: 'المبعث',
  28: 'أواخر رجب',
  29: 'أواخر رجب',
  30: 'أواخر رجب',
}
