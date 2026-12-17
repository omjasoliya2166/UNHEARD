import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t editorial-border bg-[#ECE8DF]/60">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C66A45]" />
              <span className="font-editorial text-xl text-[#242424]">UNHEARD</span>
            </div>
            <p className="mt-2 text-sm text-[#77736C] leading-relaxed">
              Your Voice. Your Thoughts. Your Privacy. An independent, audio-only space for honest human conversations.
            </p>
            <p className="mt-3 text-xs text-[#77736C]">
              UNHEARD is not an emergency service or a replacement for professional mental health support.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm text-[#77736C]">
            <Link to="/#about" className="hover:text-[#242424] transition-colors">
              About
            </Link>
            <Link to="/privacy" className="hover:text-[#242424] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#242424] transition-colors">
              Terms of Service
            </Link>
            <Link to="/guidelines" className="hover:text-[#242424] transition-colors">
              Community Guidelines
            </Link>
            <Link to="/contact" className="hover:text-[#242424] transition-colors">
              Contact
            </Link>
          </div>
        </div>

        <div className="mt-10 border-t editorial-border pt-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-[#77736C]">
          <span>Audio-only by design. No cameras. No automatic recordings.</span>
          <span>18+ Community Space</span>
        </div>
      </div>
    </footer>
  );
}
