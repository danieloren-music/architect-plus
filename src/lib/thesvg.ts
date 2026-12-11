import type { Provider } from './catalog';

type RegistryIcon = { slug: string; title: string; aliases?: string[] };

const REGISTRY_URL = 'https://thesvg.org/api/registry.json';
const PROVIDER_PREFIX: Partial<Record<Provider, RegExp>> = {
  aws: /^aws-(amazon|aws)-/,
  azure: /^azure-/,
  gcp: /^(google-cloud|gcp)-/,
};
const WORD_ALIASES: Record<string, string[]> = {
  alb: ['application', 'load', 'balancer'],
  apigw: ['api', 'gateway'],
  appservice: ['app', 'service'],
  containerapps: ['container', 'apps'],
  keyvault: ['key', 'vault'],
  postgres: ['postgresql'],
  sqldb: ['sql', 'database'],
  vm: ['virtual', 'machine'],
};
const OMIT_WORDS = new Set(['amazon', 'aws', 'azure', 'cloud', 'google', 'microsoft']);

let registryPromise: Promise<RegistryIcon[] | null> | undefined;
const iconPromiseByService = new Map<string, Promise<string | null>>();

function tokens(value: string): string[] {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/)
    .flatMap((word) => WORD_ALIASES[word] ?? [word])
    .map((word) => word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word)
    .filter((word) => word && !OMIT_WORDS.has(word));
}

function getRegistry(): Promise<RegistryIcon[] | null> {
  if (!registryPromise) {
    registryPromise = fetch(REGISTRY_URL, { cache: 'force-cache' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`theSVG registry returned ${response.status}.`);
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== 'object' || !('icons' in payload) || !Array.isArray(payload.icons)) {
          throw new Error('theSVG registry response was invalid.');
        }
        return payload.icons.filter((icon): icon is RegistryIcon =>
          !!icon && typeof icon === 'object' &&
          'slug' in icon && typeof icon.slug === 'string' &&
          'title' in icon && typeof icon.title === 'string',
        );
      })
      .catch((error: unknown) => {
        console.error('Could not load the theSVG icon registry.', error);
        return null;
      });
  }
  return registryPromise;
}

export function getTheSvgIconUrl(kind: string, label: string, provider: Provider): Promise<string | null> {
  const cacheKey = `${provider}:${kind}:${label}`;
  const cached = iconPromiseByService.get(cacheKey);
  if (cached) return cached;

  const lookup = (async () => {
    const prefix = PROVIDER_PREFIX[provider];
    if (!prefix) return null;
    const target = new Set(tokens(`${kind.replace(/^(aws|azure|gcp)-/, '')} ${label}`));
    if (!target.size) return null;

    const icons = await getRegistry();
    if (!icons) return null;
    const match = icons
      .filter((icon) => prefix.test(icon.slug))
      .map((icon) => {
        const iconTokens = new Set(tokens(`${icon.title} ${(icon.aliases ?? []).join(' ')}`));
        const common = [...target].filter((word) => iconTokens.has(word)).length;
        return { slug: icon.slug, coverage: common / target.size, specificity: common / iconTokens.size };
      })
      .filter((item) => item.coverage >= 0.6)
      .sort((a, b) => b.coverage - a.coverage || b.specificity - a.specificity)[0];

    return match ? `https://thesvg.org/icons/${encodeURIComponent(match.slug)}/default.svg` : null;
  })();

  iconPromiseByService.set(cacheKey, lookup);
  return lookup;
}
