# Roadmap

VisualCS v1.0 ships **37 topics** across 10 categories, each with all 13 sections (A–M). This is what’s planned next. Each item should meet the same bar: a real-mechanism simulation, a computed worked example, exam answers and a quiz of at least 10 questions.

Want to help? Pick an item, open an issue with the **New topic** template, and see [CONTRIBUTING.md](CONTRIBUTING.md).

## Next topics

### Data engineering & streaming
- [ ] Kafka Streams & Apache Flink (windows, watermarks, state)
- [ ] Spark Structured Streaming (micro-batches, checkpoints, exactly-once sinks)
- [ ] Data lakes, lakehouses & table formats (Delta, Iceberg)
- [ ] ETL vs ELT with dbt

### Machine learning
- [ ] Principal Component Analysis (eigenvectors, explained variance)
- [ ] Gradient boosting & XGBoost
- [ ] Bias–variance & cross-validation
- [ ] Recommender systems (collaborative filtering, matrix factorisation)

### Deep learning & AI engineering
- [ ] Backpropagation deep dive & optimisers (SGD, momentum, Adam)
- [ ] RNNs & LSTMs
- [ ] Fine-tuning vs prompting vs RAG; LoRA
- [ ] AI agents & tool calling

### Computer science fundamentals
- [ ] Data structures & algorithms (sorting, hashing, trees, graphs, Big-O)
- [ ] Operating systems: CPU scheduling, processes & threads, paging
- [ ] Computer networks: TCP/IP layers, routing, congestion control
- [ ] Database transactions: ACID, isolation levels, locking, MVCC
- [ ] Normalisation (1NF → BCNF)

### Software engineering
- [ ] Testing pyramid & TDD
- [ ] CI/CD pipelines
- [ ] Design patterns (Observer, Strategy, Factory…)

## Platform

- [ ] Full Sinhala and Tamil translations of topic content (currently UI, headings and core glossary)
- [ ] Spaced-repetition review mode built from quiz history
- [ ] Downloadable offline bundle (single ZIP) per category
- [ ] Recorded GIF walkthroughs for the README
- [ ] More mock-exam formats (past-paper style by university)
- [ ] Teacher mode: share a set of topics and quiz questions as a link

## Quality

- [ ] Automated accessibility audit in CI
- [ ] Visual regression screenshots per topic in CI
- [ ] Expand `tools/verify-math.js` to cover every numerical worked example
