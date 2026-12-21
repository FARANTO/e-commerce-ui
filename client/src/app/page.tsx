import { Suspense } from "react";
import ProductList from "@/components/ProductList";
import Image from "next/image";

const Homepage = () => {
  return (
    <div className="">
      <div className="relative aspect-[3/1] mb-12">
        <Image src="/featured.png" alt="Featured Product" fill />
      </div>
      <Suspense fallback={<p className="py-12 text-center">Loading products...</p>}>
        <ProductList params="homepage" />
      </Suspense>
    </div>
  );
};

export default Homepage;