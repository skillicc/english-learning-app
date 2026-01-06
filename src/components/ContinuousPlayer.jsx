import { useState, useEffect, useRef, useCallback } from 'react';
import './ContinuousPlayer.css';

const REPEAT_PER_SENTENCE = 3;
const WAIT_AFTER_HINT = 5000; // 5 seconds wait after hint

function ContinuousPlayer({ sentences, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentRepeat, setCurrentRepeat] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.8);
  const [totalListened, setTotalListened] = useState(0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [currentPhase, setCurrentPhase] = useState('hint'); // 'hint', 'waiting', 'sentence'
  const [waitCountdown, setWaitCountdown] = useState(0);
  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  const currentRepeatRef = useRef(1);
  const currentPhaseRef = useRef('hint');
  const voicesRef = useRef([]);
  const countdownTimerRef = useRef(null);
  const goToNextRef = useRef(null);
  const goToPreviousRef = useRef(null);
  const togglePlayRef = useRef(null);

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
    currentPhaseRef.current = currentPhase;
  }, [currentPhase]);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  // Keyboard arrow key support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNextRef.current();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPreviousRef.current();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Start waiting phase after hint
  const startWaitingPhase = useCallback(() => {
    setCurrentPhase('waiting');
    currentPhaseRef.current = 'waiting';
    setWaitCountdown(5);

    let countdown = 5;
    countdownTimerRef.current = setInterval(() => {
      countdown--;
      setWaitCountdown(countdown);

      if (countdown <= 0) {
        clearInterval(countdownTimerRef.current);
        if (isPlayingRef.current) {
          setCurrentPhase('sentence');
          currentPhaseRef.current = 'sentence';
          speakSentence();
        }
      }
    }, 1000);
  }, []);

  // Play a notification beep sound
  const playBeep = useCallback(() => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800; // Hz
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  }, []);

  // Play Bengali hint audio from MP3 file
  const speakHint = useCallback(() => {
    window.speechSynthesis.cancel();

    const sentence = sentences[currentIndexRef.current];
    if (!sentence || !sentence.hint) {
      // No hint, go directly to sentence
      setCurrentPhase('sentence');
      currentPhaseRef.current = 'sentence';
      speakSentence();
      return;
    }

    setCurrentPhase('hint');
    currentPhaseRef.current = 'hint';

    // Try to play Bengali audio from MP3 file
    const audioFile = `/audio/hints/hint_${sentence.id}.mp3`;
    const audio = new Audio(audioFile);

    audio.onended = () => {
      if (isPlayingRef.current) {
        startWaitingPhase();
      }
    };

    audio.onerror = () => {
      // If MP3 fails, play beep and continue
      console.log('Bengali audio not found, using beep');
      playBeep();
      if (isPlayingRef.current) {
        setTimeout(() => startWaitingPhase(), 1500);
      }
    };

    audio.play().catch(() => {
      // If play fails, use beep fallback
      playBeep();
      if (isPlayingRef.current) {
        setTimeout(() => startWaitingPhase(), 1500);
      }
    });
  }, [sentences, startWaitingPhase, playBeep]);

  // Speak English sentence (repeats 3 times)
  const speakSentence = useCallback(() => {
    window.speechSynthesis.cancel();

    const sentence = sentences[currentIndexRef.current];
    if (!sentence) return;

    const utterance = new SpeechSynthesisUtterance(sentence.text);
    utterance.lang = 'en-US';
    utterance.rate = playbackRate;
    utterance.pitch = 1;

    // Use cached voices
    const voices = voicesRef.current.length > 0
      ? voicesRef.current
      : window.speechSynthesis.getVoices();

    const englishVoice = voices.find(voice =>
      voice.lang.startsWith('en') && voice.name.includes('Google')
    ) || voices.find(voice =>
      voice.lang.startsWith('en-US')
    ) || voices.find(voice =>
      voice.lang.startsWith('en')
    ) || voices[0];

    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onend = () => {
      if (isPlayingRef.current) {
        setTotalListened(prev => prev + 1);

        setTimeout(() => {
          if (isPlayingRef.current) {
            if (currentRepeatRef.current < REPEAT_PER_SENTENCE) {
              setCurrentRepeat(prev => prev + 1);
              currentRepeatRef.current += 1;
              speakSentence();
            } else {
              // Move to next sentence - start with hint again
              const nextIndex = (currentIndexRef.current + 1) % sentences.length;
              setCurrentIndex(nextIndex);
              currentIndexRef.current = nextIndex;
              setCurrentRepeat(1);
              currentRepeatRef.current = 1;
              setCurrentPhase('hint');
              currentPhaseRef.current = 'hint';
              speakHint();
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
  }, [sentences, playbackRate]);

  // Main speak function that starts the flow
  const speakCurrent = useCallback(() => {
    speakHint();
  }, [speakHint]);

  const togglePlay = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
      setIsPlaying(false);
      setCurrentPhase('hint');
      setWaitCountdown(0);
    } else {
      setIsPlaying(true);
      speakCurrent();
    }
  };

  const goToPrevious = () => {
    window.speechSynthesis.cancel();
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
    }
    const prevIndex = currentIndex === 0 ? sentences.length - 1 : currentIndex - 1;
    setCurrentIndex(prevIndex);
    currentIndexRef.current = prevIndex;
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    setCurrentPhase('hint');
    currentPhaseRef.current = 'hint';
    setWaitCountdown(0);
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const goToNext = () => {
    window.speechSynthesis.cancel();
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
    }
    const nextIndex = (currentIndex + 1) % sentences.length;
    setCurrentIndex(nextIndex);
    currentIndexRef.current = nextIndex;
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    setCurrentPhase('hint');
    currentPhaseRef.current = 'hint';
    setWaitCountdown(0);
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  // Assign functions to refs for keyboard events
  goToNextRef.current = goToNext;
  goToPreviousRef.current = goToPrevious;
  togglePlayRef.current = togglePlay;

  const changeSpeed = () => {
    const currentSpeedIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentSpeedIndex + 1) % speeds.length;
    setPlaybackRate(speeds[nextIndex]);
  };

  const currentSentence = sentences[currentIndex];

  return (
    <div className="continuous-player-overlay">
      <div className="continuous-player">
        <button className="close-btn" onClick={onClose}>✕</button>

        <div className="player-header">
          <h2>Continuous Player</h2>
          <p>Each sentence repeats {REPEAT_PER_SENTENCE} times</p>
        </div>

        <div className="current-sentence-display">
          <div className="sentence-index">
            Sentence {currentIndex + 1} / {sentences.length}
          </div>

          {/* Phase indicator */}
          <div className="phase-indicator">
            <span className={`phase-step ${currentPhase === 'hint' ? 'active' : currentPhase !== 'hint' ? 'done' : ''}`}>
              ১. হিন্ট
            </span>
            <span className="phase-arrow">→</span>
            <span className={`phase-step ${currentPhase === 'waiting' ? 'active' : currentPhase === 'sentence' ? 'done' : ''}`}>
              ২. চেষ্টা করুন {currentPhase === 'waiting' && `(${waitCountdown}s)`}
            </span>
            <span className="phase-arrow">→</span>
            <span className={`phase-step ${currentPhase === 'sentence' ? 'active' : ''}`}>
              ৩. উত্তর
            </span>
          </div>

          {currentSentence?.hint && (
            <div className={`hint-display ${currentPhase === 'hint' ? 'speaking' : ''}`}>
              <span className="hint-situation">{currentSentence.situation}</span>
              <span className="hint-bengali">💡 {currentSentence.hint}</span>
            </div>
          )}

          {/* Waiting countdown */}
          {currentPhase === 'waiting' && (
            <div className="waiting-display">
              <div className="waiting-text">এখন বলুন...</div>
              <div className="countdown-circle">{waitCountdown}</div>
            </div>
          )}

          {/* Show sentence only during waiting and sentence phases */}
          {currentPhase !== 'hint' && (
            <div className={`sentence-content ${currentPhase === 'sentence' ? 'speaking' : ''}`}>
              {currentSentence?.text}
            </div>
          )}

          {currentPhase === 'sentence' && (
            <div className="repeat-indicator">
              {[...Array(REPEAT_PER_SENTENCE)].map((_, i) => (
                <span
                  key={i}
                  className={`repeat-dot ${i < currentRepeat ? 'active' : ''}`}
                />
              ))}
              <span className="repeat-text">Repeat {currentRepeat} of {REPEAT_PER_SENTENCE}</span>
            </div>
          )}
        </div>

        <div className="progress-dots">
          {sentences.map((_, idx) => (
            <span
              key={idx}
              className={`dot ${idx === currentIndex ? 'active' : ''} ${idx < currentIndex ? 'played' : ''}`}
              onClick={() => {
                window.speechSynthesis.cancel();
                if (countdownTimerRef.current) {
                  clearInterval(countdownTimerRef.current);
                }
                setCurrentIndex(idx);
                currentIndexRef.current = idx;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                setCurrentPhase('hint');
                currentPhaseRef.current = 'hint';
                setWaitCountdown(0);
                if (isPlaying) {
                  setTimeout(() => speakCurrent(), 100);
                }
              }}
            />
          ))}
        </div>

        <div className="player-controls">
          <button className="control-btn" onClick={goToPrevious} title="Previous">
            ⏮️
          </button>

          <button
            className={`control-btn play-btn ${isPlaying ? 'playing' : ''}`}
            onClick={togglePlay}
            title={isPlaying ? 'Pause' : 'Play All'}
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
            <span className="stat-label">Total Plays</span>
            <span className="stat-value">{totalListened}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Sentences Done</span>
            <span className="stat-value">{Math.floor(totalListened / REPEAT_PER_SENTENCE)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Full Loops</span>
            <span className="stat-value">{Math.floor(totalListened / (sentences.length * REPEAT_PER_SENTENCE))}</span>
          </div>
        </div>

        <div className="sentences-list-mini">
          {sentences.map((sentence, idx) => (
            <div
              key={sentence.id}
              className={`mini-sentence ${idx === currentIndex ? 'active' : ''}`}
              onClick={() => {
                window.speechSynthesis.cancel();
                if (countdownTimerRef.current) {
                  clearInterval(countdownTimerRef.current);
                }
                setCurrentIndex(idx);
                currentIndexRef.current = idx;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                setCurrentPhase('hint');
                currentPhaseRef.current = 'hint';
                setWaitCountdown(0);
                if (isPlaying) {
                  setTimeout(() => speakCurrent(), 100);
                }
              }}
            >
              <span className="mini-num">{idx + 1}</span>
              <span className="mini-text">{sentence.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ContinuousPlayer;
