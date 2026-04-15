import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

function difficultyClass(d) {
  if (d === 'easy') return 'badge badge-easy';
  if (d === 'medium') return 'badge badge-medium';
  return 'badge badge-hard';
}

export default function SheetPage() {
  const [topics, setTopics] = useState([]);
  const [activeSlug, setActiveSlug] = useState(null);
  const [topicDetail, setTopicDetail] = useState(null);
  const [completed, setCompleted] = useState(() => new Set());
  const [loadingList, setLoadingList] = useState(true);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingList(true);
      setError('');
      try {
        const data = await api.topics();
        if (cancelled) return;
        setTopics(data.topics);
        if (data.topics?.length && !activeSlug) {
          setActiveSlug(data.topics[0].slug);
        }
      } catch (e) {
        if (!cancelled) setError(e.body?.error || e.message);
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.progress();
        if (cancelled) return;
        setCompleted(new Set(data.completedProblemIds));
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeSlug) return;
    let cancelled = false;
    (async () => {
      setLoadingTopic(true);
      setError('');
      try {
        const data = await api.topicBySlug(activeSlug);
        if (cancelled) return;
        setTopicDetail(data);
      } catch (e) {
        if (!cancelled) setError(e.body?.error || e.message);
      } finally {
        if (!cancelled) setLoadingTopic(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeSlug]);

  const stats = useMemo(() => {
    if (!topicDetail?.problems?.length) return { done: 0, total: 0 };
    const total = topicDetail.problems.length;
    const done = topicDetail.problems.filter((p) => completed.has(p.id)).length;
    return { done, total };
  }, [topicDetail, completed]);

  const onToggle = useCallback(
    async (problemId, next) => {
      setCompleted((prev) => {
        const n = new Set(prev);
        if (next) n.add(problemId);
        else n.delete(problemId);
        return n;
      });
      try {
        await api.setProblemProgress(problemId, next);
      } catch {
        setCompleted((prev) => {
          const n = new Set(prev);
          if (next) n.delete(problemId);
          else n.add(problemId);
          return n;
        });
        setError('Could not save progress. Check your connection.');
      }
    },
    []
  );

  if (loadingList) {
    return <div className="center-pad">Loading sheet…</div>;
  }

  if (error && !topicDetail) {
    return <div className="center-pad">{error}</div>;
  }

  return (
    <div className="sheet-layout">
      <nav className="topic-nav" aria-label="Topics">
        <h2>Chapters</h2>
        {topics.map((t) => (
          <Link
            key={t.slug}
            to="#"
            className={`topic-link ${t.slug === activeSlug ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setActiveSlug(t.slug);
            }}
          >
            {t.title}
            <small>{t.problemCount} problems</small>
          </Link>
        ))}
      </nav>
      <section className="sheet-main">
        {loadingTopic ? (
          <div className="muted">Loading topic…</div>
        ) : topicDetail ? (
          <>
            <header>
              <h1>{topicDetail.topic.title}</h1>
              <p>{topicDetail.topic.description}</p>
              <p className="muted" style={{ marginTop: '-0.75rem', fontSize: '0.9rem' }}>
                Progress in this topic: {stats.done} / {stats.total} completed
              </p>
            </header>
            {error ? <div className="error-msg" style={{ marginBottom: '1rem' }}>{error}</div> : null}
            <table className="problem-table">
              <thead>
                <tr>
                  <th style={{ width: '44px' }}>Done</th>
                  <th>Problem</th>
                  <th>Difficulty</th>
                  <th>Resources</th>
                </tr>
              </thead>
              <tbody>
                {topicDetail.problems.map((p) => (
                  <tr key={p.id}>
                    <td className="check-wrap">
                      <input
                        type="checkbox"
                        checked={completed.has(p.id)}
                        onChange={(e) => onToggle(p.id, e.target.checked)}
                        aria-label={`Mark ${p.title} as completed`}
                      />
                    </td>
                    <td>{p.title}</td>
                    <td>
                      <span className={difficultyClass(p.difficulty)}>{p.difficulty}</span>
                    </td>
                    <td>
                      <div className="links-cell">
                        {p.youtubeUrl ? (
                          <a href={p.youtubeUrl} target="_blank" rel="noreferrer">
                            YouTube
                          </a>
                        ) : null}
                        {p.practiceUrl ? (
                          <a href={p.practiceUrl} target="_blank" rel="noreferrer">
                            Practice
                          </a>
                        ) : null}
                        {p.articleUrl ? (
                          <a href={p.articleUrl} target="_blank" rel="noreferrer">
                            Article
                          </a>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <div className="muted">Select a topic.</div>
        )}
      </section>
    </div>
  );
}
