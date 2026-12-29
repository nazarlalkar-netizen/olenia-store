import { BoutiqueExperience } from '@/components/BoutiqueExperience';
import { getPublicCatalogProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { products } = await getPublicCatalogProducts();
  return <BoutiqueExperience catalogProducts={products} />;
}
