import { useState, useRef, useEffect, useCallback } from 'react';
import './AudioPlayer.css';

function AudioPlayer({ sentence }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.8);
  const [repeatCount, setRepeatCount] = useState(0);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const utteranceRef = useRef(null);
  const isLoopingRef = useRef(false);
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
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  useEffect(() => {
    setIsPlaying(false);
    setRepeatCount(0);
    window.speechSynthesis.cancel();
  }, [sentence]);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback(() => {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(sentence);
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

    utterance.onstart = () => {
      setIsPlaying(true);
    };

    utterance.onend = () => {
      setRepeatCount(prev => prev + 1);
      if (isLoopingRef.current) {
        setTimeout(() => {
          speak();
        }, 500);
      } else {
        setIsPlaying(false);
      }
    };

    utterance.onerror = (e) => {
      console.error('Speech error:', e);
      setIsPlaying(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [sentence, playbackRate]);

  const togglePlay = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      speak();
    }
  };

  const toggleLoop = () => {
    setIsLooping(!isLooping);
  };

  const changeSpeed = () => {
    const currentIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % speeds.length;
    setPlaybackRate(speeds[nextIndex]);
  };

  const replay = () => {
    window.speechSynthesis.cancel();
    speak();
  };

  return (
    <div className="audio-player">
      <div className="player-controls">
        <button
          className={`control-btn play-btn ${isPlaying ? 'playing' : ''}`}
          onClick={togglePlay}
          title={isPlaying ? 'Stop' : 'Play'}
        >
          {isPlaying ? '⏹️' : '▶️'}
        </button>

        <button
          className="control-btn replay-btn"
          onClick={replay}
          title="Replay"
        >
          🔄
        </button>

        <button
          className={`control-btn loop-btn ${isLooping ? 'active' : ''}`}
          onClick={toggleLoop}
          title={isLooping ? 'Loop On' : 'Loop Off'}
        >
          🔁
        </button>

        <button
          className="control-btn speed-btn"
          onClick={changeSpeed}
          title="Change Speed"
        >
          {playbackRate}x
        </button>
      </div>

      <div className="repeat-counter">
        Listened: <strong>{repeatCount}</strong> times
      </div>

      <div className="tts-info">
        Using Text-to-Speech
      </div>
    </div>
  );
}

export default AudioPlayer;
