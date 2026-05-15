import { useEffect, useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorState } from './components/ErrorState/ErrorState';
import { LoadingState } from './components/LoadingState/LoadingState';
import { useEventContent } from './hooks/useEventContent';
import { getRuntimeConfig } from './lib/config';
import { eventsPath } from './lib/routes';
import { EventCategoryPage } from './pages/EventCategoryPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsPage } from './pages/EventsPage';
import type { CheckoutRuntimeConfig } from './types';
import styles from './App.module.css';

export function App() {
  const runtimeConfig = useMemo(() => getRuntimeConfig(), []);
  const eventContent = useEventContent(runtimeConfig);

  return (
    <BrowserRouter>
      <RoutedEventsApp config={eventContent.config} contentError={eventContent.error} isContentLoading={eventContent.isLoading} />
    </BrowserRouter>
  );
}

function RoutedEventsApp({
  config,
  contentError,
  isContentLoading,
}: {
  config: CheckoutRuntimeConfig;
  contentError: string | null;
  isContentLoading: boolean;
}) {
  useScrollToEventsRoot();

  return (
    <div className={styles.checkout}>
      {isContentLoading ? (
        <div className={styles.routeState}>
          <LoadingState />
        </div>
      ) : (
        <>
          {contentError ? (
            <div className={styles.routeState}>
              <ErrorState message={`${contentError} Showing fallback event data.`} />
            </div>
          ) : null}

          <Routes>
            <Route path="/" element={<Navigate to={eventsPath()} replace />} />
            <Route path="/events" element={<Navigate to={eventsPath()} replace />} />
            <Route path="/events/" element={<EventsPage config={config} />} />
            <Route path="/events/category/:categorySlug" element={<EventCategoryPage config={config} />} />
            <Route path="/events/category/:categorySlug/" element={<EventCategoryPage config={config} />} />
            <Route path="/events/:eventSlug" element={<EventDetailPage config={config} />} />
            <Route path="/events/:eventSlug/" element={<EventDetailPage config={config} />} />
            <Route path="*" element={<Navigate to={eventsPath()} replace />} />
          </Routes>
        </>
      )}
    </div>
  );
}

function useScrollToEventsRoot() {
  const location = useLocation();

  useEffect(() => {
    window.requestAnimationFrame(() => {
      document.getElementById('events-root')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [location.pathname]);
}
