import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

const title = "Tersheet Filaments · H200 Replay";
const description =
  "Follow a word through Inkling-2-Mini and compare three and five passes across an article.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="desk flex h-dvh flex-col overflow-hidden">
      <header className="flex h-9 shrink-0 items-center justify-between px-4 sm:px-6">
        <span className="flex items-center gap-2 font-mono text-[11px] tracking-widest uppercase">
          <span className="size-1.5 rounded-full bg-current" /> H200 replay
        </span>
        <a
          className="flex h-full items-center gap-1 text-sm hover:underline"
          href="https://krymzonn-tersheet.static.hf.space/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Research writeup <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>
      <iframe
        title="Tersheet Filaments"
        className="min-h-0 w-full flex-1 border-0"
        src="/filaments/index.html?skin=press-plus"
      />
    </main>
  );
}
