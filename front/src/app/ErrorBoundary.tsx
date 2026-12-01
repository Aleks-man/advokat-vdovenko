import { Component, createRef, type ReactNode } from 'react'
import './ErrorBoundary.css'

type ErrorBoundaryProps = { children: ReactNode }
type ErrorBoundaryState = { hasError: boolean }

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }
  private headingRef = createRef<HTMLHeadingElement>()

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch() {
    this.headingRef.current?.focus()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="container section app-error" aria-labelledby="app-error-heading">
        <h1 id="app-error-heading" ref={this.headingRef} tabIndex={-1}>
          Не удалось открыть страницу
        </h1>
        <p>Попробуйте перезагрузить страницу.</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Перезагрузить
        </button>
      </main>
    )
  }
}
