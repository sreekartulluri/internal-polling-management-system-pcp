import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPolls, castVote, getMyVotes, checkVote } from '../services/api';
import { toast } from 'react-toastify';

const UserDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('polls');
  const [polls, setPolls] = useState([]);
  const [myVotes, setMyVotes] = useState([]);
  const [votedPolls, setVotedPolls] = useState({});
  const [selectedOptions, setSelectedOptions] = useState({});
  const [loading, setLoading] = useState(true);
  const [votingPollId, setVotingPollId] = useState(null);

  const fetchPolls = useCallback(async () => {
    try {
      const { data } = await getPolls();
      setPolls(data);

      // Check vote status for each poll
      const voteStatus = {};
      for (const poll of data) {
        try {
          const res = await checkVote(poll._id);
          if (res.data.hasVoted) {
            voteStatus[poll._id] = res.data.vote;
          }
        } catch (err) {
          // ignore individual check errors
        }
      }
      setVotedPolls(voteStatus);
    } catch (err) {
      toast.error('Failed to load polls');
    }
  }, []);

  const fetchMyVotes = useCallback(async () => {
    try {
      const { data } = await getMyVotes();
      setMyVotes(data);
    } catch (err) {
      toast.error('Failed to load your votes');
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchPolls(), fetchMyVotes()]);
      setLoading(false);
    };
    loadData();
  }, [fetchPolls, fetchMyVotes]);

  const handleSelectOption = (pollId, optionId) => {
    if (votedPolls[pollId]) return; // Already voted
    setSelectedOptions({ ...selectedOptions, [pollId]: optionId });
  };

  const handleVote = async (pollId) => {
    const optionId = selectedOptions[pollId];
    if (!optionId) {
      toast.warning('Please select an option before voting');
      return;
    }

    setVotingPollId(pollId);
    try {
      await castVote(pollId, optionId);
      toast.success('Vote cast successfully!');

      // Refresh data
      await Promise.all([fetchPolls(), fetchMyVotes()]);
      // Clear selection
      const newSelected = { ...selectedOptions };
      delete newSelected[pollId];
      setSelectedOptions(newSelected);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cast vote';
      toast.error(msg);
    } finally {
      setVotingPollId(null);
    }
  };

  const getSelectedOptionText = (poll, vote) => {
    if (!vote) return 'N/A';
    const option = poll?.options?.find(o => o._id === vote.selectedOption);
    return option ? option.text : 'N/A';
  };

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
        <h1 className="dashboard-title">👋 Hello, {user.name}</h1>
        <p className="dashboard-subtitle">Browse active polls and cast your votes</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{polls.length}</div>
          <div className="stat-label">Active Polls</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{myVotes.length}</div>
          <div className="stat-label">Votes Cast</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{polls.length - Object.keys(votedPolls).length}</div>
          <div className="stat-label">Pending Votes</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'polls' ? 'active' : ''}`}
          onClick={() => setActiveTab('polls')}
        >
          📊 Active Polls
        </button>
        <button
          className={`tab ${activeTab === 'myvotes' ? 'active' : ''}`}
          onClick={() => setActiveTab('myvotes')}
        >
          ✅ My Votes
        </button>
      </div>

      {/* Active Polls Tab */}
      {activeTab === 'polls' && (
        <div className="polls-grid">
          {polls.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <p className="empty-state-text">No active polls available right now</p>
            </div>
          ) : (
            polls.map(poll => {
              const hasVoted = !!votedPolls[poll._id];
              const userVote = votedPolls[poll._id];

              return (
                <div key={poll._id} className="poll-card">
                  <div className="card-header">
                    <h3 className="poll-question">{poll.question}</h3>
                    {hasVoted && (
                      <span className="voted-badge">✓ Voted</span>
                    )}
                  </div>

                  <div className="poll-meta">
                    <span className="poll-status status-active">Active</span>
                    <span>{poll.options.length} options</span>
                    <span>{new Date(poll.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="options-list">
                    {poll.options.map(option => {
                      const isSelected = selectedOptions[poll._id] === option._id;
                      const isVotedOption = hasVoted && userVote?.selectedOption === option._id;

                      return (
                        <div
                          key={option._id}
                          className={`option-item ${isSelected ? 'selected' : ''} ${hasVoted ? 'voted' : ''} ${isVotedOption ? 'selected' : ''}`}
                          onClick={() => handleSelectOption(poll._id, option._id)}
                        >
                          <div className="option-radio"></div>
                          <span className="option-text">
                            {option.text}
                            {isVotedOption && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--success)' }}>(Your vote)</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {!hasVoted && (
                    <button
                      className="btn btn-primary"
                      onClick={() => handleVote(poll._id)}
                      disabled={!selectedOptions[poll._id] || votingPollId === poll._id}
                    >
                      {votingPollId === poll._id ? 'Submitting...' : 'Cast Vote'}
                    </button>
                  )}

                  {hasVoted && (
                    <div className="alert alert-info" style={{ marginBottom: 0 }}>
                      You have already voted in this poll. Only one vote per poll is allowed.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* My Votes Tab */}
      {activeTab === 'myvotes' && (
        <div>
          {myVotes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🗳️</div>
              <p className="empty-state-text">You haven't voted in any polls yet</p>
            </div>
          ) : (
            <div className="my-votes-list">
              {myVotes.map(vote => (
                <div key={vote._id} className="my-vote-item">
                  <div>
                    <div className="my-vote-question">{vote.poll?.question || 'Poll Deleted'}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Voted on {new Date(vote.createdAt).toLocaleDateString()} at {new Date(vote.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <span className="my-vote-choice">
                    {getSelectedOptionText(vote.poll, vote)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
