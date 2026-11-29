
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import StudentLayout from './StudentLayout';

const StudentEvaluation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isDarkMode, setIsDarkMode] = useState(
    localStorage.getItem('darkMode') === 'true'
  );
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    if (!user?.id) return;

    const fetchEvaluations = async () => {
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
          throw new Error(data.error || 'Failed to load evaluations.');
        }

        setEvaluations(data.evaluations || []);
      } catch (err) {
        setError(err.message || 'Something went wrong while loading evaluations.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluations();
  }, [user?.id]);

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('darkMode', String(newDarkMode));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const averageScore = evaluations.length
    ? evaluations.reduce(
        (sum, evaluation) => {
          const score = Number(evaluation.score) || 0;
          const total = Number(evaluation.total_marks) || 100;
          return sum + (total > 0 ? (score / total) * 100 : 0);
        },
        0
      ) / evaluations.length
    : 0;

  const getScoreColor = (percentage) => {
    if (percentage >= 70) return '#36a58b';
    if (percentage >= 50) return '#d69b45';
    return '#df6477';
  };

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const stats = [
    {
      label: 'Total Evaluations',
      value: evaluations.length,
      description: 'Completed practice assessments',
      icon: '📝',
    },
    {
      label: 'Average Score',
      value: `${averageScore.toFixed(1)}%`,
      description: 'Your overall performance',
      icon: '📊',
    },
  ];

  return (
    <div className="evaluation-shell">
      <StudentLayout
        isDarkMode={isDarkMode}
        onToggleTheme={toggleDarkMode}
        onLogout={handleLogout}
      />

      <main className="evaluation-main">
        <header className="evaluation-header">
          <div>
            <span className="evaluation-eyebrow">PERFORMANCE</span>
            <h1>My Evaluations</h1>
            <p>Review your clinical practice performance and feedback.</p>
          </div>

          <div className="evaluation-header-icon">✦</div>
        </header>

        <section className="evaluation-stats">
          {stats.map((stat) => (
            <article className="evaluation-stat-card" key={stat.label}>
              <div className="evaluation-stat-top">
                <span className="evaluation-stat-icon">{stat.icon}</span>
                <span className="evaluation-stat-value">{stat.value}</span>
              </div>
              <h2>{stat.label}</h2>
              <p>{stat.description}</p>
            </article>
          ))}
        </section>

        <section className="evaluation-history">
          <div className="evaluation-section-heading">
            <div>
              <h2>Evaluation History</h2>
              <p>Your completed clinical practice assessments</p>
            </div>
            <span className="evaluation-record-count">
              {evaluations.length} {evaluations.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {loading ? (
            <div className="evaluation-state">
              <div className="evaluation-spinner" />
              <p>Loading your evaluations...</p>
            </div>
          ) : error ? (
            <div className="evaluation-state evaluation-error">
              <span>⚠️</span>
              <h3>Unable to load evaluations</h3>
              <p>{error}</p>
            </div>
          ) : evaluations.length === 0 ? (
            <div className="evaluation-state">
              <div className="evaluation-empty-icon">📋</div>
              <h3>No Evaluations Yet</h3>
              <p>
                Complete a practice session to receive your first clinical
                evaluation.
              </p>
              <button
                className="evaluation-primary-button"
                onClick={() => navigate('/student/practice')}
              >
                Start Practicing
                <span>→</span>
              </button>
            </div>
          ) : (
            <div className="evaluation-list">
              {evaluations.map((evaluation) => {
                const score = Number(evaluation.score) || 0;
                const totalMarks = Number(evaluation.total_marks) || 100;
                const percentage =
                  totalMarks > 0 ? (score / totalMarks) * 100 : 0;
                const scoreColor = getScoreColor(percentage);

                return (
                  <article
                    className="evaluation-card"
                    key={evaluation.session_id}
                  >
                    <div className="evaluation-card-top">
                      <div className="evaluation-card-info">
                        <span className="evaluation-card-label">
                          CLINICAL ASSESSMENT
                        </span>
                        <h3>
                          {evaluation.title || 'Practice Evaluation'}
                        </h3>
                        <div className="evaluation-meta">
                          <span>🫀 {evaluation.system || 'General'}</span>
                          <span className="evaluation-meta-dot">•</span>
                          <span>
                            {evaluation.difficulty || 'Difficulty unavailable'}
                          </span>
                        </div>
                      </div>

                      <div
                        className="evaluation-score"
                        style={{
                          '--score-color': scoreColor,
                        }}
                      >
                        <strong>{score}</strong>
                        <span>/ {totalMarks}</span>
                        <small>MARKS</small>
                      </div>
                    </div>

                    <div className="evaluation-performance">
                      <div className="evaluation-performance-labels">
                        <span>Performance</span>
                        <strong style={{ color: scoreColor }}>
                          {percentage.toFixed(1)}%
                        </strong>
                      </div>
                      <div className="evaluation-progress-track">
                        <div
                          className="evaluation-progress-fill"
                          style={{
                            width: `${Math.min(100, Math.max(0, percentage))}%`,
                            background: scoreColor,
                          }}
                        />
                      </div>
                    </div>

                    <div className="evaluation-card-footer">
                      <span className="evaluation-date">
                        <span>📅</span>
                        {formatDate(evaluation.created_at)}
                      </span>

                      <button
                        className="evaluation-view-button"
                        onClick={() =>
                          navigate(
                            `/student/evaluation/${evaluation.session_id}`
                          )
                        }
                      >
                        View Detailed Feedback
                        <span>→</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default StudentEvaluation;
