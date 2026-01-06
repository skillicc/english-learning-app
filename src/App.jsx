import { useState } from 'react';
import Header from './components/Header';
import CategoryList from './components/CategoryList';
import SentenceCard from './components/SentenceCard';
import ContinuousPlayer from './components/ContinuousPlayer';
import ConversationPlayer from './components/ConversationPlayer';
import StoryPlayer from './components/StoryPlayer';
import AudioDownloader from './components/AudioDownloader';
import { categories } from './data/sentences';
import { storyData } from './data/story';
import './App.css';

function App() {
  const [activeCategory, setActiveCategory] = useState(categories[0].id);
  const [activeSentence, setActiveSentence] = useState(null);
  const [showContinuousPlayer, setShowContinuousPlayer] = useState(false);
  const [showConversationPlayer, setShowConversationPlayer] = useState(false);
  const [showStoryPlayer, setShowStoryPlayer] = useState(false);
  const [showDownloader, setShowDownloader] = useState(false);

  const currentCategory = categories.find((cat) => cat.id === activeCategory);
  const smartSentences = categories.find((cat) => cat.id === 'smart')?.sentences || [];
  const conversationSentences = categories.find((cat) => cat.id === 'conversation')?.sentences || [];
  const isConversationCategory = currentCategory?.isConversation;

  const handleCategorySelect = (categoryId) => {
    setActiveCategory(categoryId);
    setActiveSentence(null);
  };

  const handleSentenceClick = (sentenceId) => {
    setActiveSentence(activeSentence === sentenceId ? null : sentenceId);
  };

  return (
    <div className="app">
      <Header />

      <main className="main-content">
        <div className="action-buttons">
          <button
            className="story-play-btn"
            onClick={() => setShowStoryPlayer(true)}
          >
            <span className="btn-icon">📖</span>
            <span className="btn-text">500 Story</span>
          </button>

          <button
            className="hint-version-btn"
            onClick={() => setShowContinuousPlayer(true)}
          >
            <span className="btn-icon">💡</span>
            <span className="btn-text">Hint Version</span>
          </button>

          <button
            className="conversation-play-btn"
            onClick={() => setShowConversationPlayer(true)}
          >
            <span className="btn-icon">💬</span>
            <span className="btn-text">Friend Chat</span>
          </button>

          <button
            className="download-audio-btn"
            onClick={() => setShowDownloader(true)}
          >
            <span className="btn-icon">⬇️</span>
            <span className="btn-text">Download</span>
          </button>
        </div>

        <CategoryList
          categories={categories}
          activeCategory={activeCategory}
          onCategorySelect={handleCategorySelect}
        />

        {isConversationCategory && (
          <div className="conversation-header">
            <div className="speaker-legend">
              <span className="legend-item john">John</span>
              <span className="legend-item mike">Mike</span>
            </div>
            <p>3 Conversations: Coffee Shop, Weekend Plans, Movies</p>
          </div>
        )}

        <div className="sentences-list">
          {currentCategory?.sentences.map((sentence) => (
            <SentenceCard
              key={sentence.id}
              sentence={sentence}
              isActive={activeSentence === sentence.id}
              onClick={() => handleSentenceClick(sentence.id)}
            />
          ))}
        </div>
      </main>

      <footer className="footer">
        <p>Click on a sentence to listen</p>
      </footer>

      {showContinuousPlayer && (
        <ContinuousPlayer
          sentences={smartSentences}
          onClose={() => setShowContinuousPlayer(false)}
        />
      )}

      {showConversationPlayer && (
        <ConversationPlayer
          sentences={conversationSentences}
          onClose={() => setShowConversationPlayer(false)}
        />
      )}

      {showDownloader && (
        <AudioDownloader
          sentences={smartSentences}
          onClose={() => setShowDownloader(false)}
        />
      )}

      {showStoryPlayer && (
        <StoryPlayer
          storyData={storyData}
          onClose={() => setShowStoryPlayer(false)}
        />
      )}
    </div>
  );
}

export default App;
