import React, { useState } from 'react';
import './TeacherCreatePoll.css';
import { CreatePollRequest } from '../types/poll';

interface TeacherCreatePollProps {
  onCreatePoll: (data: CreatePollRequest) => void;
  isLoading?: boolean;
}

export const TeacherCreatePoll: React.FC<TeacherCreatePollProps> = ({ onCreatePoll, isLoading = false }) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [duration, setDuration] = useState(60);
  const [correctAnswerIndex, setCorrectAnswerIndex] = useState<number | null>(null);

  const addOption = () => {
    setOptions([...options, '']);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
      // Adjust correct answer index if needed
      if (correctAnswerIndex === index) {
        setCorrectAnswerIndex(null);
      } else if (correctAnswerIndex !== null && correctAnswerIndex > index) {
        setCorrectAnswerIndex(correctAnswerIndex - 1);
      }
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validOptions = options.filter(opt => opt.trim() !== '');
    if (question.trim() && validOptions.length >= 2) {
      const pollData: CreatePollRequest = {
        question: question.trim(),
        options: validOptions,
        durationSeconds: duration,
      };

      if (correctAnswerIndex !== null) {
        pollData.correctAnswerIndex = correctAnswerIndex;
      }

      onCreatePoll(pollData);
    }
  };

  return (
  <div className="teacher-dashboard">
    <div className="dashboard-content">
      {/* HEADER */}
      <div className="dashboard-header">
        <div className="badge">✨ Intervue Poll</div>

        <h1>Let’s Get Started</h1>
        <p className="subtitle">
          you’ll have the ability to create and manage polls, ask questions, and monitor your students' responses in real-time.
        </p>
      </div>

      {/* QUESTION SECTION */}
      <div className="question-section">
        <div className="section-header">
          <div className="section-label">Enter your question</div>

          <div className="duration-wrapper">
            <select
              className="duration-select"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              disabled={isLoading}
            >
              <option value={30}>30 seconds</option>
              <option value={45}>45 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={90}>90 seconds</option>
              <option value={120}>120 seconds</option>
            </select>
            <span className="duration-caret" />
          </div>
        </div>

        <div className="question-input-wrapper">
          <textarea
            className="question-textarea"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Enter your question"
            disabled={isLoading}
            maxLength={100}
          />
          <div className="char-count">{question.length}/100</div>
        </div>
      </div>

      {/* OPTIONS SECTION */}
      <div className="options-section">
        <div className="options-header">
          <div className="section-label">Edit Options</div>
          <div className="section-label">Is it Correct?</div>
        </div>

        {options.map((option, index) => (
          <div key={index} className="option-row">
            <div className="option-input-group">
              <div className="option-badge">{index + 1}</div>
              <input
                className="option-input"
                type="text"
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
                disabled={isLoading}
              />
            </div>

            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  name={`correct-${index}`}
                  checked={correctAnswerIndex === index}
                  onChange={() => setCorrectAnswerIndex(index)}
                  disabled={isLoading}
                />
                <span>Yes</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name={`correct-${index}`}
                  checked={correctAnswerIndex !== index}
                  onChange={() => {
                    if (correctAnswerIndex === index) {
                      setCorrectAnswerIndex(null);
                    }
                  }}
                  disabled={isLoading}
                />
                <span>No</span>
              </label>
            </div>

            {options.length > 2 && (
              <button
                type="button"
                className="remove-option-btn"
                onClick={() => removeOption(index)}
                disabled={isLoading}
                aria-label="Remove option"
              >
                ×
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          className="add-option-btn"
          onClick={addOption}
          disabled={isLoading}
        >
          + Add More option
        </button>
      </div>

      {/* DIVIDER + ACTION BAR */}
      <div className="divider" />

      <div className="action-bar">
        <button
          type="button"
          className="ask-question-btn"
          onClick={(e) => handleSubmit(e as any)}
          disabled={!question.trim() || options.filter(opt => opt.trim()).length < 2 || isLoading}
        >
          {isLoading ? 'Creating...' : 'Ask Question'}
        </button>
      </div>
    </div>
  </div>
);
};
