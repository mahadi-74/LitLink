import { BookOpen } from 'lucide-react';

interface FooterProps {
  onNavigate?: (target: 'home' | 'search' | 'how-it-works' | 'about-us') => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-gray-900 text-white py-14 mt-auto border-t border-gray-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <div className="flex items-center gap-2.5 mb-3.5">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">LitLink</span>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed max-w-sm [text-wrap:pretty]">
            Turn your neighborhood into a shared library. Borrow, lend, and exchange physical books with readers nearby.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3.5 text-sm uppercase tracking-wider">Explore</h3>
          <ul className="space-y-2.5 text-sm text-gray-300">
            <li>
              <button type="button" onClick={() => onNavigate?.('home')} className="hover:text-white transition-colors">
                Home
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate?.('search')} className="hover:text-white transition-colors">
                Search &amp; Discover
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate?.('how-it-works')} className="hover:text-white transition-colors">
                How It Works
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate?.('about-us')} className="hover:text-white transition-colors">
                About Us
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3.5 text-sm uppercase tracking-wider">Community Guidelines</h3>
          <p className="text-sm text-gray-300 leading-relaxed [text-wrap:pretty]">
            Every listing is reviewed by an admin before going live. Book handoffs and any borrow or sale fees are arranged offline in person between neighbors.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-gray-800 text-sm text-gray-300 flex flex-col sm:flex-row justify-between items-center gap-2">
        <p>© {new Date().getFullYear()} LitLink. Localized Community Book Sharing.</p>
        <p>Books are meant to be shared, not stored.</p>
      </div>
    </footer>
  );
}
