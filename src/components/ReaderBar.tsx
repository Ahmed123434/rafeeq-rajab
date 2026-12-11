import { updateSettings, useAppState } from '../lib/store'

/** أزرار تكبير وتصغير خط القارئ */
export function FontSizeButtons() {
  const scale = useAppState((s) => s.settings.readerScale)
  const set = (v: number) => updateSettings({ readerScale: Math.round(Math.min(2, Math.max(0.8, v)) * 10) / 10 })
  const btn = 'h-9 w-10 rounded-lg border border-line bg-surface font-semibold active:scale-95 disabled:opacity-40'
  return (
    <div className="flex items-center gap-1.5">
      <button className={btn} onClick={() => set(scale - 0.1)} disabled={scale <= 0.8} aria-label="تصغير الخط">
        A−
      </button>
      <button className={`${btn} text-lg`} onClick={() => set(scale + 0.1)} disabled={scale >= 2} aria-label="تكبير الخط">
        A+
      </button>
    </div>
  )
}
