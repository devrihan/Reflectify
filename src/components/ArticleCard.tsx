import { readingMinutes, type Article } from '../lib/articles';
import Doodle from './Doodle';

export default function ArticleCard({ article }: { article: Article }) {
  return (
    <a
      href={`#read/${article.slug}`}
      className="on-dark group relative flex h-full min-h-[21rem] flex-col overflow-hidden rounded-3xl bg-accent p-6 text-white transition-colors hover:bg-ink sm:p-7"
    >
      <p className="text-violet">{article.topic}</p>
      <h3 className="mt-2 text-3xl leading-none">{article.title}</h3>
      <p className="relative mt-auto pt-24 text-white/85">{article.summary}</p>
      <p className="relative mt-3 text-sm text-violet">{readingMinutes(article)} min read</p>
      <Doodle name={article.doodle} className="absolute -right-8 top-24 h-44 w-44 text-violet opacity-30" />
    </a>
  );
}
