import { Suspense } from "react";
import ProductList from "@/components/ProductList";

const ProductsPage = () => {
  return (
    <div className="">
      <Suspense fallback={<p className="py-12 text-center">Loading products...</p>}>
        <ProductList params="products" />
      </Suspense>
    </div>
  );
};

export default ProductsPage;