"use client";
import Image from "next/image";

function Nav() {
  return (
    <nav className="px-4 md:px-10 flex justify-between items-center sticky top-0 z-50 bg-white shadow-sm">
      {/* Logo */}
      <div className="h-16 md:h-20 py-1">
          <Image
            src="/images/abejen-logo-full.png"
            alt="Abejen Academy"
            width={900}
            height={665}
            priority
            className="h-full w-auto object-contain"
          />
      </div>
    </nav>
  );  
}

export default Nav;
