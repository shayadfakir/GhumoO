# GhumoO ML Model

Machine learning recommendation engine for the GhumoO travel application.

## Features

- **TF-IDF Vectorization**: Text-based destination analysis
- **Cosine Similarity**: Preference matching
- **Budget Scoring**: Financial compatibility
- **Popularity Ranking**: Social proof integration

## Usage

```python
from ml_model import recommend_destinations

# Get recommendations based on user preferences
recommendations = recommend_destinations(
    preferences="beach, adventure, budget-friendly",
    budget=50000,
    duration=7
)
```
