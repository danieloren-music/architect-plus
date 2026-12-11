'use client';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LABEL, PROVIDER_STYLE, SERVICES, type Provider } from '@/lib/catalog';
import { CATEGORY_ICON } from '@/components/editor/nodes';

const PROVIDERS: ('all' | Provider)[] = ['all', 'aws', 'azure', 'gcp', 'onprem', 'generic'];

export function CloudCatalog() {
  const [provider, setProvider] = useState<'all' | Provider>('all');
  const [query, setQuery] = useState('');
  const grouped = useMemo(() => {
    const matches = SERVICES.filter((service) =>
      (provider === 'all' || service.provider === provider) &&
      `${service.label} ${service.key} ${CATEGORY_LABEL[service.category]}`.toLowerCase().includes(query.toLowerCase()),
    );
    return [...new Set(matches.map((service) => service.category))].map((category) => ({
      category,
      services: matches.filter((service) => service.category === category),
    }));
  }, [provider, query]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Cloud catalog</h1>
      <p className="mt-1 text-sm text-muted">Browse services available in the diagram palette and AI architect.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search services" aria-label="Search services" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Cloud provider">
          {PROVIDERS.map((key) => (
            <button key={key} role="tab" aria-selected={provider === key} onClick={() => setProvider(key)}
              className={`rounded-md px-3 py-1.5 text-sm ${provider === key ? 'bg-cobalt text-white' : 'text-muted hover:bg-slate-100'}`}>
              {key === 'all' ? 'All providers' : PROVIDER_STYLE[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-7 space-y-7">
        {grouped.map(({ category, services }) => (
          <section key={category}>
            <h2 className="mb-3 text-sm font-semibold text-muted">{CATEGORY_LABEL[category]}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => {
                const Icon = CATEGORY_ICON[service.category];
                const style = PROVIDER_STYLE[service.provider];
                return (
                  <article key={service.key} className="flex items-center gap-3 rounded-lg border border-line bg-white p-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md" style={{ background: style.bg, color: style.fg }}><Icon size={20} /></span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium">{service.label}</h3>
                      <p className="text-xs text-muted">{style.label}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        {!grouped.length && <p className="rounded-lg border border-line p-8 text-center text-sm text-muted">No services match that search.</p>}
      </div>
    </div>
  );
}
