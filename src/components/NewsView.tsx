import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { NewsArticle, NewsCategory } from '../types/football';

interface NewsViewProps {
  articles?: NewsArticle[];
  selectedArticleId: string | null;
  onSelectArticle: (id: string | null) => void;
}

const CATEGORIES: Array<{ id: 'all' | NewsCategory; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'analysis', label: 'تحليل' },
  { id: 'arab', label: 'دوريات عربية' },
  { id: 'europe', label: 'أوروبا' },
  { id: 'transfers', label: 'انتقالات' },
];

export const NewsView: React.FC<NewsViewProps> = ({
  articles = [],
  selectedArticleId,
  onSelectArticle,
}) => {
  const [category, setCategory] = useState<'all' | NewsCategory>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredArticles = useMemo(() => {
    if (category === 'all') return articles;
    return articles.filter((a) => a.category === category);
  }, [articles, category]);

  const activeArticle: NewsArticle | undefined = useMemo(
    () => articles.find((a) => a.id === selectedArticleId),
    [articles, selectedArticleId]
  );

  const featured = category === 'all' ? filteredArticles[0] : undefined;
  const gridItems = featured ? filteredArticles.slice(1) : filteredArticles;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            الأخبار والتحليلات
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            تغطية متكاملة لأبرز مواجهات اليوم وقراءات فنية في الكرة العربية والأوروبية
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#141B22] rounded-xl overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-white dark:bg-[#1E293B] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Story */}
      {featured && (
        <button
          type="button"
          onClick={() => onSelectArticle(featured.id)}
          className="w-full text-right group bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="lg:col-span-7 min-h-[240px] lg:min-h-[340px] overflow-hidden bg-slate-900">
            {featured.imageUrl && !failedImages[featured.id] ? (
              <img
                src={featured.imageUrl}
                alt={featured.imageAlt ?? featured.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [featured.id]: true }))
                }
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full pitch-surface" />
            )}
          </div>
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {featured.categoryLabel} · {featured.publishedAt} · {featured.readTime}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white leading-snug group-hover:text-[#0B6B43] dark:group-hover:text-emerald-400 transition-colors">
              {featured.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {featured.summary}
            </p>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-2">
              بقلم {featured.author}
            </div>
          </div>
        </button>
      )}

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {gridItems.map((article) => (
          <button
            key={article.id}
            type="button"
            onClick={() => onSelectArticle(article.id)}
            className="text-right group bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
          >
            {article.imageUrl && !failedImages[article.id] ? (
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
                <img
                  src={article.imageUrl}
                  alt={article.imageAlt ?? article.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                  }
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
            ) : null}

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {article.categoryLabel} · {article.publishedAt}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#0B6B43] dark:group-hover:text-emerald-400 transition-colors">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {article.summary}
                </p>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <span>{article.author}</span>
                <span>{article.readTime}</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
          onClick={() => onSelectArticle(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeArticle.title}
        >
          <article
            className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#141B22] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeArticle.categoryLabel} · {activeArticle.publishedAt} · {activeArticle.readTime}
              </div>
              <button
                type="button"
                onClick={() => onSelectArticle(null)}
                aria-label="إغلاق المقال"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 sm:p-8 space-y-5">
              {activeArticle.imageUrl && !failedImages[activeArticle.id] && (
                <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-900">
                  <img
                    src={activeArticle.imageUrl}
                    alt={activeArticle.imageAlt ?? activeArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white leading-snug">
                {activeArticle.title}
              </h2>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                بقلم {activeArticle.author}
              </div>
              <div className="space-y-4 text-[15px] leading-8 text-slate-700 dark:text-slate-300">
                {activeArticle.body.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
