import { useMemo, useState } from 'react';
import { AvailabilityLabel } from '../AvailabilityLabel/AvailabilityLabel';
import type { CheckoutRuntimeConfig, EventCheckoutConfig } from '../../types';
import styles from './CategoryArchive.module.css';

type SortKey = 'menu_order' | 'date' | 'price' | 'price-desc' | 'title';

type CategoryArchiveProps = {
  activeCategorySlug: string;
  config: CheckoutRuntimeConfig;
  events: EventCheckoutConfig[];
  onCategorySelect: (categorySlug: string) => void;
  onOpen: (eventId: string) => void;
  onViewAll: () => void;
};

type CategorySummary = {
  count: number;
  slug: string;
  title: string;
};

function getCategorySummaries(events: EventCheckoutConfig[]) {
  const categoryMap = new Map<string, CategorySummary>();

  events.forEach((event) => {
    if (!event.categorySlug || !event.categoryTitle) return;

    const current = categoryMap.get(event.categorySlug);
    categoryMap.set(event.categorySlug, {
      count: (current?.count ?? 0) + 1,
      slug: event.categorySlug,
      title: event.categoryTitle,
    });
  });

  return Array.from(categoryMap.values()).sort((a, b) => a.title.localeCompare(b.title));
}

function getEventDate(event: EventCheckoutConfig) {
  return new Date(`${event.dateIso}T12:00:00`).getTime();
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-AU', {
    currency: 'AUD',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(amount / 100);
}

export function CategoryArchive({
  activeCategorySlug,
  config,
  events,
  onCategorySelect,
  onOpen,
  onViewAll,
}: CategoryArchiveProps) {
  const categories = useMemo(() => getCategorySummaries(events), [events]);
  const activeCategory = categories.find((category) => category.slug === activeCategorySlug);
  const activeCategoryTitle = activeCategory?.title ?? 'Workshops';
  const categoryEvents = events.filter((event) => event.categorySlug === activeCategorySlug);
  const maxTicketPrice = Math.max(...events.map((event) => event.ticketDouble), 6000);
  const [searchTerm, setSearchTerm] = useState('');
  const [maxPrice, setMaxPrice] = useState(maxTicketPrice);
  const [sortKey, setSortKey] = useState<SortKey>('menu_order');

  const visibleEvents = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return categoryEvents
      .filter((event) => {
        const matchesSearch = normalizedSearch
          ? `${event.title} ${event.overview ?? event.description ?? ''} ${event.moreDetails ?? ''} ${event.eyebrow ?? ''}`.toLowerCase().includes(normalizedSearch)
          : true;
        return matchesSearch && event.ticketSingle <= maxPrice;
      })
      .sort((first, second) => {
        if (sortKey === 'date' || sortKey === 'menu_order') {
          return getEventDate(first) - getEventDate(second);
        }

        if (sortKey === 'price') {
          return first.ticketSingle - second.ticketSingle;
        }

        if (sortKey === 'price-desc') {
          return second.ticketSingle - first.ticketSingle;
        }

        return first.title.localeCompare(second.title);
      });
  }, [categoryEvents, maxPrice, searchTerm, sortKey]);

  return (
    <section className={styles.archivePage}>
      <aside className={styles.sidebar} aria-label="Workshop filters">
        <form
          className={styles.searchForm}
          onSubmit={(submitEvent) => submitEvent.preventDefault()}
          role="search"
        >
          <label htmlFor="event-search">Search</label>
          <div>
            <input
              id="event-search"
              onChange={(inputEvent) => setSearchTerm(inputEvent.target.value)}
              placeholder="Search workshops..."
              type="search"
              value={searchTerm}
            />
            <button aria-label="Search workshops" type="submit">Search</button>
          </div>
        </form>

        <div className={styles.filterBlock}>
          <h2>Filter by price</h2>
          <label htmlFor="event-price">Up to {formatPrice(maxPrice)}</label>
          <input
            id="event-price"
            max={maxTicketPrice}
            min={3500}
            onChange={(inputEvent) => setMaxPrice(Number(inputEvent.target.value))}
            step={500}
            type="range"
            value={maxPrice}
          />
        </div>

        <div className={styles.filterBlock}>
          <h2>Categories</h2>
          <ul className={styles.categoryList}>
            {categories.map((category) => (
              <li key={category.slug}>
                <button
                  aria-current={category.slug === activeCategorySlug ? 'page' : undefined}
                  onClick={() => onCategorySelect(category.slug)}
                  type="button"
                >
                  <span>{category.title}</span>
                  <strong>{category.count}</strong>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className={styles.archiveMain}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <button onClick={onViewAll} type="button">Home</button>
          <span>/</span>
          <strong>{activeCategoryTitle}</strong>
        </nav>

        <header className={styles.archiveHeader}>
          <h1>{activeCategoryTitle}</h1>
          <p>
            Browse this workshop category, filter the results, and choose a session to view full details.
          </p>
        </header>

        <div className={styles.archiveToolbar}>
          <p role="status">
            {visibleEvents.length === categoryEvents.length
              ? `Showing all ${categoryEvents.length} results`
              : `Showing ${visibleEvents.length} of ${categoryEvents.length} results`}
          </p>
          <label>
            <span>Sort</span>
            <select onChange={(selectEvent) => setSortKey(selectEvent.target.value as SortKey)} value={sortKey}>
              <option value="menu_order">Default sorting</option>
              <option value="date">Sort by date</option>
              <option value="title">Sort by title</option>
              <option value="price">Sort by price: low to high</option>
              <option value="price-desc">Sort by price: high to low</option>
            </select>
          </label>
        </div>

        {visibleEvents.length > 0 ? (
          <div className={styles.productGrid}>
            {visibleEvents.map((event) => {
              const eventSlug = event.slug ?? event.wpEventId;

              return (
              <article className={styles.productCard} key={event.wpEventId} onClick={() => onOpen(eventSlug)}>
                <button className={styles.cardHitArea} type="button">
                  <img alt="" src={event.imageUrl} />
                  <span className={styles.categoryBadge}>{event.categoryTitle}</span>
                  <h2>{event.title}</h2>
                  <p>{formatPrice(event.ticketSingle)} - {formatPrice(event.ticketDouble)}</p>
                  <AvailabilityLabel config={config} event={event} />
                  <span className={styles.dateLine}>{event.date} / {event.time}</span>
                </button>
              </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p>No workshops match these filters.</p>
            <button
              onClick={() => {
                setSearchTerm('');
                setMaxPrice(maxTicketPrice);
              }}
              type="button"
            >
              Reset filters
            </button>
          </div>
        )}
      </main>
    </section>
  );
}
