import React, { useEffect, useState } from 'react';
import { Layers, RotateCw, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api/client';
import { LoadingState } from '../components/UI';

export function FlashcardsPage() {
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);

  useEffect(() => {
    apiRequest('/vocabulary')
      .then((res) => setWords(res.words || res.items || []))
      .catch(() => setWords([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  const current = words[index];

  const next = (markKnown = false) => {
    if (markKnown) setKnownCount((c) => c + 1);
    setFlipped(false);
    setIndex((i) => (i + 1 < words.length ? i + 1 : 0));
  };

  const prev = () => {
    setFlipped(false);
    setIndex((i) => (i - 1 >= 0 ? i - 1 : Math.max(0, words.length - 1)));
  };

  return (
    <div className="grid" style={{ gap: '1.25rem', maxWidth: 680, margin: '0 auto', width: '100%' }}>
      <div className="card flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
            <Layers size={22} color="var(--blue-600)" /> Vocabulary Flashcards
          </h1>
          <p className="muted" style={{ fontSize: '0.86rem', margin: 0 }}>
            Tap a card to reveal its meaning and example sentence.
          </p>
        </div>
        <span className="badge badge-emerald">Mastered: {knownCount}</span>
      </div>

      {!current ? (
        <div className="card">No vocabulary words found yet.</div>
      ) : (
        <>
          <div
            className="card"
            onClick={() => setFlipped((f) => !f)}
            style={{
              minHeight: 240,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center',
              cursor: 'pointer',
              background: flipped ? 'linear-gradient(135deg, #EFF6FF, #FFFFFF)' : 'var(--white)',
              borderColor: flipped ? 'var(--blue-500)' : 'var(--slate-200)',
              padding: '2rem 1.25rem',
            }}
          >
            <span className="badge badge-navy" style={{ marginBottom: '0.75rem' }}>
              {index + 1} / {words.length} · {current.level || 'IELTS'}
            </span>
            {!flipped ? (
              <>
                <h2 style={{ fontSize: '1.75rem', marginBottom: '0.4rem' }}>{current.word}</h2>
                {current.phonetic && <div className="muted" style={{ fontSize: '0.95rem' }}>{current.phonetic}</div>}
                <div className="muted" style={{ fontSize: '0.8rem', marginTop: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <RotateCw size={14} /> Tap to flip card
                </div>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: '1.3rem', color: 'var(--blue-600)', marginBottom: '0.5rem' }}>
                  {current.definition || current.translation_uz || current.meaning}
                </h3>
                {current.example_sentence && (
                  <p className="muted" style={{ fontSize: '0.92rem', maxWidth: 480, margin: 0 }}>
                    “{current.example_sentence}”
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-between" style={{ gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" onClick={prev}>
              <ArrowLeft size={16} /> Previous
            </button>
            <button type="button" className="btn btn-primary" onClick={() => next(true)}>
              <CheckCircle2 size={16} /> I Know This
            </button>
            <button type="button" className="btn btn-outline" onClick={() => next(false)}>
              Next <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
