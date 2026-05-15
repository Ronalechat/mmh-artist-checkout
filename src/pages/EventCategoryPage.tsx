import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { CategoryArchive } from '../components/CategoryArchive/CategoryArchive';
import { categoryPath, eventPath, eventsPath } from '../lib/routes';
import type { CheckoutRuntimeConfig } from '../types';

type EventCategoryPageProps = {
  config: CheckoutRuntimeConfig;
};

export function EventCategoryPage({ config }: EventCategoryPageProps) {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const decodedCategorySlug = categorySlug ? decodeURIComponent(categorySlug) : '';
  const hasCategory = config.events.some((event) => event.categorySlug === decodedCategorySlug);

  if (!hasCategory) {
    return <Navigate to={eventsPath()} replace />;
  }

  return (
    <CategoryArchive
      activeCategorySlug={decodedCategorySlug}
      config={config}
      events={config.events}
      onCategorySelect={(nextCategorySlug) => navigate(categoryPath(nextCategorySlug))}
      onOpen={(eventSlug) => navigate(eventPath(eventSlug), { state: { fromCategorySlug: decodedCategorySlug } })}
      onViewAll={() => navigate(eventsPath())}
    />
  );
}

