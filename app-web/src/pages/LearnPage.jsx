import React, { useState } from 'react';
import {
  BookOpen, FileText, PenTool, BookMarked, CheckSquare, Headphones,
  Mic, Search, X, Target, RotateCcw, BookmarkCheck
} from 'lucide-react';
import { ReadingPage } from './ReadingPage';
import { PdfLibraryPage } from './PdfLibraryPage';
import { WritingPage } from './WritingPage';
import { VocabularyPage } from './VocabularyPage';
import { GrammarPage } from './GrammarPage';
import { ListeningPage } from './ListeningPage';
import { SpeakingPage } from './SpeakingPage';
import { DailyQuestsPanel, MistakeBankPanel, QuickVocabPanel } from './PracticeHubExtras';

export function LearnPage() {
  const [tab, setTab] = useState('reading');
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    { id: 'reading', label: 'Reading', icon: BookOpen },
    { id: 'listening', label: 'Listening', icon: Headphones },
    { id: 'speaking', label: 'Speaking', icon: Mic },
    { id: 'writing', label: 'Writing', icon: PenTool },
    { id: 'vocabulary', label: 'Vocabulary', icon: BookMarked },
    { id: 'grammar', label: 'Grammar', icon: CheckSquare },
    { id: 'pdfs', label: 'PDFs', icon: FileText },
    { id: 'quests', label: 'Quests', icon: Target },
    { id: 'mistakes', label: 'Mistakes', icon: RotateCcw },
    { id: 'mywords', label: 'My Words', icon: BookmarkCheck },
  ];

  return (
    <div className="grid" style={{ gap: '1rem' }}>
      <div className="flex items-center justify-between gap-3" style={{ flexWrap: 'wrap', borderBottom: '1px solid var(--slate-200)', paddingBottom: '0.75rem' }}>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t.id)}>
                <Icon size={15} /> {t.label}
                {t.beta && (
                  <span style={{
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    padding: '1px 5px',
                    borderRadius: 999,
                    background: '#F59E0B',
                    color: '#0B1F3A',
                    marginLeft: 2,
                    letterSpacing: '0.03em',
                  }}>
                    BETA
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2" style={{ minWidth: 220, flex: '1 1 240px', maxWidth: 340, position: 'relative' }}>
          <Search size={16} color="#64748B" style={{ flexShrink: 0 }} />
          <input
            className="input"
            placeholder={`Search in ${tabs.find((x) => x.id === tab)?.label || 'Learn'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {tab === 'reading' && <ReadingPage searchQuery={searchQuery} />}
      {tab === 'listening' && <ListeningPage searchQuery={searchQuery} />}
      {tab === 'speaking' && <SpeakingPage />}
      {tab === 'pdfs' && <PdfLibraryPage searchQuery={searchQuery} />}
      {tab === 'writing' && <WritingPage searchQuery={searchQuery} />}
      {tab === 'vocabulary' && <VocabularyPage searchQuery={searchQuery} />}
      {tab === 'grammar' && <GrammarPage searchQuery={searchQuery} />}
      {tab === 'quests' && <DailyQuestsPanel />}
      {tab === 'mistakes' && <MistakeBankPanel />}
      {tab === 'mywords' && <QuickVocabPanel />}
    </div>
  );
}
