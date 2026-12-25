import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { PublicLayout } from "@/components/layout";

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-6 py-20">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#172B22] mb-3">
          Error 404
        </p>
        <h1 className="font-serif text-5xl sm:text-6xl text-[#252525] mb-4">
          Page Not Found
        </h1>
        <p className="text-sm text-[#5f5a52] max-w-md mb-8">
          The page you are looking for may have moved or is no longer available in our current collection.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 bg-[#172B22] text-[#EDE6D8] px-8 py-4 text-[11px] uppercase tracking-[0.2em] hover:bg-[#252525] transition-colors"
        >
          Return Home <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </PublicLayout>
  );
}
