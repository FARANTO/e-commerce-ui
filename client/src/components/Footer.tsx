import Link from "next/link";
import Image from "next/image";

const Footer = () => {
  return (
    <footer className="mt-16 flex flex-col items-center gap-4 rounded-lg bg-gray-800 p-8">
      <Image
        src="/logo.png"
        alt="TrendService"
        width={36}
        height={36}
        className="h-9 w-9"
      />
      <Link href="/" className="text-sm text-gray-200 hover:text-white">
        Homepage
      </Link>
      <p className="text-sm text-gray-400">
        @ 2025 TrendService. All rights reserved.
      </p>
    </footer>
  );
};

export default Footer;