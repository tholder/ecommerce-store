import { ProductForm } from "@/components/admin/product-form";
import { listCategories } from "@/lib/store";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const categories = await listCategories();
  return <ProductForm product={null} categories={categories} />;
}
