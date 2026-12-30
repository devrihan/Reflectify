import { useState } from 'react';
import { ARTICLES, readingMinutes } from '../lib/articles';
import ArticleCard from './ArticleCard';
import Doodle from './Doodle';

export default function Read({ item }: { item: string }) {
  const [topic, setTopic] = useState<string | null>(null);
  const article = ARTICLES.find((candidate) => candidate.slug === item);

  if (article) {
    const more = ARTICLES.filter((candidate) => candidate !== article).slice(0, 3);
    return (
      <>
        <header className="on-dark relative overflow-hidden bg-accent text-white">
          <Doodle name={article.doodle} className="absolute -right-16 -top-10 h-96 w-96 text-violet opacity-40" />
          <div className="page relative py-14">
            <a href="#read" className="link">
              All articles
            </a>
            <h1 className="title mt-10 max-w-4xl">{article.title}</h1>
            <p className="mt-6 max-w-2xl text-xl text-white/85">{article.summary}</p>
            <p className="mt-4 text-violet">
              {article.topic}, {readingMinutes(article)} min read
            </p>
          </div>
        </header>
        <article className="page py-14">
          <div className="max-w-2xl text-lg leading-relaxed">
            {article.sections.map((section) => (
              <section key={section.heading} className="mb-10">
                <h2 className="mb-3 text-3xl">{section.heading}</h2>
                {section.text.map((paragraph) => (
                  <p key={paragraph} className="mb-4">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
            <a href={article.next.href} className="btn btn-primary">
              {article.next.label}
            </a>
            <div className="mt-12 border-t border-line pt-6 text-base">
              <h2 className="text-lg">Read more from</h2>
              <ul className="mt-2 space-y-1">
                {article.sources.map((source) => (
                  <li key={source.href}>
                    <a href={source.href} target="_blank" rel="noopener noreferrer" className="link">
                      {source.name}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-soft">General information, not medical advice.</p>
            </div>
          </div>
        </article>
        <section className="page pb-16">
          <h2 className="mb-6 text-4xl">Read next</h2>
          <div className="grid gap-4 lg:grid-cols-3">
            {more.map((candidate) => (
              <ArticleCard key={candidate.slug} article={candidate} />
            ))}
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="page py-14">
      <h1 className="title">Worth reading</h1>
      <p className="mt-4 max-w-xl text-lg">Short, plain reads on what you might be going through and what can help.</p>
      <div className="my-8 flex flex-wrap gap-2">
        {ARTICLES.map((candidate) => (
          <button
            key={candidate.topic}
            onClick={() => setTopic(topic === candidate.topic ? null : candidate.topic)}
            aria-pressed={topic === candidate.topic}
            className="chip"
          >
            {candidate.topic}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ARTICLES.filter((candidate) => !topic || candidate.topic === topic).map((candidate) => (
          <ArticleCard key={candidate.slug} article={candidate} />
        ))}
      </div>
    </div>
  );
}
