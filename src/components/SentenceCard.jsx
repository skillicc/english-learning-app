import AudioPlayer from './AudioPlayer';
import './SentenceCard.css';

function SentenceCard({ sentence, isActive, onClick }) {
  const hasSpeaker = sentence.speaker;
  const isJohn = sentence.speaker === 'John';
  const hasHint = sentence.hint;

  return (
    <div
      className={`sentence-card ${isActive ? 'active' : ''} ${hasSpeaker ? 'conversation' : ''} ${isJohn ? 'john' : 'mike'} ${hasHint ? 'has-hint' : ''}`}
      onClick={onClick}
    >
      {hasSpeaker && (
        <div className={`speaker-badge ${isJohn ? 'john' : 'mike'}`}>
          {sentence.speaker}
        </div>
      )}
      <div className="sentence-number">{sentence.id}</div>

      {hasHint && (
        <div className="hint-section">
          <div className="situation-tag">{sentence.situation}</div>
          <div className="hint-text">💡 {sentence.hint}</div>
        </div>
      )}

      <div className="sentence-text">{sentence.text}</div>

      {isActive && (
        <div className="sentence-player">
          <AudioPlayer
            sentence={sentence.text}
          />
        </div>
      )}
    </div>
  );
}

export default SentenceCard;
