/** تطبيع النص العربي للبحث: حذف التشكيل والتطويل وتوحيد أشكال الألف والياء والتاء المربوطة */
export function normalizeAr(s: string) {
  return s
    .replace(/[ً-ٰٟـۖ-ۭ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
