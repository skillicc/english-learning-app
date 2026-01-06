import { useState } from 'react';
import './AudioDownloader.css';

const REPEAT_PER_SENTENCE = 3;

function AudioDownloader({ sentences, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSentence, setCurrentSentence] = useState('');
  const [downloadReady, setDownloadReady] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);

  const generateAudio = async () => {
    setIsGenerating(true);
    setProgress(0);
    setDownloadReady(false);

    try {
      // Check if browser supports MediaRecorder
      if (!window.MediaRecorder) {
        alert('Your browser does not support audio recording. Please use Chrome or Edge.');
        setIsGenerating(false);
        return;
      }

      // Create audio context
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const destination = audioContext.createMediaStreamDestination();
      const mediaRecorder = new MediaRecorder(destination.stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      const chunks = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setDownloadReady(true);
        setIsGenerating(false);
      };

      mediaRecorder.start();

      // Get voices
      let voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) {
        await new Promise(resolve => {
          window.speechSynthesis.onvoiceschanged = () => {
            voices = window.speechSynthesis.getVoices();
            resolve();
          };
        });
      }

      const englishVoice = voices.find(voice =>
        voice.lang.startsWith('en') && voice.name.includes('Google')
      ) || voices.find(voice =>
        voice.lang.startsWith('en-US')
      ) || voices.find(voice =>
        voice.lang.startsWith('en')
      );

      const totalSteps = sentences.length * REPEAT_PER_SENTENCE;
      let currentStep = 0;

      // Process each sentence
      for (let i = 0; i < sentences.length; i++) {
        const sentence = sentences[i];
        setCurrentSentence(sentence.text);

        // Repeat each sentence 3 times
        for (let repeat = 0; repeat < REPEAT_PER_SENTENCE; repeat++) {
          await new Promise((resolve) => {
            const utterance = new SpeechSynthesisUtterance(sentence.text);
            utterance.lang = 'en-US';
            utterance.rate = 0.8;
            utterance.pitch = 1;

            if (englishVoice) {
              utterance.voice = englishVoice;
            }

            utterance.onend = () => {
              currentStep++;
              setProgress(Math.round((currentStep / totalSteps) * 100));
              // Pause between repeats
              setTimeout(resolve, 500);
            };

            utterance.onerror = () => {
              currentStep++;
              setProgress(Math.round((currentStep / totalSteps) * 100));
              resolve();
            };

            window.speechSynthesis.speak(utterance);
          });
        }

        // Longer pause between different sentences
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // Stop recording after a short delay
      setTimeout(() => {
        mediaRecorder.stop();
        audioContext.close();
      }, 1000);

    } catch (error) {
      console.error('Error generating audio:', error);
      alert('Error generating audio. Please try again.');
      setIsGenerating(false);
    }
  };

  const downloadAudio = () => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'english-25-smart-sentences.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const playPreview = () => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      audio.play();
    }
  };

  return (
    <div className="downloader-overlay">
      <div className="downloader-modal">
        <button className="close-btn" onClick={onClose}>✕</button>

        <div className="downloader-header">
          <h2>Download Audio</h2>
          <p>25 Smart Sentences × 3 Repeats = 75 Audio Clips</p>
        </div>

        {!isGenerating && !downloadReady && (
          <div className="downloader-info">
            <div className="info-item">
              <span className="info-icon">📝</span>
              <span>25 Sentences</span>
            </div>
            <div className="info-item">
              <span className="info-icon">🔄</span>
              <span>3 Repeats Each</span>
            </div>
            <div className="info-item">
              <span className="info-icon">🐢</span>
              <span>Slow Speed (0.8x)</span>
            </div>

            <button className="generate-btn" onClick={generateAudio}>
              <span>🎙️</span>
              Generate & Download Audio
            </button>

            <p className="note">
              Note: Audio will play while generating. This may take a few minutes.
            </p>
          </div>
        )}

        {isGenerating && (
          <div className="generating-section">
            <div className="progress-circle">
              <svg viewBox="0 0 100 100">
                <circle
                  className="progress-bg"
                  cx="50"
                  cy="50"
                  r="45"
                />
                <circle
                  className="progress-fill"
                  cx="50"
                  cy="50"
                  r="45"
                  strokeDasharray={`${progress * 2.83} 283`}
                />
              </svg>
              <div className="progress-text">{progress}%</div>
            </div>

            <div className="current-sentence">
              <p>Currently speaking:</p>
              <strong>{currentSentence}</strong>
            </div>

            <p className="generating-note">Please wait, generating audio...</p>
          </div>
        )}

        {downloadReady && (
          <div className="download-ready">
            <div className="success-icon">✅</div>
            <h3>Audio Ready!</h3>
            <p>Your audio file has been generated successfully.</p>

            <div className="download-actions">
              <button className="preview-btn" onClick={playPreview}>
                <span>▶️</span> Preview
              </button>
              <button className="download-btn" onClick={downloadAudio}>
                <span>⬇️</span> Download Audio
              </button>
            </div>

            <button className="regenerate-btn" onClick={generateAudio}>
              🔄 Generate Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AudioDownloader;
