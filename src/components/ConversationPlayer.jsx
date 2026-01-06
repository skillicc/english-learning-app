import { useState, useEffect, useRef, useCallback } from 'react';
import './ConversationPlayer.css';

const REPEAT_PER_SENTENCE = 3;

function ConversationPlayer({ sentences, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentRepeat, setCurrentRepeat] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.8);
  const [totalListened, setTotalListened] = useState(0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  const currentRepeatRef = useRef(1);
  const voicesRef = useRef([]);

  const speeds = [0.6, 0.7, 0.8, 0.9, 1];

  // Load voices on mount
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        voicesRef.current = voices;
        setVoicesLoaded(true);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    currentRepeatRef.current = currentRepeat;
  }, [currentRepeat]);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const getVoiceForSpeaker = useCallback((speaker) => {
    const voices = voicesRef.current.length > 0
      ? voicesRef.current
      : window.speechSynthesis.getVoices();

    if (speaker === 'John') {
      return voices.find(voice =>
        voice.lang.startsWith('en') && voice.name.includes('David')
      ) || voices.find(voice =>
        voice.lang.startsWith('en-US') && voice.name.toLowerCase().includes('male')
      ) || voices.find(voice =>
        voice.lang.startsWith('en-US')
      ) || voices.find(voice =>
        voice.lang.startsWith('en')
      ) || voices[0];
    } else {
      return voices.find(voice =>
        voice.lang.startsWith('en') && voice.name.includes('Mark')
      ) || voices.find(voice =>
        voice.lang.startsWith('en-GB')
      ) || voices.find(voice =>
        voice.lang.startsWith('en') && voice.name.includes('Google')
      ) || voices.find(voice =>
        voice.lang.startsWith('en')
      ) || voices[0];
    }
  }, []);

  const speakCurrent = useCallback(() => {
    window.speechSynthesis.cancel();

    const sentence = sentences[currentIndexRef.current];
    if (!sentence) return;

    const utterance = new SpeechSynthesisUtterance(sentence.text);
    utterance.lang = 'en-US';
    utterance.rate = playbackRate;

    // Different pitch for different speakers
    if (sentence.speaker === 'John') {
      utterance.pitch = 1.0;
    } else {
      utterance.pitch = 0.85;
    }

    const voice = getVoiceForSpeaker(sentence.speaker);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      if (isPlayingRef.current) {
        setTotalListened(prev => prev + 1);

        setTimeout(() => {
          if (isPlayingRef.current) {
            if (currentRepeatRef.current < REPEAT_PER_SENTENCE) {
              setCurrentRepeat(prev => prev + 1);
              currentRepeatRef.current += 1;
              speakCurrent();
            } else {
              const nextIndex = (currentIndexRef.current + 1) % sentences.length;
              setCurrentIndex(nextIndex);
              currentIndexRef.current = nextIndex;
              setCurrentRepeat(1);
              currentRepeatRef.current = 1;
              speakCurrent();
            }
          }
        }, 600);
      }
    };

    utterance.onerror = (e) => {
      console.error('Speech error:', e);
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  }, [sentences, playbackRate, getVoiceForSpeaker]);

  const togglePlay = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      speakCurrent();
    }
  };

  const goToPrevious = () => {
    window.speechSynthesis.cancel();
    const prevIndex = currentIndex === 0 ? sentences.length - 1 : currentIndex - 1;
    setCurrentIndex(prevIndex);
    currentIndexRef.current = prevIndex;
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const goToNext = () => {
    window.speechSynthesis.cancel();
    const nextIndex = (currentIndex + 1) % sentences.length;
    setCurrentIndex(nextIndex);
    currentIndexRef.current = nextIndex;
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const changeSpeed = () => {
    const currentSpeedIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentSpeedIndex + 1) % speeds.length;
    setPlaybackRate(speeds[nextIndex]);
  };

  const currentSentence = sentences[currentIndex];
  const isJohn = currentSentence?.speaker === 'John';

  return (
    <div className="conversation-player-overlay">
      <div className="conversation-player">
        <button className="close-btn" onClick={onClose}>✕</button>

        <div className="player-header">
          <h2>Friend Conversation</h2>
          <p>John & Mike talking - Each line repeats {REPEAT_PER_SENTENCE} times</p>
        </div>

        <div className="speakers-display">
          <div className={`speaker-avatar john ${isJohn ? 'active' : ''}`}>
            <span>J</span>
            <p>John</p>
          </div>
          <div className="vs-text">vs</div>
          <div className={`speaker-avatar mike ${!isJohn ? 'active' : ''}`}>
            <span>M</span>
            <p>Mike</p>
          </div>
        </div>

        <div className={`current-dialogue ${isJohn ? 'john' : 'mike'}`}>
          <div className="dialogue-speaker">{currentSentence?.speaker}</div>
          <div className="dialogue-text">"{currentSentence?.text}"</div>
          <div className="repeat-indicator">
            {[...Array(REPEAT_PER_SENTENCE)].map((_, i) => (
              <span
                key={i}
                className={`repeat-dot ${i < currentRepeat ? 'active' : ''}`}
              />
            ))}
            <span className="repeat-text">Repeat {currentRepeat} of {REPEAT_PER_SENTENCE}</span>
          </div>
        </div>

        <div className="dialogue-progress">
          <span>{currentIndex + 1}</span>
          <div className="progress-bar-container">
            <div
              className="progress-bar-fill"
              style={{ width: `${((currentIndex + 1) / sentences.length) * 100}%` }}
            />
          </div>
          <span>{sentences.length}</span>
        </div>

        <div className="player-controls">
          <button className="control-btn" onClick={goToPrevious} title="Previous">
            ⏮️
          </button>

          <button
            className={`control-btn play-btn ${isPlaying ? 'playing' : ''}`}
            onClick={togglePlay}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸️' : '▶️'}
          </button>

          <button className="control-btn" onClick={goToNext} title="Next">
            ⏭️
          </button>

          <button
            className="control-btn speed-btn"
            onClick={changeSpeed}
            title="Change Speed"
          >
            {playbackRate}x
          </button>
        </div>

        <div className="stats">
          <div className="stat-item">
            <span className="stat-label">Lines Heard</span>
            <span className="stat-value">{totalListened}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Dialogues Done</span>
            <span className="stat-value">{Math.floor(totalListened / REPEAT_PER_SENTENCE)}</span>
          </div>
        </div>

        <div className="dialogue-list">
          {sentences.map((sentence, idx) => (
            <div
              key={sentence.id}
              className={`dialogue-item ${sentence.speaker.toLowerCase()} ${idx === currentIndex ? 'active' : ''}`}
              onClick={() => {
                window.speechSynthesis.cancel();
                setCurrentIndex(idx);
                currentIndexRef.current = idx;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                if (isPlaying) {
                  setTimeout(() => speakCurrent(), 100);
                }
              }}
            >
              <span className="dialogue-speaker-mini">{sentence.speaker}</span>
              <span className="dialogue-text-mini">{sentence.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ConversationPlayer;
