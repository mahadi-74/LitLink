import { BookOpen } from 'lucide-react';

interface FooterProps {
  onNavigate?: (target: 'home' | 'search' | 'how-it-works' | 'about-us') => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleNav = (e: React.MouseEvent, target: 'home' | 'search' | 'how-it-works' | 'about-us') => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <footer className="bg-zinc-900 text-zinc-200 py-14 mt-20 border-t border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-white">
            <BookOpen className="h-6 w-6 text-indigo-400" aria-hidden="true" />
            <span className="text-xl font-bold tracking-tight">LitLink</span>
          </div>
          <p className="text-sm text-zinc-300 leading-relaxed max-w-sm [text-wrap:pretty]">
            Turn your neighborhood into a shared library. Borrow, lend, and exchange physical books with readers nearby.
          </p>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">Explore</h3>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            <li>
              <a href="#home" onClick={(e) => handleNav(e, 'home')} className="hover:text-white transition-colors">
                Home
              </a>
            </li>
            <li>
              <a href="#search" onClick={(e) => handleNav(e, 'search')} className="hover:text-white transition-colors">
                Search &amp; Discover
              </a>
            </li>
            <li>
              <a href="#how-it-works" onClick={(e) => handleNav(e, 'how-it-works')} className="hover:text-white transition-colors">
                How It Works
              </a>
            </li>
            <li>
              <a href="#about-us" onClick={(e) => handleNav(e, 'about-us')} className="hover:text-white transition-colors">
                About Us
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">Community Guidelines</h3>
          <p className="text-sm text-zinc-300 leading-relaxed [text-wrap:pretty]">
            Every listing is reviewed by an admin before going live. Book handoffs and any borrow or sale fees are arranged offline in person between neighbors.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-zinc-800 text-sm flex flex-col sm:flex-row justify-between items-center gap-2 text-zinc-300">
        <p>© {new Date().getFullYear()} LitLink. Localized Community Book Sharing.</p>
        <p>Books are meant to be shared, not stored.</p>
      </div>
    </footer>
  );
}
