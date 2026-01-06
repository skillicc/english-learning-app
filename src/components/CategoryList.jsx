import './CategoryList.css';

function CategoryList({ categories, activeCategory, onCategorySelect }) {
  return (
    <div className="category-list">
      {categories.map((category) => (
        <button
          key={category.id}
          className={`category-btn ${activeCategory === category.id ? 'active' : ''}`}
          onClick={() => onCategorySelect(category.id)}
        >
          <span className="category-icon">{category.icon}</span>
          <span className="category-name">{category.name}</span>
          <span className="category-count">{category.sentences.length}</span>
        </button>
      ))}
    </div>
  );
}

export default CategoryList;
