import { attorney } from '@/data/attorney'
import { Mail, MapPin, Phone } from 'lucide-react'
import { site } from '@/data/site'
import { MessengerLinks } from '@/components/contact/MessengerLinks/MessengerLinks'
import { Brand } from '@/components/Brand/Brand'
import { contactLinks } from '@/data/contacts'
import './Footer.css'
export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <Brand className="footer-brand" />
          <div className="footer-contacts">
            <MessengerLinks />
            <a className="footer-phone" href={contactLinks.phone}>
              <Phone size={16} aria-hidden="true" />
              <span>{site.phone}</span>
            </a>
            <a className="footer-email" href={contactLinks.email}>
              <Mail size={15} aria-hidden="true" />
              <span>{site.email}</span>
            </a>
            <a
              className="footer-address"
              href={contactLinks.map}
              target="_blank"
              rel="noopener noreferrer"
              title="Открыть адрес в Яндекс Картах"
            >
              <MapPin size={15} aria-hidden="true" />
              <span>
                {site.city}, {site.address}
              </span>
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {attorney.name}
          </span>
          <span>Частная адвокатская практика</span>
        </div>
      </div>
    </footer>
  )
}
