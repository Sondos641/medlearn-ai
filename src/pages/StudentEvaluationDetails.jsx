
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import StudentLayout from './StudentLayout';

const StudentEvaluationDetails = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { sessionId } = useParams();

  const [isDarkMode, setIsDarkMode] = useState(
    localStorage.getItem('darkMode') === 'true'
  );
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    const fetchEvaluation = async () => {
      if (!user?.id || !sessionId) return;

      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `http://127.0.0.1:5000/student/${user.id}/evaluations`
        );

        const contentType = response.headers.get('content-type');

        if (!contentType?.includes('application/json')) {
          throw new Error('The server returned an invalid response. Please check that Flask is running.');
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load evaluation.');
        }

        const selected = (data.evaluations || []).find(
          item => String(item.session_id) === String(sessionId)
        );

        if (!selected) {
          throw new Error('This evaluation could not be found.');
        }

        setEvaluation(selected);
      } catch (err) {
        console.error('Evaluation details error:', err);
        setError(err.message || 'Unable to load evaluation details.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluation();
  }, [user?.id, sessionId]);

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('darkMode', String(newDarkMode));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const feedback = evaluation?.feedback || {};

  const criteriaBySection = (evaluation?.criteria || []).reduce(
    (groups, criterion) => {
      const section = criterion.section || 'Other Criteria';

      if (!groups[section]) groups[section] = [];
      groups[section].push(criterion);

      return groups;
    },
    {}
  );

  const score = Number(evaluation?.score) || 0;
  const totalMarks = Number(evaluation?.total_marks) || 100;
  const percentage =
    totalMarks > 0 ? (score / totalMarks) * 100 : 0;

  const getScoreColor = (value) => {
    if (value >= 70) return '#36a58b';
    if (value >= 50) return '#d69b45';
    return '#df6477';
  };

  const scoreColor = getScoreColor(percentage);

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getFeedbackText = (item) => {
    if (typeof item === 'string') return item;

    return (
      item.criterion ||
      item.reason ||
      item.description ||
      JSON.stringify(item)
    );
  };

  const renderFeedbackList = (items, emptyMessage) => {
    if (!Array.isArray(items) || items.length === 0) {
      return <p className="detail-muted">{emptyMessage}</p>;
    }

    return (
      <ul className="detail-feedback-list">
        {items.map((item, index) => (
          <li key={index}>{getFeedbackText(item)}</li>
        ))}
      </ul>
    );
  };

  const feedbackCards = [
    {
      title: 'What You Did Well',
      icon: '✓',
      type: 'strength',
      items: feedback.did_well,
      empty: 'No strengths were recorded for this session.',
    },
    {
      title: 'Missed Criteria',
      icon: '×',
      type: 'missed',
      items: feedback.missed,
      empty: 'No missed criteria were recorded.',
    },
    {
      title: 'Partially Completed',
      icon: '◐',
      type: 'partial',
      items: feedback.partially_completed,
      empty: 'No partially completed criteria were recorded.',
    },
    {
      title: 'Not Applicable',
      icon: '—',
      type: 'neutral',
      items: feedback.not_applicable,
      empty: 'No criteria were marked as not applicable.',
    },
  ];

  const statusFor = (criterion) => {
    if (criterion.not_applicable) {
      return { label: 'Not Applicable', type: 'neutral' };
    }

    const criterionScore = Number(criterion.score) || 0;
    const maxScore = Number(criterion.max_score) || 2;

    if (criterionScore >= maxScore) {
      return { label: 'Completed', type: 'completed' };
    }

    if (criterionScore > 0) {
      return { label: 'Partial', type: 'partial' };
    }

    return { label: 'Missed', type: 'missed' };
  };

  return (
    <div className="evaluation-shell">
      <StudentLayout
        isDarkMode={isDarkMode}
        onToggleTheme={toggleDarkMode}
        onLogout={handleLogout}
      />

      <main className="evaluation-main evaluation-details-main">

        <button
          className="detail-back-link"
          onClick={() => navigate('/student/evaluation')}
        >
          <span>←</span> Back to Evaluations
        </button>

        <header className="evaluation-header detail-page-header">
          <div>
            <span className="evaluation-eyebrow">PERFORMANCE REVIEW</span>
            <h1>Detailed Evaluation</h1>
            <p>
              Review your clinical assessment results and detailed feedback.
            </p>

            {!loading && !error && evaluation && (
              <div className="detail-case-info">
                <h2>{evaluation.title || 'Practice Evaluation'}</h2>

                <div className="detail-case-meta">
                  <span>🫀 {evaluation.system || 'General'}</span>
                  <span>•</span>
                  <span>{evaluation.difficulty || 'N/A'} difficulty</span>
                  <span>•</span>
                  <span>
                    Completed {formatDate(
                      evaluation.updated_at || evaluation.created_at
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="evaluation-header-icon">✦</div>
        </header>

        {loading ? (
          <div className="evaluation-state">
            <div className="evaluation-spinner" />
            <p>Loading evaluation details...</p>
          </div>
        ) : error ? (
          <div className="evaluation-state evaluation-error">
            <span>⚠️</span>
            <h3>Unable to load evaluation</h3>
            <p>{error}</p>
            <button
              className="evaluation-primary-button"
              onClick={() => navigate('/student/evaluation')}
            >
              Back to Evaluations
            </button>
          </div>
        ) : (
          <>
            {/* OVERALL PERFORMANCE */}
            <section className="detail-section">
              <div className="detail-section-heading">
                <div>
                  <span className="evaluation-eyebrow">YOUR RESULTS</span>
                  <h2>Overall Performance</h2>
                  <p>Your final score for this clinical assessment.</p>
                </div>
              </div>

              <div className="detail-score-grid">
                <article className="detail-score-card">
                  <div className="detail-score-icon">📊</div>
                  <span className="detail-card-label">TOTAL SCORE</span>
                  <strong>{score.toFixed(1)} <small>/ {totalMarks}</small></strong>
                  <p>Marks achieved</p>
                </article>

                <article className="detail-score-card">
                  <div className="detail-score-icon">🎯</div>
                  <span className="detail-card-label">PERFORMANCE</span>
                  <strong style={{ color: scoreColor }}>
                    {percentage.toFixed(1)}%
                  </strong>
                  <p>Overall percentage</p>
                </article>
              </div>

              <div className="detail-progress-card">
                <div className="detail-progress-heading">
                  <div>
                    <h3>Score Progress</h3>
                    <p>Your overall assessment result</p>
                  </div>
                  <strong style={{ color: scoreColor }}>
                    {percentage.toFixed(1)}%
                  </strong>
                </div>

                <div className="evaluation-progress-track detail-progress-track">
                  <div
                    className="evaluation-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, percentage))}%`,
                      background: scoreColor,
                    }}
                  />
                </div>
              </div>
            </section>

            {/* EVALUATOR FEEDBACK */}
            <section className="detail-section">
              <div className="detail-section-heading">
                <div>
                  <span className="evaluation-eyebrow">FEEDBACK</span>
                  <h2>Evaluator Feedback</h2>
                  <p>
                    Understand your strengths and areas that need improvement.
                  </p>
                </div>
              </div>

              <div className="detail-feedback-grid">
                {feedbackCards.map((item) => (
                  <article
                    className={`detail-feedback-card detail-${item.type}`}
                    key={item.title}
                  >
                    <div className="detail-feedback-heading">
                      <span className="detail-feedback-icon">{item.icon}</span>
                      <h3>{item.title}</h3>
                    </div>

                    {renderFeedbackList(item.items, item.empty)}
                  </article>
                ))}
              </div>
            </section>

            {/* RECOMMENDATIONS */}
            <section className="detail-section">
              <div className="detail-section-heading">
                <div>
                  <span className="evaluation-eyebrow">NEXT STEPS</span>
                  <h2>Recommendations</h2>
                  <p>Topics to focus on to improve your clinical skills.</p>
                </div>
              </div>

              <article className="detail-recommendation-card">
                <div className="detail-recommendation-icon">💡</div>
                <div className="detail-recommendation-content">
                  <h3>Suggested Focus Topics</h3>
                  {renderFeedbackList(
                    feedback.focus_topics,
                    'No additional focus topics were recorded.'
                  )}
                </div>
              </article>

              {feedback.report_feedback && (
                <article className="detail-report-card">
                  <h3>Clinical Report Feedback</h3>
                  <p>{feedback.report_feedback}</p>
                </article>
              )}
            </section>

            {/* CLINICAL CRITERIA */}
            <section className="detail-section">
              <div className="detail-section-heading">
                <div>
                  <span className="evaluation-eyebrow">ASSESSMENT BREAKDOWN</span>
                  <h2>Clinical Criteria</h2>
                  <p>
                    Review your score and evaluator comments for each criterion.
                  </p>
                </div>

                <span className="evaluation-record-count">
                  {(evaluation.criteria || []).length} criteria
                </span>
              </div>

              {Object.entries(criteriaBySection).map(([section, criteria]) => (
                <article className="detail-criteria-section" key={section}>
                  <div className="detail-criteria-heading">
                    <h3>{section}</h3>
                    <span>
                      {criteria.length}{' '}
                      {criteria.length === 1 ? 'criterion' : 'criteria'}
                    </span>
                  </div>

                  {criteria.map((criterion, index) => {
                    const status = statusFor(criterion);

                    return (
                      <div
                        className="detail-criterion"
                        key={criterion.id || index}
                      >
                        <div className="detail-criterion-top">
                          <strong>{criterion.criterion}</strong>

                          <div className="detail-criterion-result">
                            <span className={`detail-status detail-status-${status.type}`}>
                              {status.label}
                            </span>

                            <strong className="detail-criterion-score">
                              {criterion.not_applicable
                                ? 'N/A'
                                : `${criterion.score} / ${criterion.max_score}`}
                            </strong>
                          </div>
                        </div>

                        {criterion.evidence && (
                          <div className="detail-criterion-note">
                            <strong>Evidence</strong>
                            <p>{criterion.evidence}</p>
                          </div>
                        )}

                        {criterion.reason && (
                          <div className="detail-criterion-note">
                            <strong>Evaluator Feedback</strong>
                            <p>{criterion.reason}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </article>
              ))}

              {Object.keys(criteriaBySection).length === 0 && (
                <div className="evaluation-state">
                  <div className="evaluation-empty-icon">📋</div>
                  <h3>No Clinical Criteria</h3>
                  <p>
                    No clinical criteria were found for this evaluation.
                  </p>
                </div>
              )}
            </section>

            <div className="detail-bottom-action">
              <button
                className="evaluation-primary-button"
                onClick={() => navigate('/student/evaluation')}
              >
                <span>←</span> Back to Evaluation History
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default StudentEvaluationDetails;
