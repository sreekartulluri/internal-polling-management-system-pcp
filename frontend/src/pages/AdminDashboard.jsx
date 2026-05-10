import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPolls, createPoll, togglePoll, deletePoll, getPollResults } from '../services/api';
import { toast } from 'react-toastify';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('polls');
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsMap, setResultsMap] = useState({});
  const [expandedResults, setExpandedResults] = useState({});

  // Create Poll form state
  const [newPoll, setNewPoll] = useState({
    question: '',
    options: [{ text: '' }, { text: '' }]
  });
  const [creating, setCreating] = useState(false);

  const fetchPolls = useCallback(async () => {
    try {
      const { data } = await getPolls();
      setPolls(data);
    } catch (err) {
      toast.error('Failed to load polls');
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchPolls();
      setLoading(false);
    };
    loadData();
  }, [fetchPolls]);

  // Create Poll handlers
  const handleQuestionChange = (e) => {
    setNewPoll({ ...newPoll, question: e.target.value });
  };

  const handleOptionChange = (index, value) => {
    const updatedOptions = [...newPoll.options];
    updatedOptions[index] = { text: value };
    setNewPoll({ ...newPoll, options: updatedOptions });
  };

  const addOption = () => {
    setNewPoll({ ...newPoll, options: [...newPoll.options, { text: '' }] });
  };

  const removeOption = (index) => {
    if (newPoll.options.length <= 2) {
      toast.warning('A poll must have at least 2 options');
      return;
    }
    const updatedOptions = newPoll.options.filter((_, i) => i !== index);
    setNewPoll({ ...newPoll, options: updatedOptions });
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();

    if (!newPoll.question.trim()) {
      toast.warning('Please enter a poll question');
      return;
    }

    const validOptions = newPoll.options.filter(o => o.text.trim());
    if (validOptions.length < 2) {
      toast.warning('Please provide at least 2 options');
      return;
    }

    setCreating(true);
    try {
      await createPoll({
        question: newPoll.question.trim(),
        options: validOptions
      });
      toast.success('Poll created successfully!');
      setNewPoll({ question: '', options: [{ text: '' }, { text: '' }] });
      await fetchPolls();
      setActiveTab('polls');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create poll';
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  // Toggle poll active/inactive
  const handleToggle = async (pollId) => {
    try {
      await togglePoll(pollId);
      toast.success('Poll status updated');
      await fetchPolls();
    } catch (err) {
      toast.error('Failed to update poll status');
    }
  };

  // Delete poll
  const handleDelete = async (pollId) => {
    if (!window.confirm('Are you sure you want to delete this poll? All associated votes will also be deleted.')) return;

    try {
      await deletePoll(pollId);
      toast.success('Poll deleted successfully');
      await fetchPolls();
    } catch (err) {
      toast.error('Failed to delete poll');
    }
  };

  // View results
  const handleViewResults = async (pollId) => {
    if (expandedResults[pollId]) {
      setExpandedResults({ ...expandedResults, [pollId]: false });
      return;
    }

    try {
      const { data } = await getPollResults(pollId);
      setResultsMap({ ...resultsMap, [pollId]: data });
      setExpandedResults({ ...expandedResults, [pollId]: true });
    } catch (err) {
      toast.error('Failed to load results');
    }
  };

  // Stats
  const totalPolls = polls.length;
  const activePolls = polls.filter(p => p.isActive).length;
  const inactivePolls = polls.filter(p => !p.isActive).length;

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">⚙️ Admin Dashboard</h1>
        <p className="dashboard-subtitle">Welcome, {user.name} — Manage polls and view results</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{totalPolls}</div>
          <div className="stat-label">Total Polls</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--success)' }}>{activePolls}</div>
          <div className="stat-label">Active Polls</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{inactivePolls}</div>
          <div className="stat-label">Inactive Polls</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'polls' ? 'active' : ''}`}
          onClick={() => setActiveTab('polls')}
        >
          📊 All Polls
        </button>
        <button
          className={`tab ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          ➕ Create Poll
        </button>
      </div>

      {/* Create Poll Tab */}
      {activeTab === 'create' && (
        <div className="create-poll-form">
          <h2 className="create-poll-title">Create New Poll</h2>
          <form onSubmit={handleCreatePoll}>
            <div className="form-group">
              <label className="form-label" htmlFor="poll-question">Poll Question</label>
              <input
                id="poll-question"
                className="form-input"
                type="text"
                placeholder="Enter your poll question..."
                value={newPoll.question}
                onChange={handleQuestionChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Options</label>
              <div className="options-inputs">
                {newPoll.options.map((option, index) => (
                  <div key={index} className="option-input-row">
                    <span className="option-number">{index + 1}</span>
                    <input
                      className="form-input"
                      type="text"
                      placeholder={`Option ${index + 1}`}
                      value={option.text}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      required
                    />
                    {newPoll.options.length > 2 && (
                      <button
                        type="button"
                        className="remove-option-btn"
                        onClick={() => removeOption(index)}
                        title="Remove option"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={addOption}>
                + Add Option
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={creating}
              style={{ marginTop: '0.5rem' }}
            >
              {creating ? 'Creating Poll...' : 'Create Poll'}
            </button>
          </form>
        </div>
      )}

      {/* All Polls Tab */}
      {activeTab === 'polls' && (
        <div className="polls-grid">
          {polls.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <p className="empty-state-text">No polls created yet. Create your first poll!</p>
            </div>
          ) : (
            polls.map(poll => {
              const results = resultsMap[poll._id];
              const showResults = expandedResults[poll._id];

              return (
                <div key={poll._id} className="poll-card">
                  <div className="card-header">
                    <h3 className="poll-question">{poll.question}</h3>
                    <span className={`poll-status ${poll.isActive ? 'status-active' : 'status-inactive'}`}>
                      {poll.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="poll-meta">
                    <span>{poll.options.length} options</span>
                    <span>Created {new Date(poll.createdAt).toLocaleDateString()}</span>
                    {poll.createdBy && <span>by {poll.createdBy.name || poll.createdBy.email}</span>}
                  </div>

                  {/* Options Preview */}
                  {!showResults && (
                    <div className="options-list">
                      {poll.options.map(option => (
                        <div key={option._id} className="option-item voted">
                          <div className="option-radio"></div>
                          <span className="option-text">{option.text}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {option.votes} vote{option.votes !== 1 ? 's' : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Detailed Results */}
                  {showResults && results && (
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        Total Votes: <strong style={{ color: 'var(--accent)' }}>{results.totalVotes}</strong>
                      </div>
                      {results.options.map(option => (
                        <div key={option._id} className="result-bar-container">
                          <div className="result-bar-header">
                            <span className="result-bar-text">{option.text}</span>
                            <span className="result-bar-stats">
                              {option.votes} vote{option.votes !== 1 ? 's' : ''} ({option.percentage}%)
                            </span>
                          </div>
                          <div className="result-bar">
                            <div
                              className="result-bar-fill"
                              style={{ width: `${option.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Admin Actions */}
                  <div className="poll-actions">
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => handleViewResults(poll._id)}
                    >
                      {showResults ? '🔼 Hide Results' : '📈 View Results'}
                    </button>
                    <button
                      className={`btn btn-sm ${poll.isActive ? 'btn-outline' : 'btn-success'}`}
                      onClick={() => handleToggle(poll._id)}
                    >
                      {poll.isActive ? '⏸ Deactivate' : '▶ Activate'}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(poll._id)}
                    >
                      🗑 Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
