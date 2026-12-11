import { Component, type ReactNode } from 'react'

/** يمنع أن يتسبب خطأ في جزء واحد بصفحة بيضاء؛ البيانات المحلية تبقى سليمة */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }

  static getDerivedStateFromError() {
    return { error: true }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mt-10 rounded-2xl border border-line bg-surface p-6 text-center leading-8">
        حدث خطأ غير متوقع في هذه الصفحة. بياناتك محفوظة على جهازك.
        <button className="mt-3 block w-full rounded-xl bg-accent py-2 text-accent-ink" onClick={() => location.reload()}>
          إعادة التحميل
        </button>
      </div>
    )
  }
}
