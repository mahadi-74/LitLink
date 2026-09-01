import { BookOpen, Mail } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-zinc-900 text-zinc-300 py-16 mt-24 border-t border-zinc-800">
      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-1 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <BookOpen className="h-6 w-6 text-indigo-400" />
            <span className="text-xl font-bold tracking-tight">LitLink</span>
          </div>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Turn your neighborhood into a shared library. Borrow, lend, and discuss books with people nearby.
          </p>
        </div>
        
        <div>
          <h4 className="text-white font-semibold mb-4">Product</h4>
          <ul className="space-y-3 text-sm">
            <li><a href="#" className="hover:text-white transition-colors">How it works</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
            <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
          </ul>
        </div>
        
        <div>
          <h4 className="text-white font-semibold mb-4">Company</h4>
          <ul className="space-y-3 text-sm">
            <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
          </ul>
        </div>
        
        <div className="col-span-1 md:col-span-1">
          <h4 className="text-white font-semibold mb-4">Stay updated</h4>
          <p className="text-sm text-zinc-400 mb-4">Join our newsletter for the latest updates and book recommendations.</p>
          <form className="flex" onSubmit={(e) => e.preventDefault()}>
            <input 
              type="email" 
              placeholder="Enter your email" 
              className="bg-zinc-800 text-white px-4 py-2 rounded-l-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full text-sm"
            />
            <button className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-r-lg transition-colors flex items-center justify-center">
              <Mail className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto px-6 mt-16 pt-8 border-t border-zinc-800 text-sm flex flex-col md:flex-row justify-between items-center text-zinc-500">
        <p>© {new Date().getFullYear()} LitLink. All rights reserved.</p>
        <p className="mt-2 md:mt-0">Designed with precision.</p>
      </div>
    </footer>
  );
}
