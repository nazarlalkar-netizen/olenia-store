import { getPublicCatalogProducts } from '@/lib/catalog';
import { getCardPaymentAvailabilityServer } from '@/lib/payment-settings';
import { BoutiqueExperience } from '@/components/BoutiqueExperience';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams?: Promise<{
    product?: string | string[];
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawProductParam = resolvedParams.product;
  const initialProductSlug =
    typeof rawProductParam === 'string'
      ? rawProductParam
      : Array.isArray(rawProductParam)
      ? rawProductParam[0]
      : undefined;

  const [catalogResult, cardPaymentAvailable] = await Promise.all([
    getPublicCatalogProducts(),
    getCardPaymentAvailabilityServer(),
  ]);

  return (
    <BoutiqueExperience
      catalogProducts={catalogResult.products}
      initialProductSlug={initialProductSlug}
      cardPaymentAvailable={cardPaymentAvailable}
    />
  );
}
