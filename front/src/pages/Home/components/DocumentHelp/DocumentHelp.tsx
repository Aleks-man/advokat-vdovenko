import { useEffect, useRef, useState } from 'react'
import { routes } from '@/app/routes'
import { Link } from 'react-router-dom'
import './DocumentHelp.css'
const documentQuestions = [
  {
    title: 'Повестка',
    text: 'Уточним, куда, когда и в каком качестве вас вызывают.',
  },
  {
    title: 'Решение суда',
    text: 'Посмотрю документ и обсудим, с чем вы не согласны.',
  },
  {
    title: 'Пока нет документов',
    text: 'Расскажите, что произошло. Выясним, какие сведения нужны.',
  },
]

export function DocumentHelp() {
  const sectionRef = useRef<HTMLElement>(null)
  const [backgroundReady, setBackgroundReady] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    if (typeof IntersectionObserver === 'undefined') {
      setBackgroundReady(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setBackgroundReady(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="container document-help"
      data-background-ready={backgroundReady || undefined}
      aria-labelledby="document-help-title"
    >
      <div className="document-help-content">
        <h2 id="document-help-title">Вам пришёл документ?</h2>
        <p className="document-help-lead">
          Начнём с того, что у вас на руках. Если документов нет — с вашего рассказа.
        </p>
        <ul className="document-help-details">
          {documentQuestions.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
        <Link to={routes.practice.path} className="text-link">
          В каких вопросах я могу помочь
        </Link>
      </div>
    </section>
  )
}
