/* VisualCS content — Retrieval-Augmented Generation (sections A–M). Simulation: js/viz/rag.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('rag', {
    tagline: 'Before the LLM answers, <b>retrieve</b> the most relevant passages from <i>your</i> documents and put them in the prompt, so the answer is <b>grounded</b> in real sources — with citations.',
    A: {
      what: 'Retrieval-Augmented Generation (RAG) is an architecture that combines a <b>retriever</b> (search over a document collection, usually vector search) with a <b>generator</b> (a large language model) so the model answers using retrieved text rather than only its training memory.',
      why: 'LLMs only know what was in their training data (a fixed cut-off), cannot see private company documents, and sometimes invent plausible facts (hallucinate). Retraining is slow and expensive. Lewis et al. (Facebook AI, 2020) proposed retrieving evidence at query time instead.',
      problem: 'Accurate, up-to-date, source-cited answers over private or changing knowledge — without retraining the model.',
      where: 'Customer-support assistants over help centres, internal “ask the handbook” bots, legal and medical document Q&A, coding assistants that read your repository, search engines with AI answers (Perplexity, Bing Copilot).',
      happens: 'Offline: documents are split into chunks, embedded and indexed. Online: the question is embedded, the top-k similar chunks are retrieved (and often reranked), inserted into a prompt with instructions, and the LLM writes an answer citing them.',
      model: '<b>An open-book exam.</b> Instead of answering from memory, the student first looks up the relevant pages, then writes the answer and quotes the page numbers.',
      outcomes: ['Describe the offline (indexing) and online (query) pipelines.', 'Explain chunking, embeddings, top-k retrieval and reranking.', 'Build an augmented prompt with retrieved context and citations.', 'Diagnose failures: retrieval miss, bad chunking, context overflow, hallucination.', 'Compare RAG with fine-tuning and long-context prompting.']
    },
    B: {
      title: 'An open-book exam',
      story: 'A student who can bring the textbook into the exam doesn’t memorise everything. For each question they use the index to find the right pages, read them, and write an answer quoting the page. If they look up the wrong pages, they write a confident but wrong answer anyway.',
      life: [['📗', 'Textbook', 'Your document collection.'], ['🗂️', 'Index at the back', 'Vector index of chunks.'], ['🔎', 'Looking up pages', 'Retrieval.'], ['📝', 'Writing the answer', 'LLM generation.'], ['📌', 'Quoting page numbers', 'Citations / grounding.']],
      tech: [['✂️', 'Chunker', 'Splits documents into passages (e.g. 300–800 tokens, with overlap).'], ['🧭', 'Embedding model', 'Converts chunks and questions to vectors.'], ['🗄️', 'Vector store', 'ANN index + metadata.'], ['🏅', 'Reranker', 'Re-orders candidates by relevance.'], ['🤖', 'LLM + prompt template', 'Generates the grounded answer.']],
      map: [['Using the book index', 'Vector similarity search', 'Retrieval is approximate and semantic; it can return similar-sounding but irrelevant passages.'], ['Reading pages', 'Putting chunks into the context window', 'The model only “sees” what fits in its context window, and attention can still overlook details.'], ['Quoting pages', 'Citations', 'Models can cite a source yet still misstate it — verify.']],
      reality: 'Most RAG quality problems are retrieval problems (bad chunking, wrong embeddings, missing keywords), not generation problems. Evaluate retrieval (recall@k) separately from answer faithfulness.'
    },
    C: {
      intro: 'Two pipelines: indexing (offline) and answering (online).',
      diagram: {
        w: 1100, h: 380, title: 'RAG architecture', desc: 'Offline: documents are loaded, split into chunks, embedded and stored in a vector database. Online: the user question is embedded, similar chunks are retrieved and reranked, a prompt is built with instructions and context, and the LLM generates an answer with citations.',
        groups: [[10, 10, 1080, 140, 'Offline indexing', 'blue'], [10, 170, 1080, 200, 'Online question answering', 'p']],
        nodes: [
          ['docs', 30, 50, 150, 70, 'Documents', 'PDF, wiki, tickets', 'slate', { d: 'Source knowledge, possibly private and frequently updated.' }],
          ['chunk', 220, 50, 160, 70, 'Chunking', 'split + overlap', 'amber', { d: 'Split into passages small enough to be specific but large enough to be self-contained.' }],
          ['embed1', 420, 50, 160, 70, 'Embed chunks', 'vectors', 'purple', { d: 'Each chunk → vector.' }],
          ['vdb', 620, 50, 200, 70, 'Vector database', 'vectors + metadata', 'blue', { d: 'ANN index with source, title, date metadata for filtering and citations.' }],
          ['q', 30, 220, 150, 70, 'User question', '“refund after 30 days?”', 'slate'],
          ['embed2', 220, 220, 160, 70, 'Embed question', 'same model', 'purple'],
          ['ret', 420, 220, 160, 70, 'Retrieve top-k', '+ keyword (hybrid)', 'amber', { d: 'Nearest chunks by cosine similarity, often combined with BM25.' }],
          ['rr', 620, 220, 150, 70, 'Rerank', 'cross-encoder', 'teal', { d: 'Keeps the few most relevant chunks.' }],
          ['prompt', 800, 200, 140, 110, 'Augmented prompt', 'instructions + context + question', 'orange', { d: '“Answer using only the context. Cite sources. Say you don’t know if absent.”' }],
          ['llm', 960, 200, 120, 70, 'LLM', 'generate', 'pink', { d: 'Writes the answer conditioned on the retrieved text.' }],
          ['ans', 960, 290, 120, 70, 'Answer', 'with citations', 'green']
        ],
        edges: [['docs', 'chunk', ''], ['chunk', 'embed1', ''], ['embed1', 'vdb', ''], ['q', 'embed2', ''], ['embed2', 'ret', ''], ['vdb', 'ret', 'search', { dash: true }], ['ret', 'rr', ''], ['rr', 'prompt', ''], ['prompt', 'llm', ''], ['llm', 'ans', '']]
      },
      legend: [['amber', 'Chunking / retrieval'], ['purple', 'Embedding'], ['orange', 'Prompt'], ['pink', 'Generation']],
      notes: '<div class="calc">You are a support assistant. Answer ONLY from the context below. Cite sources as [n].\nIf the answer is not in the context, say "I don\'t know".\n\nContext:\n[1] Refund policy §2: Items may be returned within 30 days of delivery for a full refund…\n[2] Refund policy §4: After 30 days, store credit is offered for unused items…\n\nQuestion: Can I get a refund after 30 days?</div>'
    },
    D: {
      intro: 'A support bot for an online shop. Watch documents become chunks and vectors (offline), then a customer question retrieve the right chunks, build a prompt and produce a cited answer (online).',
      whatif: 'Press <b>Retrieval miss</b>: the relevant chunk is not retrieved (e.g. poor chunking), so the LLM either says “I don’t know” (good prompt) or hallucinates a policy (bad prompt).',
      reality: 'Production RAG adds query rewriting, metadata filters (language, product, date), hybrid search, reranking, caching, guardrails, and offline evaluation sets that measure retrieval recall and answer faithfulness.'
    },
    E: [
      ['Load and chunk documents', 'Split documents into overlapping passages with metadata.', 'Retrieval works on focused passages, not whole manuals.', 'Loader + chunker', 'Documents', 'Chunks', 'Embed.'],
      ['Embed and index', 'Embed every chunk and store vectors + metadata in a vector DB.', 'Enables fast semantic search.', 'Embedding model + vector DB', 'Chunks', 'Indexed vectors', 'Wait for questions.'],
      ['Embed the question', 'Convert the user’s question with the same model.', 'Vectors must share a space.', 'Embedding model', 'Question', 'Query vector', 'Retrieve.'],
      ['Retrieve and rerank', 'Get top-k similar chunks (often hybrid with keywords), rerank, keep the best few.', 'The model must see the right evidence.', 'Retriever + reranker', 'Query vector', 'Top chunks', 'Build the prompt.'],
      ['Augment the prompt', 'Insert instructions, retrieved chunks (numbered) and the question.', 'Grounds the model and enables citations.', 'Prompt template', 'Chunks + question', 'Augmented prompt', 'Generate.'],
      ['Generate a grounded answer', 'The LLM writes an answer citing the chunks; if evidence is missing it should say so.', 'Reduces hallucination; makes answers verifiable.', 'LLM', 'Prompt', 'Answer + citations', 'Evaluate & monitor.']
    ],
    F: [
      { term: 'Retriever', def: 'The component that finds relevant passages for a query.', purpose: 'Supply evidence to the LLM.', how: 'Vector search, keyword search (BM25) or hybrid.', example: 'Top-5 chunks from the help centre.', related: 'Embeddings', deep: '<p>Measure with recall@k on a labelled set of (question, relevant chunk) pairs.</p>' },
      { term: 'Chunking', alias: ['chunk', 'chunk size', 'overlap'], def: 'Splitting documents into passages for indexing.', purpose: 'Balance specificity and context.', how: 'Fixed tokens with overlap, or by headings/paragraphs (semantic chunking).', example: '500-token chunks, 50-token overlap.', related: 'Context window', deep: '<p>Too small → fragments lose meaning; too large → irrelevant text dilutes similarity and wastes context. Keep titles/section headers in each chunk.</p>' },
      { term: 'Grounding', alias: ['grounded', 'citations'], def: 'Making the model’s answer depend on provided sources, with citations.', purpose: 'Accuracy and verifiability.', how: 'Prompt instructions + numbered context + citation format.', example: '“…store credit is offered [2].”', related: 'Hallucination', deep: '<p>Faithfulness metrics check whether every claim in the answer is supported by the retrieved context.</p>' },
      { term: 'Hallucination', def: 'Fluent output that is not supported by facts or sources.', purpose: 'The main risk RAG mitigates.', how: 'Occurs when the model lacks or ignores evidence.', example: 'Inventing a “60-day refund” policy.', related: 'Grounding', deep: '<p>RAG reduces but does not eliminate hallucination; instruct the model to abstain when context is insufficient.</p>' },
      { term: 'Context window', alias: ['context'], def: 'Maximum number of tokens the model can read at once.', purpose: 'Limits how much retrieved text fits.', how: 'Prompt + context + answer must fit.', example: '128k-token window.', related: 'Chunking, top-k', deep: '<p>Even with long windows, models can miss details in the middle of long contexts (“lost in the middle”), so retrieval quality still matters.</p>' },
      { term: 'Reranking', alias: ['reranker'], def: 'Re-scoring retrieved candidates with a more accurate model.', purpose: 'Higher precision in the final few chunks.', how: 'Cross-encoder reads (question, chunk) together.', example: 'Retrieve 50, rerank, keep 5.', related: 'Hybrid search', deep: '<p>Retrieve-then-rerank balances recall (cheap, broad) and precision (expensive, narrow).</p>' },
      { term: 'RAG vs fine-tuning', alias: ['fine-tuning'], def: 'RAG injects knowledge at query time; fine-tuning changes model weights.', purpose: 'Choose the right customisation.', how: 'RAG for facts that change; fine-tuning for style, format or skills.', example: 'Daily-updated policies → RAG.', related: 'LLM', deep: '<p>They combine: fine-tune a model to use retrieved context well, then use RAG for knowledge.</p>' }
    ],
    G: function () {
      const chunkTokens = 500, overlap = 50, docTokens = 120000;
      const step = chunkTokens - overlap, chunks = Math.ceil((docTokens - overlap) / step);
      return {
        intro: 'Sizing and walking through a RAG system for a 120,000-token help centre.',
        steps: [
          ['Chunk count', `<div class="calc">chunk = ${chunkTokens} tokens, overlap = ${overlap} → step = ${step}\nchunks ≈ ⌈(${docTokens} − ${overlap}) / ${step}⌉ = <span class="hl">${chunks}</span></div>`],
          ['Index size', `<div class="calc">${chunks} chunks × 1,024 dims × 4 bytes = ${(chunks * 1024 * 4 / 1e6).toFixed(2)} MB of vectors</div>`],
          ['Context budget per question', '<div class="calc">top-k = 5 chunks × 500 = 2,500 tokens\n+ instructions 200 + question 50 + answer up to 400\n= <span class="hl">3,150 tokens</span> per request (fits easily in an 8k window)</div>'],
          ['Retrieved chunks for “Can I get a refund after 30 days?”', '<div class="table-wrap"><table class="data"><thead><tr><th>rank</th><th>chunk</th><th class="num">cosine</th></tr></thead><tbody><tr class="hl"><td>1</td><td>Refund policy §4 — after 30 days, store credit for unused items</td><td class="num">0.86</td></tr><tr class="hl"><td>2</td><td>Refund policy §2 — full refund within 30 days of delivery</td><td class="num">0.83</td></tr><tr><td>3</td><td>Shipping times by region</td><td class="num">0.41</td></tr></tbody></table></div>'],
          ['Grounded answer', '<div class="calc">"Refunds are available within 30 days of delivery [2]. After 30 days you can\'t get a cash refund, but unused items qualify for store credit [1]."</div>']
        ],
        result: `<p>${chunks} chunks indexed; each question uses ~3,150 tokens; the answer is correct and cites two policy sections.</p>`,
        interpret: 'Without retrieval, a general LLM would guess a typical policy. With RAG it states this shop’s actual policy and shows where it came from — and stays current when the policy page changes and is re-indexed.',
        tryit: ['A 2,000,000-token knowledge base is chunked at 800 tokens with 100 overlap. About how many chunks? If each answer uses top-4 chunks, how many context tokens are retrieved per question?', '<div class="calc">step = 700 → ⌈(2,000,000 − 100)/700⌉ = <span class="hl">2,857</span> chunks\nretrieved = 4 × 800 = <span class="hl">3,200</span> tokens</div>']
      };
    },
    H: {
      tables: [{ title: 'RAG vs fine-tuning vs long-context prompting', head: ['Aspect', 'RAG', 'Fine-tuning', 'Stuff everything in a long context'], rows: [['Adds knowledge', 'At query time', 'In weights (slow to update)', 'At query time'], ['Freshness', 'Re-index documents', 'Retrain', 'Re-send every time'], ['Citations', 'Natural', 'Hard', 'Possible'], ['Cost per query', 'Low–medium', 'Low', 'High (many tokens)'], ['Best for', 'Large/changing private knowledge', 'Style, format, specialised skills', 'Small document sets']] }],
      choose: { options: ['RAG', 'Fine-tuning', 'Long-context prompt'], questions: [['Does the knowledge change weekly or more often?', [3, 0, 2], [1, 2, 1], 'Re-indexing is cheap; retraining is not.'], ['Is the knowledge base huge (millions of tokens)?', [3, 1, 0], [1, 1, 2], 'It cannot all fit in a prompt.'], ['Do you mainly need a new tone/format rather than facts?', [0, 3, 0], [2, 0, 1], 'Fine-tuning changes behaviour.']] }
    },
    I: {
      adv: [['Up-to-date answers', 'Update documents, not the model.'], ['Private knowledge', 'Use internal docs without training on them.'], ['Citations', 'Verifiable answers.'], ['Less hallucination', 'Grounded in evidence.'], ['Cost-effective', 'No retraining.']],
      dis: [['Retrieval quality bottleneck', 'Wrong chunks → wrong answers.'], ['More moving parts', 'Chunker, embeddings, DB, reranker, prompts.'], ['Latency', 'Extra retrieval steps.'], ['Security', 'Must enforce document permissions; prompt injection inside documents.']],
      lim: [['Questions needing reasoning over the whole corpus', 'e.g. “summarise all 10,000 tickets” needs other approaches.'], ['Poorly written/unstructured sources', 'Garbage in, garbage out.'], ['Exact numerical/tabular queries', 'Use SQL/structured tools (agents).']],
      apps: [['Customer support', 'Answer from help-centre articles.'], ['Enterprise search', 'Ask HR/IT policies.'], ['Legal/medical', 'Question answering over guidelines with citations.'], ['Developer tools', 'Assistants that read your codebase.'], ['AI search engines', 'Answers with linked sources.']]
    },
    J: {
      defs: [['RAG', `${kw('Retrieval-Augmented Generation')}: ${kw('retrieving relevant documents')} and adding them to the ${kw('LLM prompt')} to produce ${kw('grounded')} answers.`], ['Chunking', `Splitting documents into ${kw('passages')} for indexing.`], ['Hallucination', `${kw('Unsupported')} but fluent model output.`]],
      two: [['Why is RAG preferred over retraining for changing knowledge?', '<p>Updating the <mark class="kw">index</mark> is fast and cheap; retraining is slow and costly.</p>'], ['What is the role of the embedding model in RAG?', '<p>Map chunks and questions into the <mark class="kw">same vector space</mark> for similarity search.</p>'], ['Name one cause of RAG failure.', '<p><mark class="kw">Retrieval miss</mark> due to poor chunking or embeddings.</p>']],
      five: [['Explain the RAG pipeline with a diagram.', '<p>Draw offline (load → chunk → embed → index) and online (question → embed → retrieve → rerank → prompt → LLM → answer) pipelines and describe each box.</p>'], ['How does RAG reduce hallucination?', '<ul><li>Provides evidence in context.</li><li>Instructions to answer only from context.</li><li>Citations make claims verifiable.</li><li>Abstain when evidence is missing.</li><li>Still requires evaluation of faithfulness.</li></ul>']],
      ten: [['Design a RAG system for a university’s student handbook. Discuss chunking, embeddings, retrieval, prompt design, evaluation and limitations.', '<p>Requirements → architecture diagram → chunking strategy (by section, 500 tokens, overlap) → embedding + vector DB → hybrid retrieval + reranking → prompt template with citations and abstention → access control → evaluation (recall@k, faithfulness, answer relevance) → limitations and mitigations → conclusion.</p>']],
      compare: [['Compare RAG and fine-tuning.', '<p>Use the Section H table.</p>']],
      numerical: [['A model has a 16,000-token context. Instructions use 500 tokens, the question 100, and you reserve 1,000 for the answer. With 700-token chunks, what is the maximum top-k?', '<div class="calc">available = 16,000 − 500 − 100 − 1,000 = 14,400\nk = ⌊14,400 / 700⌋ = <span class="hl">20</span> chunks</div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Pipeline diagram: 3.</li><li>Components explained: 3.</li><li>Evaluation/limitations: 2.</li></ul>',
      keywords: ['retrieval', 'generation', 'chunking', 'embedding', 'vector database', 'top-k', 'reranking', 'augmented prompt', 'grounding', 'citations', 'hallucination', 'context window']
    },
    K: [
      { t: 'order', q: 'Order the online RAG steps.', o: ['Embed the user question', 'Retrieve top-k similar chunks', 'Rerank and select the best chunks', 'Build the augmented prompt', 'LLM generates a cited answer'], why: 'Embed → retrieve → rerank → prompt → generate.' },
      { t: 'mcq', q: 'The bot gives a wrong answer, and the correct passage was not among the retrieved chunks. Which component failed?', o: ['The LLM', 'The retriever (or chunking/embeddings)', 'The tokenizer', 'The GPU'], a: 1, why: 'The generator never saw the evidence.', no: ['It answered from what it got.', null, 'Unlikely.', 'Not a quality issue.'] },
      { t: 'tf', q: 'True or false: RAG requires retraining the LLM whenever documents change.', a: false, why: 'False. Re-embed and re-index the changed documents.' },
      { t: 'fill', q: 'Splitting documents into smaller passages before embedding is called ____.', a: ['chunking'], why: 'Chunk size and overlap strongly affect retrieval.' },
      { t: 'num', q: '50,000-token document, 1,000-token chunks, 200-token overlap. Approximate number of chunks?', a: 63, tol: 1, why: 'step = 800 → ⌈(50,000 − 200)/800⌉ = 63.' },
      { t: 'scn', q: 'Users ask for error code “ERR-7731” and the bot returns irrelevant pages. Best fix?', o: ['Bigger LLM', 'Hybrid retrieval with keyword search (BM25) + vectors', 'Lower temperature', 'Remove citations'], a: 1, why: 'Exact codes are better matched by keyword search.', no: ['Retrieval is the issue.', null, 'Does not fix retrieval.', 'Unrelated.'] },
      { t: 'match', q: 'Match component to job.', o: [['Chunker', 'Splits documents into passages'], ['Embedding model', 'Converts text to vectors'], ['Vector DB', 'Stores vectors and searches by similarity'], ['Reranker', 'Re-orders candidates by relevance'], ['LLM', 'Writes the final answer']], why: 'RAG building blocks.' },
      { t: 'scn', q: 'The answer cites [3] but [3] does not support the claim. What should you measure?', o: ['Retrieval latency', 'Faithfulness (groundedness) of answers', 'GPU utilisation', 'Chunk count'], a: 1, why: 'Faithfulness checks claims against cited context.', no: ['Not the issue.', null, 'Not the issue.', 'Not the issue.'] },
      { t: 'mcq', q: 'Which situation favours fine-tuning over RAG?', o: ['Daily-changing prices', 'Making the model always answer in a specific legal-memo format', 'Answering from a 5-million-token wiki', 'Citing sources'], a: 1, why: 'Style/format/skills are best taught by fine-tuning.', no: ['RAG.', null, 'RAG.', 'RAG.'] },
      { t: 'tf', q: 'True or false: RAG completely eliminates hallucinations.', a: false, why: 'False. It reduces them; the model can still misread or ignore context.' }
    ],
    L: { scenario: 'Your manager wants “ChatGPT for our company handbook” and asks why we can’t just ask a normal chatbot.', model: '<p>“A normal chatbot never read our handbook and may confidently invent policies. With <b>RAG</b> we first cut the handbook into small passages (<b>chunks</b>), turn each into an <b>embedding</b> and store them in a <b>vector database</b>. When someone asks a question, we find the few most relevant passages and paste them into the prompt with the instruction ‘answer only from this, cite the section, and say if you don’t know’. The model then answers from <i>our</i> text, with <b>citations</b>. Updating a policy just means re-indexing that page — no retraining. The main risk is retrieval: if the right passage isn’t found, the answer will be wrong, so we test it with real employee questions.”</p>', checklist: ['LLM lacks private/current knowledge', 'Chunk + embed + vector DB', 'Retrieve relevant passages per question', 'Prompt with context + citations + abstain rule', 'No retraining needed for updates', 'Retrieval quality risk & evaluation'] },
    M: {
      myths: [['RAG trains the model on your documents.', 'It retrieves text at query time; weights are unchanged.', ''], ['Bigger LLMs fix bad retrieval.', 'They cannot use evidence they never received.', ''], ['Vector search alone is always enough.', 'Hybrid + reranking often needed.', ''], ['A citation guarantees correctness.', 'Check faithfulness.', ''], ['Bigger chunks are always better.', 'They dilute relevance and waste context.', '']],
      sheet: { def: 'Retrieve relevant chunks from a document index and add them to the LLM prompt to generate grounded, cited answers.', flow: 'offline: docs → chunk → embed → vector DB ; online: question → embed → top-k (hybrid) → rerank → prompt (instructions + context + question) → LLM → answer [citations]', points: ['Fresh/private knowledge without retraining.', 'Chunk size & overlap matter.', 'Same embedding model for chunks and questions.', 'Rerank for precision; abstain if no evidence.', 'Evaluate retrieval recall and answer faithfulness.'], keywords: ['retrieval', 'chunking', 'embedding', 'grounding', 'hallucination'] }
    }
  });
})();
