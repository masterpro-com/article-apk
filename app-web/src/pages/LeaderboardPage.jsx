import React, { useEffect, useState } from 'react';
import { Trophy, Flame, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { StatusIcon } from '../utils/premiumTheme';
import { LoadingState } from '../components/UI';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/leaderboard')
      .then((res) => {
        setLeaders(res.leaders || []);
        setMyRank(res.my_rank ?? null);
      })
      .catch(() => setLeaders([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      <div className="card flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
            <Trophy size={22} color="#D97706" /> Leaderboard
          </h1>
          <p className="muted" style={{ fontSize: '0.86rem', margin: 0 }}>
            Top learners ranked by total XP and daily streak.
          </p>
        </div>
        {myRank && (
          <span className="badge badge-navy">Your Rank: #{myRank}</span>
        )}
      </div>

      <div className="card" style={{ padding: '0.5rem' }}>
        {leaders.length === 0 ? (
          <div style={{ padding: '1.25rem' }} className="muted">No rankings available yet.</div>
        ) : (
          <div className="grid" style={{ gap: '0.35rem' }}>
            {leaders.map((u, idx) => {
              const rank = idx + 1;
              const isMe = user && Number(user.id) === Number(u.id);
              const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
              return (
                <div
                  key={u.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 10,
                    background: isMe ? '#EFF6FF' : rank <= 3 ? 'var(--slate-50)' : 'transparent',
                    border: isMe ? '1px solid var(--blue-500)' : '1px solid transparent',
                  }}
                >
                  <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                    <strong style={{ width: 28, textAlign: 'center', fontSize: rank <= 3 ? '1.15rem' : '0.9rem' }}>
                      {medal}
                    </strong>
                    {u.avatar_url ? (
                      <img src={u.avatar_url} alt={u.display_name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--navy-900)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.85rem' }}>
                        {(u.display_name || u.username || 'A').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {u.display_name || u.username}
                        </span>
                        <StatusIcon user={u} size={16} />
                        <VerifiedBadge user={u} size={14} />
                      </div>
                      <div className="muted" style={{ fontSize: '0.75rem' }}>Lv.{u.current_level || 1}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                    <span className="badge badge-amber"><Flame size={12} /> {u.current_streak || 0}d</span>
                    <span className="badge badge-navy"><Sparkles size={12} /> {u.total_xp || 0} XP</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
