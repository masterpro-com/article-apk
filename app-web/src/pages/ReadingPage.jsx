import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Bookmark, CheckCircle2, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { LoadingState, EmptyState } from '../components/UI';

export function ReadingPage({ searchQuery = '' }) {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ category: '', difficulty: '', q: '', bookmarked: false });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category) params.set('category', filters.category);
      if (filters.difficulty) params.set('difficulty', filters.difficulty);
      if (filters.q) params.set('q', filters.q);
      if (filters.bookmarked) params.set('bookmarked', '1');
      const [artRes, catRes] = await Promise.all([
        apiRequest(`/reading/articles?${params.toString()}`),
        categories.length ? Promise.resolve({ categories }) : apiRequest('/reading/categories'),
      ]);
      setArticles(artRes.articles || []);
      if (catRes.categories) setCategories(catRes.categories);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [filters, categories.length]);

  useEffect(() => { setFilters((f) => ({ ...f, q: searchQuery })); }, [searchQuery]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1>Reading Library</h1>
          <p className="text-muted">Academic & general articles with IELTS-style comprehension practice.</p>
        </div>
      </div>

      <div className="card flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
        <div className="flex items-center gap-2" style={{ flex: '1 1 200px' }}>
          <Search size={16} color="#64748B" />
          <input
            className="input"
            placeholder="Search articles..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select className="select" style={{ width: 'auto' }} value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="select" style={{ width: 'auto' }} value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}>
          <option value="">All Levels</option>
          {['A2', 'B1', 'B2', 'C1'].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <button
          className={`btn btn-sm ${filters.bookmarked ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setFilters({ ...filters, bookmarked: !filters.bookmarked })}
        >
          <Bookmark size={14} /> Saved
        </button>
      </div>

      {loading ? <LoadingState /> : articles.length === 0 ? (
        <EmptyState title="No articles found" description="Try clearing your search or category filters." />
      ) : (
        <div className="grid grid-3">
          {articles.map((a) => (
            <Link key={a.id} to={`/reading/${a.slug}`} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="badge badge-blue">{a.category_name}</span>
                  <span className="badge badge-navy">{a.difficulty}</span>
                </div>
                <h3 style={{ fontSize: '1.05rem' }}>{a.title}</h3>
                <p className="text-muted" style={{ margin: '0.5rem 0 0' }}>{a.summary}</p>
              </div>
              <div className="flex items-center justify-between text-muted" style={{ paddingTop: '0.65rem', borderTop: '1px solid var(--slate-100)' }}>
                <span className="flex items-center gap-2"><Clock size={14} /> {a.reading_time_min} min</span>
                {Number(a.is_completed) === 1 && (
                  <span className="badge badge-green"><CheckCircle2 size={13} /> {a.score_percent}%</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
