import type { ProviderSource } from "@/lib/markets/types";

/** The vendors' names, each linked where the vendor asks for a link: "Twelve Data, European Central Bank". */
export function SourceLinks({ sources, short = false }: { sources: readonly ProviderSource[]; short?: boolean }) {
  return sources.map((source, index) => {
    const name = short ? (source.short ?? source.label) : source.label;
    return (
      <span key={source.label}>
        {index > 0 ? ", " : null}
        {source.href ? (
          <a href={source.href} rel="noopener noreferrer" title={short && source.short ? source.label : undefined}>
            {name}
          </a>
        ) : (
          name
        )}
      </span>
    );
  });
}
