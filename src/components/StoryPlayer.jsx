import { useState, useEffect, useRef, useCallback } from 'react';
import './StoryPlayer.css';

const REPEAT_PER_SENTENCE = 3;

function StoryPlayer({ storyData, onClose }) {
  const [currentChapter, setCurrentChapter] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentRepeat, setCurrentRepeat] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.8);
  const [totalListened, setTotalListened] = useState(0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [showChapterList, setShowChapterList] = useState(false);

  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  const currentRepeatRef = useRef(1);
  const currentChapterRef = useRef(0);
  const voicesRef = useRef([]);

  const speeds = [0.6, 0.7, 0.8, 0.9, 1];

  const chapters = storyData.chapters;
  const currentSentences = chapters[currentChapter]?.sentences || [];
  const currentSentence = currentSentences[currentIndex];

  // Load voices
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
    currentChapterRef.current = currentChapter;
  }, [currentChapter]);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const getVoiceForSpeaker = useCallback((speaker) => {
    const voices = voicesRef.current.length > 0
      ? voicesRef.current
      : window.speechSynthesis.getVoices();

    // Different voice characteristics for different speakers
    if (speaker === 'Alex' || speaker === 'John') {
      return voices.find(v => v.lang.startsWith('en') && v.name.includes('David')) ||
             voices.find(v => v.lang.startsWith('en-US')) ||
             voices.find(v => v.lang.startsWith('en')) ||
             voices[0];
    } else if (speaker === 'Sarah' || speaker === 'Mike') {
      return voices.find(v => v.lang.startsWith('en') && v.name.includes('Zira')) ||
             voices.find(v => v.lang.startsWith('en-GB')) ||
             voices.find(v => v.lang.startsWith('en')) ||
             voices[0];
    } else {
      return voices.find(v => v.lang.startsWith('en')) || voices[0];
    }
  }, []);

  const speakCurrent = useCallback(() => {
    window.speechSynthesis.cancel();

    const sentences = chapters[currentChapterRef.current]?.sentences || [];
    const sentence = sentences[currentIndexRef.current];
    if (!sentence) return;

    const utterance = new SpeechSynthesisUtterance(sentence.text);
    utterance.lang = 'en-US';
    utterance.rate = playbackRate;

    // Set pitch based on speaker
    if (sentence.speaker === 'Alex' || sentence.speaker === 'John') {
      utterance.pitch = 1.0;
    } else if (sentence.speaker === 'Sarah') {
      utterance.pitch = 1.2;
    } else {
      utterance.pitch = 0.9;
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
              // Move to next sentence
              const sentences = chapters[currentChapterRef.current]?.sentences || [];
              if (currentIndexRef.current < sentences.length - 1) {
                const nextIndex = currentIndexRef.current + 1;
                setCurrentIndex(nextIndex);
                currentIndexRef.current = nextIndex;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                speakCurrent();
              } else if (currentChapterRef.current < chapters.length - 1) {
                // Move to next chapter
                const nextChapter = currentChapterRef.current + 1;
                setCurrentChapter(nextChapter);
                currentChapterRef.current = nextChapter;
                setCurrentIndex(0);
                currentIndexRef.current = 0;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                speakCurrent();
              } else {
                // Story completed, loop back
                setCurrentChapter(0);
                currentChapterRef.current = 0;
                setCurrentIndex(0);
                currentIndexRef.current = 0;
                setCurrentRepeat(1);
                currentRepeatRef.current = 1;
                speakCurrent();
              }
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
  }, [chapters, playbackRate, getVoiceForSpeaker]);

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
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      currentIndexRef.current = currentIndex - 1;
    } else if (currentChapter > 0) {
      const prevChapter = currentChapter - 1;
      const prevSentences = chapters[prevChapter]?.sentences || [];
      setCurrentChapter(prevChapter);
      currentChapterRef.current = prevChapter;
      setCurrentIndex(prevSentences.length - 1);
      currentIndexRef.current = prevSentences.length - 1;
    }
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const goToNext = () => {
    window.speechSynthesis.cancel();
    if (currentIndex < currentSentences.length - 1) {
      setCurrentIndex(currentIndex + 1);
      currentIndexRef.current = currentIndex + 1;
    } else if (currentChapter < chapters.length - 1) {
      setCurrentChapter(currentChapter + 1);
      currentChapterRef.current = currentChapter + 1;
      setCurrentIndex(0);
      currentIndexRef.current = 0;
    }
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const selectChapter = (chapterIndex) => {
    window.speechSynthesis.cancel();
    setCurrentChapter(chapterIndex);
    currentChapterRef.current = chapterIndex;
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    setCurrentRepeat(1);
    currentRepeatRef.current = 1;
    setShowChapterList(false);
    if (isPlaying) {
      setTimeout(() => speakCurrent(), 100);
    }
  };

  const changeSpeed = () => {
    const currentSpeedIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentSpeedIndex + 1) % speeds.length;
    setPlaybackRate(speeds[nextIndex]);
  };

  const totalSentences = chapters.reduce((acc, ch) => acc + ch.sentences.length, 0);
  const completedSentences = chapters.slice(0, currentChapter).reduce((acc, ch) => acc + ch.sentences.length, 0) + currentIndex;
  const progressPercent = (completedSentences / totalSentences) * 100;

  return (
    <div className="story-player-overlay">
      <div className="story-player">
        <button className="close-btn" onClick={onClose}>✕</button>

        <div className="story-header">
          <h2>{storyData.title}</h2>
          <p className="story-description">{storyData.description}</p>
        </div>

        <div className="chapter-selector">
          <button
            className="chapter-btn"
            onClick={() => setShowChapterList(!showChapterList)}
          >
            📖 {chapters[currentChapter]?.title}
          </button>

          {showChapterList && (
            <div className="chapter-list">
              {chapters.map((chapter, idx) => (
                <div
                  key={chapter.id}
                  className={`chapter-item ${idx === currentChapter ? 'active' : ''}`}
                  onClick={() => selectChapter(idx)}
                >
                  {chapter.title}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progressPercent}%` }}></div>
          <span className="progress-text">{completedSentences + 1} / {totalSentences}</span>
        </div>

        <div className="sentence-display">
          <div className="speaker-badge" data-speaker={currentSentence?.speaker}>
            {currentSentence?.speaker}
          </div>
          <div className="sentence-text">{currentSentence?.text}</div>
          <div className="repeat-indicator">
            {[...Array(REPEAT_PER_SENTENCE)].map((_, i) => (
              <span
                key={i}
                className={`repeat-dot ${i < currentRepeat ? 'active' : ''}`}
              />
            ))}
            <span className="repeat-text">Repeat {currentRepeat}/{REPEAT_PER_SENTENCE}</span>
          </div>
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

        <div className="story-stats">
          <div className="stat-item">
            <span className="stat-label">Total Plays</span>
            <span className="stat-value">{totalListened}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Chapter</span>
            <span className="stat-value">{currentChapter + 1}/{chapters.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Progress</span>
            <span className="stat-value">{Math.round(progressPercent)}%</span>
          </div>
        </div>

        <div className="sentences-list-mini">
          {currentSentences.map((sentence, idx) => (
            <div
              key={sentence.id}
              className={`mini-sentence ${idx === currentIndex ? 'active' : ''}`}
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
              <span className="mini-speaker" data-speaker={sentence.speaker}>
                {sentence.speaker}
              </span>
              <span className="mini-text">{sentence.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StoryPlayer;
