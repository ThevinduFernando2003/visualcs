/* VisualCS simulation — RAG offline indexing and online answering (Flow steps) with a retrieval-miss what-if */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 470, title: 'RAG simulation', desc: 'Help-centre documents are chunked, embedded and indexed; a customer question is embedded, retrieves chunks, gets reranked, assembled into a prompt and answered by the LLM with citations.',
    groups: [[10, 10, 1080, 150, 'Offline indexing (runs when documents change)', 'blue'], [10, 180, 1080, 280, 'Online: answering a question', 'p']],
    nodes: [
      ['docs', 25, 45, 170, 95, 'Help centre', '3 documents', 'slate', { d: 'Refund policy, Shipping, Warranty.' }],
      ['chunk', 225, 45, 230, 95, 'Chunker', '≈500 tokens, 50 overlap', 'amber', { d: 'Splits each document into passages and keeps section titles.' }],
      ['emb', 485, 45, 150, 95, 'Embedding model', 'chunk → vector', 'purple'],
      ['vdb', 665, 45, 410, 95, 'Vector database', 'vectors + metadata', 'blue', { d: 'Stores one vector per chunk with source and section for citations.' }],
      ['q', 25, 220, 170, 80, 'Customer', '“refund after 30 days?”', 'slate'],
      ['qemb', 225, 220, 150, 80, 'Embed question', 'same model', 'purple'],
      ['ret', 405, 220, 230, 90, 'Retrieve top-4', 'cosine + keywords', 'amber'],
      ['rr', 665, 220, 180, 90, 'Rerank → keep 2', 'cross-encoder', 'teal'],
      ['prompt', 875, 200, 205, 140, 'Augmented prompt', 'rules + [1] [2] + question', 'orange'],
      ['llm', 665, 350, 180, 90, 'LLM', 'generates text', 'pink'],
      ['ans', 25, 350, 610, 90, 'Answer', '', 'green']
    ],
    edges: [['docs', 'chunk', ''], ['chunk', 'emb', ''], ['emb', 'vdb', ''], ['q', 'qemb', ''], ['qemb', 'ret', 'vector'], ['vdb', 'ret', 'search', { dash: true }], ['ret', 'rr', ''], ['rr', 'prompt', ''], ['prompt', 'llm', ''], ['llm', 'ans', '']]
  };
  const steps = [
    { s: 0, t: 'Source documents', x: 'Three help-centre documents. The LLM has never seen them.', a: ['docs'], c: { docs: ['Refunds', 'Shipping', 'Warranty'] } },
    { s: 0, t: 'Chunking', x: 'Each document is split into passages small enough to be specific. Section titles are kept so chunks stay self-explanatory.', a: ['docs', 'chunk'], p: [['docs', 'chunk', 'docs', 'slate']], c: { chunk: ['*R§1', '*R§2', '*R§3', '*R§4', '*S§1', '*S§2', '*W§1'] } },
    { s: 1, t: 'Embed and index every chunk', x: 'Each chunk becomes a vector stored with metadata (source, section). This only reruns when documents change.', a: ['chunk', 'emb', 'vdb'], p: [['chunk', 'emb', '7 chunks', 'amber'], ['emb', 'vdb', 'vectors', 'purple']], c: { vdb: ['*R§1', '*R§2', '*R§3', '*R§4', '*S§1', '*S§2', '*W§1'] }, n: { vdb: '7 vectors × 1024 dims' } },
    { s: 2, t: 'A customer asks a question', x: '“Can I get a refund after 30 days?” is embedded with the same model.', a: ['q', 'qemb'], p: [['q', 'qemb', 'question', 'slate']] },
    { s: 3, t: 'Retrieve the most similar chunks', x: 'The vector DB returns the 4 nearest chunks (hybrid search also matches the keyword “refund”).', a: ['qemb', 'ret', 'vdb'], p: [['qemb', 'ret', 'q-vector', 'purple'], ['vdb', 'ret', 'top-4', 'blue']], c: { ret: ['*R§4 .86', '*R§2 .83', '*R§1 .64', '*S§2 .41'] } },
    { s: 3, t: 'Rerank and keep the best 2', x: 'A cross-encoder reads (question, chunk) pairs and keeps R§4 (after 30 days → store credit) and R§2 (30-day refund window).', a: ['ret', 'rr'], p: [['ret', 'rr', '4 chunks', 'amber']], c: { rr: ['*[1] R§4', '*[2] R§2'] } },
    { s: 4, t: 'Build the augmented prompt', x: 'Instructions (“answer only from context, cite [n], say ‘I don’t know’ if absent”) + numbered chunks + the question.', a: ['rr', 'prompt'], p: [['rr', 'prompt', '[1] [2]', 'teal']], c: { prompt: ['rules', '[1]', '[2]', 'Q'] } },
    { s: 5, t: 'Generate a grounded, cited answer', x: 'The LLM writes from the provided text, so the answer reflects THIS shop’s policy and can be checked.', a: ['prompt', 'llm', 'ans'], p: [['prompt', 'llm', 'prompt', 'orange'], ['llm', 'ans', 'answer', 'pink']], l: { ans: 'Answer: “Within 30 days you get a full refund [2]; after that, store credit for unused items [1].”' } }
  ];
  const miss = [
    { s: 3, t: 'What if: retrieval misses', x: 'Suppose chunking cut the policy mid-sentence and R§4 was embedded without its heading — now it is not retrieved. Only shipping and warranty chunks come back.', a: ['ret', 'vdb'], c: { ret: ['!S§2 .44', '!W§1 .40', '!S§1 .38', '!R§1 .37'], rr: ['!S§2', '!W§1'], prompt: ['rules', '!S§2', '!W§1', 'Q'] }, l: { ans: 'Answer' } },
    { s: 5, t: 'Good prompt → honest abstention', x: 'Because the prompt says “only from context; otherwise say you don’t know”, the model abstains instead of guessing — then the team fixes chunking.', a: ['llm', 'ans'], p: [['llm', 'ans', 'answer', 'pink']], l: { ans: 'Answer: “I couldn’t find the refund policy for orders after 30 days. Please contact support.”' } },
    { s: 5, t: 'Weak prompt → hallucination', x: 'Without that rule, the model fills the gap from general knowledge and invents a plausible but wrong policy — the failure RAG is meant to prevent.', a: ['llm', 'ans'], c: { ans: ['!no source'] }, l: { ans: 'Answer: “Yes, you can get a full refund within 60 days.” ✘ (invented)' } }
  ];
  VCS.defineSim('rag', VCS.flowSim(spec, steps.concat(miss), {
    tools(kit) {
      kit.caption('What if…');
      kit.button('🕳 Retrieval miss', () => { kit.goTo(steps.length); kit.stepper.play(); }, 'btn-primary');
    }
  }));
})();
