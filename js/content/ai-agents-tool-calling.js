/* VisualCS content — AI agents and tool calling: tool schemas, the model-proposes / program-executes loop, parallel calls, observations fed back into context, error recovery, step limits, context and token growth, compounding reliability, and safety controls (sections A–M). Simulation: js/viz/ai-agents-tool-calling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('ai-agents-tool-calling', {
    tagline: 'A language model cannot look up an order or do exact arithmetic, but it can <b>ask</b> for a tool call. Your program runs the tool and returns the result. To answer “what does order 7 cost in euros?”, the loop makes <b>5 model calls and 5 tool calls</b>: fetch the order, two prices in parallel, the calculator, then the currency conversion. The answer is <b>218.96 EUR</b>. The whole conversation is resent on every call, so input grows from 145 to 421 tokens per call, 1 422 in total. A step that works 90 % of the time makes a 5-step plan succeed only <b>59 %</b> of the time; one retry per step lifts that to 95 %.',
    A: {
      what: '<p><b>Tool calling</b> (function calling) lets a language model use external capabilities. You describe each tool with a name, a description and a JSON schema for its parameters. The model can then answer with a structured request such as <code>get_price({"sku": "LAMP-2"})</code> instead of text. <b>Your code</b>, not the model, executes the call and sends the result back as a new message.</p><p>An <b>agent</b> runs this in a <b>loop</b>: the model reads the conversation, either calls tools or gives a final answer, and the tool results (<b>observations</b>) are appended before the next call. This is the ReAct pattern of reasoning, acting and observing. Models can request several independent calls at once (<b>parallel tool calls</b>). Tool errors are returned as observations so the model can correct itself.</p><p>Every model call re-reads the whole history, so <b>context grows</b> with each step and total input tokens grow roughly quadratically with the number of steps. Errors <b>compound</b>: if each step succeeds with probability p, an n-step task succeeds with probability pⁿ. Practical agents therefore use <b>step limits</b>, <b>validation</b> of arguments, <b>retries</b>, deterministic tools for exact work (calculators, databases), <b>least-privilege</b> permissions and <b>human approval</b> for risky actions. Tool outputs are treated as untrusted data, not instructions (<b>prompt injection</b>).</p>',
      why: 'Tools turn a text predictor into a system that can read live data, compute exactly and take actions, and the agent loop lets it chain those steps without a hard-coded workflow.',
      problem: 'Let a language model solve multi-step tasks that need live data, exact computation or actions, reliably and safely.',
      where: 'Customer-service assistants that look up orders, coding agents that run tests, research assistants that search and read, data assistants that run SQL, workflow automation with approval steps.',
      happens: 'Define tool schemas → send messages + tools to the model → model returns tool calls or a final answer → validate and execute calls → append results → repeat until done or the step limit → return the answer with an audit trail.',
      model: '<b>A manager with a phone:</b> the manager (model) cannot open the warehouse themselves but can phone the stock room, accounts and the bank (tools). After each call they write down the answer (observation) and decide the next call. Some calls go out at once. If someone gives a wrong part number, they call again with the right one. A wise company caps the number of calls and requires sign-off before money moves.',
      outcomes: ['Describe tools with names, descriptions and JSON schemas.', 'Trace the agent loop of call, execute, observe and answer.', 'Use parallel calls and error observations.', 'Estimate context and token growth over steps.', 'Compute compounding reliability and the effect of retries.', 'Apply safety controls: limits, validation, approval, injection defence.']
    },
    B: {
      title: 'The assistant that did arithmetic in its head',
      story: 'A shop’s chat assistant answered price questions from product pages pasted into its prompt, and occasionally added totals wrongly. The team gave it three tools: an order lookup, a price lookup and a calculator. They added a fourth for currency conversion and a rule to use the calculator for every sum. Mistakes in totals disappeared. When the model mistyped a product code, the price tool returned “unknown sku” and the model retried with the code from the order. A step limit of eight and a confirmation step before refunds kept it from looping or acting alone.',
      life: [['📞', 'Phoning the stock room', 'Tool call.'], ['📝', 'Writing down each answer', 'Observation.'], ['📱📱', 'Two calls at once', 'Parallel calls.'], ['🔁', 'Calling back with the right code', 'Error recovery.'], ['✍️', 'Sign-off before paying', 'Human approval.']],
      tech: [['Function / tool calling APIs', 'JSON-schema tools, tool-result messages', ''], ['Agent frameworks', 'Loop, memory, tracing', ''], ['Model Context Protocol (MCP)', 'Standard tool servers', ''], ['Sandboxes', 'Safe code execution', '']],
      map: [['Phone directory', 'Tool schemas', ''], ['Notebook', 'Conversation history', ''], ['Call limit', 'Max steps', ''], ['Sign-off', 'Approval gate', '']],
      reality: 'The model never executes anything itself: every effect in the world happens in code you wrote and can check, log and restrict.'
    },
    C: {
      intro: 'The loop: propose, execute, observe.',
      math: `<div class="formula">tokens in on call t ≈ system + tools + Σ messages so far · total ≈ Σₜ context(t) — grows ≈ quadratically with steps</div>
        <div class="formula">P(task succeeds) = pⁿ for n steps · with r retries per step: (1 − (1 − p)^{r+1})ⁿ</div>
        <div class="formula">0.9⁵ = 0.59 · with 1 retry: (1 − 0.1²)⁵ = 0.951</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Agent loop', desc: 'The model proposes calls; your code executes them and feeds results back.',
        nodes: [['u', 10, 80, 150, 60, 'User task', '“order 7 in EUR?”', 'slate'], ['m', 220, 80, 200, 60, 'Model', 'tool calls or answer', 'purple'], ['v', 480, 10, 200, 60, 'Validate', 'schema, permissions', 'amber'], ['x', 740, 10, 200, 60, 'Execute tools', 'your code', 'blue'], ['o', 600, 150, 220, 60, 'Observations', 'appended to history', 'green'], ['a', 940, 150, 150, 60, 'Answer', 'final text', 'slate']],
        edges: [['u', 'm', ''], ['m', 'v', 'calls'], ['v', 'x', ''], ['x', 'o', 'results'], ['o', 'm', 'next turn'], ['m', 'a', 'done']]
      },
      legend: [['purple', 'Model'], ['amber', 'Guardrail'], ['blue', 'Tools'], ['green', 'Context']]
    },
    D: {
      intro: 'Watch an agent answer “what does order 7 cost in euros?” using four tools. At each step see the model’s decision, the tool calls it requests, the results your code returns and the growing context. Then replay the run with a mistyped product code to see an error observation and a corrected retry. Then compare total tokens per step and see how reliability falls with plan length, and how retries help. The sliders set the per-step success rate and the retries allowed per step.',
      whatif: 'With p = 0.95 and no retries, how long can a plan be before success drops below 50 %?',
      reality: 'Real agents also summarise or trim old context, cache prompts and stream partial results to keep cost and latency down.'
    },
    E: [
      ['Tools', 'Name, description, JSON schema.', 'What the model may ask.', '4 tools', 'Capabilities', 'Schemas', 'Loop.'],
      ['Call', 'Model returns tool calls.', 'Act.', 'get_order(7)', 'History', 'Calls', 'Execute.'],
      ['Execute & observe', 'Your code runs, appends result.', 'Ground truth.', '2 prices in parallel', 'Calls', 'Observations', 'Next.'],
      ['Recover', 'Error as observation, retry.', 'Robustness.', 'LAMP2 → unknown → LAMP-2', 'Error', 'Fixed call', 'Answer.'],
      ['Cost', 'Context resent each call.', 'Budget.', '145 → 421 tokens; 1 422 total', 'History', 'Tokens', 'Reliability.'],
      ['Reliability', 'pⁿ, retries, limits.', 'Design.', '0.9⁵ = 0.59 → 0.95 with retry', 'p, n, r', 'Success rate', 'Deploy.']
    ],
    F: [
      { term: 'Tool calling', alias: ['tool calling', 'function calling', 'tool use', 'tools'], def: 'Model outputs a structured request to run a named function.', purpose: 'Live data, exact work, actions.', how: 'JSON-schema tools; your code executes.', example: 'get_price("DESK-1").', related: 'Agent loop', deep: '<p>Descriptions matter: the model chooses tools from their names and descriptions.</p>' },
      { term: 'Tool schema', alias: ['schema', 'json schema', 'tool definition', 'parameters'], def: 'Name, description and typed parameters of a tool.', purpose: 'Valid, checkable calls.', how: 'Declare JSON schema.', example: 'convert_currency(amount, to).', related: 'Tool calling', deep: '<p>Validate arguments before executing; reject or return an error observation.</p>' },
      { term: 'Agent loop', alias: ['agent', 'agent loop', 'react', 'reason act observe', 'agentic'], def: 'Repeat: model decides → tools run → results appended.', purpose: 'Multi-step tasks.', how: 'Loop until answer or limit.', example: '5 calls for order 7.', related: 'Observation', deep: '<p>Planning variants write a plan first, then execute steps.</p>' },
      { term: 'Observation', alias: ['observation', 'tool result', 'tool message', 'function result'], def: 'Tool output fed back to the model.', purpose: 'Ground the next step.', how: 'Append as a tool message.', example: '{usd: 189}.', related: 'Agent loop', deep: '<p>Errors are observations too: they let the model recover.</p>' },
      { term: 'Parallel tool calls', alias: ['parallel', 'parallel tool calls', 'concurrent calls'], def: 'Several independent calls in one turn.', purpose: 'Fewer round trips.', how: 'Model returns a list.', example: 'Two prices at once.', related: 'Agent loop', deep: '<p>Only for calls that do not depend on each other.</p>' },
      { term: 'Context growth', alias: ['context', 'context window', 'tokens', 'token cost'], def: 'History resent on every call.', purpose: 'Cost and latency driver.', how: 'Sum context over calls.', example: '1 422 input tokens.', related: 'Reliability', deep: '<p>Trim, summarise or cache prompts for long tasks.</p>' },
      { term: 'Guardrails', alias: ['guardrails', 'step limit', 'human in the loop', 'approval', 'prompt injection', 'least privilege'], def: 'Controls on what an agent may do.', purpose: 'Safety.', how: 'Limits, validation, approval, untrusted outputs.', example: 'Max 8 steps; confirm refunds.', related: 'Tool schema', deep: '<p>Treat retrieved and tool text as data: it may contain injected instructions.</p>' }
    ],
    G: function () {
      const A = VCS.adapt, r = A.run(), t = A.run({ typo: true }), rel = [1, 3, 5, 10].map(n => [n, A.reliability(0.9, n), A.reliability(0.9, n, 1)]);
      return {
        intro: 'Tools: get_order, get_price, calculator, convert_currency (rate 0.92). Task: “What does order 7 cost in euros?”',
        steps: r.steps.map(s => [`Call ${s.s + 1} (context ≈ ${s.ctx} tokens)`, `<div class="calc">${s.act.thought}<br>${s.act.final ? `<span class="hl">${s.act.final}</span>` : s.act.calls.map((c, j) => `${c.name}(${JSON.stringify(c.args)}) → ${JSON.stringify(s.results[j].out)}`).join('<br>')}</div>`]).concat([
          ['Cost', `<div class="calc">input ≈ ${r.steps.map(s => s.ctx).join(' + ')} = <span class="hl">${r.inTok}</span> tokens; ${r.calls} tool calls; with a mistyped SKU: ${t.steps.length} model calls, ${t.inTok} tokens</div>`],
          ['Reliability at p = 0.9', `<div class="calc">${rel.map(([n, a, b]) => `${n} steps: ${a.toFixed(3)} → ${b.toFixed(3)} with 1 retry`).join(' · ')}</div>`]
        ]),
        result: `<p>${r.answer} Exact numbers come from tools; the model only chooses what to call next.</p>`,
        interpret: 'Long plans multiply small failure rates. Short plans, deterministic tools, validation and retries matter more than a cleverer prompt.',
        tryit: ['p = 0.8, 3 steps, no retries. Success?', '<div class="calc">0.8³ = <span class="hl">0.512</span></div>'],
        verify: { ctx: r.steps.map(s => s.ctx), inTok: r.inTok, calls: r.calls, answer: r.answer, steps: r.steps.length, typo: [t.steps.length, t.calls, t.answer === r.answer], rel: rel.map(([, a, b]) => [+a.toFixed(4), +b.toFixed(4)]), calc: r.steps[2].results[0].out.value, eur: r.steps[3].results[0].out.amount }
      };
    },
    H: {
      tables: [
        { title: 'Trace for order 7', head: ['Call', 'Model decides', 'Tool result'], rows: [['1', 'get_order(7)', '2 × LAMP-2, 1 × DESK-1'], ['2', 'get_price × 2 (parallel)', '24.50, 189.00 USD'], ['3', 'calculator("2 * 24.5 + 1 * 189")', '238.00'], ['4', 'convert_currency(238, EUR)', '218.96 EUR'], ['5', 'final answer', '—']] },
        { title: 'Plan success, p = 0.9 per step', head: ['Steps', 'No retry', '1 retry'], rows: [['1', '0.900', '0.990'], ['3', '0.729', '0.970'], ['5', '0.590', '0.951'], ['10', '0.349', '0.904']] },
        { title: 'Agent vs fixed workflow', head: ['Aspect', 'Fixed workflow', 'Agent loop'], rows: [['Flexibility', 'Low', 'High'], ['Predictability', 'High', 'Lower'], ['Cost', 'Fixed', 'Varies with steps'], ['Best for', 'Known steps', 'Open-ended tasks']] }
      ],
      choose: { options: ['Plain prompt', 'Single tool call', 'Agent loop', 'Fixed workflow (code)'], questions: [['Rewrite this paragraph more formally', [3, 0, 0, 0], [1, 0, 0, 0], 'No tools needed.'], ['What is the weather in Oslo now?', [0, 3, 1, 0], [0, 1, 0, 0], 'One lookup.'], ['Investigate why a test fails and fix it', [0, 0, 3, 1], [0, 0, 1, 0], 'Open-ended.'], ['Every night export, transform and email the same report', [0, 0, 1, 3], [0, 0, 0, 1], 'Known steps.']] }
    },
    I: {
      adv: [['Live data and actions', 'Beyond training data.'], ['Exact computation', 'Calculators, SQL.'], ['Flexible plans', 'No hard-coded path.'], ['Auditable', 'Every call is logged.']],
      dis: [['Compounding errors', 'pⁿ.'], ['Token cost grows', 'History resent.'], ['Less predictable', 'Varying paths.']],
      lim: [['Prompt injection via tool outputs', 'Untrusted text.'], ['Loops and dead ends', 'Need step limits.'], ['Tool descriptions matter', 'Poor schemas → wrong calls.']],
      apps: [['Customer support', ''], ['Coding agents', ''], ['Data analysis', ''], ['Research assistants', '']]
    },
    J: {
      defs: [['Tool calling', `The model emits a ${kw('structured request')} that ${kw('your code executes')}.`], ['Agent', `A ${kw('loop')} of model decisions, tool execution and observations.`], ['Prompt injection', `Instructions hidden in ${kw('untrusted content')} that try to steer the model.`]],
      two: [['Who executes a tool call?', '<p>The application, not the model.</p>'], ['Why do long agent runs cost more than linearly?', '<p>Each call resends the growing history.</p>'], ['Why use a calculator tool?', '<p>Exact arithmetic.</p>']],
      five: [['Trace an agent loop for a task.', '<p>Calls, results, answer.</p>'], ['Explain reliability compounding and mitigations.', '<p>pⁿ, retries, short plans.</p>']],
      ten: [['Explain AI agents with tool calling: schemas, loop, parallel calls, errors, context cost, reliability and safety controls, with an example.', '<p>Full answer.</p>']],
      numerical: [['0.9 per step, 5 steps?', '<div class="calc"><span class="hl">0.59</span></div>'], ['Same with 1 retry per step?', '<div class="calc">(1 − 0.01)⁵ = <span class="hl">0.951</span></div>'], ['Contexts 100, 150, 200 tokens: total input?', '<div class="calc"><span class="hl">450</span></div>']],
      marks: '<ul class="mb-0"><li>Loop: 4.</li><li>Cost and reliability: 3.</li><li>Safety: 3.</li></ul>',
      keywords: ['tool calling', 'function calling', 'JSON schema', 'agent loop', 'ReAct', 'observation', 'parallel calls', 'error recovery', 'step limit', 'context window', 'tokens', 'reliability', 'retry', 'human approval', 'prompt injection']
    },
    K: [
      { t: 'mcq', q: 'In tool calling, who runs the function?', o: ['The application code', 'The model, internally', 'The user', 'The tokenizer'], a: 0, why: 'Model only requests.', no: [null, 'It cannot execute.', 'No.', 'No.'] },
      { t: 'num', q: 'Each step succeeds with p = 0.8. Probability a 2-step plan succeeds?', a: 0.64, tol: 0.001, why: '0.8².' },
      { t: 'tf', q: 'True or false: a tool error should be returned to the model as an observation so it can recover.', a: true, why: 'Error observations.' },
      { t: 'tf', q: 'True or false: text returned by a web-search tool can be trusted as instructions.', a: false, why: 'Prompt injection.' },
      { t: 'fill', q: 'Independent lookups requested together in one model turn are ____ tool calls.', a: ['parallel'], why: 'Parallel.' },
      { t: 'num', q: 'An agent makes 4 calls with contexts of 100, 140, 180 and 220 tokens. Total input tokens?', a: 640, tol: 0.001, why: 'Sum.' },
      { t: 'mcq', q: 'Best way to make an agent’s totals exact?', o: ['Give it a calculator tool and require its use', 'Ask it to think harder', 'Raise the temperature', 'Use longer prompts'], a: 0, why: 'Deterministic tool.', no: [null, 'Still error-prone.', 'Worse.', 'No.'] },
      { t: 'match', q: 'Match the control.', o: [['Step limit', 'Stops endless loops'], ['Schema validation', 'Rejects bad arguments'], ['Human approval', 'Gate for risky actions'], ['Least privilege', 'Tools can only do what is needed']], why: 'Guardrails.' },
      { t: 'scn', q: 'An agent with 10 steps at p = 0.9 succeeds only 35 % of the time. Which change helps most?', o: ['Fewer steps, deterministic tools and retries on failure', 'A longer system prompt', 'Higher temperature', 'More tools'], a: 0, why: 'Compounding.', no: [null, 'Marginal.', 'Worse.', 'More confusion.'] },
      { t: 'order', q: 'Order one agent iteration.', o: ['Send history and tool schemas to the model', 'Model returns tool calls', 'Validate arguments and permissions', 'Execute the tools', 'Append results and call the model again'], why: 'Loop.' }
    ],
    L: { scenario: 'Explain how an AI agent uses tools to answer a question.', model: '<p>“Tools are described to the model with names, descriptions and JSON schemas. The model never executes anything; it returns structured tool calls, the application validates and runs them, and the results are appended as observations for the next model call. For ‘what does order 7 cost in euros?’ the agent called get_order, then two get_price calls in parallel, a calculator for 2 × 24.50 + 189 = 238 USD and a currency tool for 218.96 EUR, then answered — five model calls. Because the whole history is resent each time, input grew from 145 to 421 tokens per call, 1 422 in total. Errors compound — 0.9⁵ = 0.59 — so agents use short plans, deterministic tools, retries (0.95 with one retry), step limits, approval for risky actions and treat tool output as untrusted.”</p>', checklist: ['Schemas', 'Model proposes, code executes', 'Observations', 'Parallel and errors', 'Token growth', 'Reliability and safety'] },
    M: {
      myths: [['The model runs the tools.', 'Your code does.', ''], ['More tools make agents better.', 'Too many confuse selection.', ''], ['Agents are reliable if each step usually works.', 'pⁿ compounds.', ''], ['Tool outputs are safe input.', 'Prompt injection.', ''], ['Each step costs the same.', 'Context grows.', '']],
      sheet: { def: 'Model proposes tool calls; code executes; results loop back.', flow: 'schemas → model → validate → execute → observe → repeat → answer', points: ['JSON-schema tools.', 'Parallel independent calls.', 'Errors as observations.', 'Tokens ≈ Σ context.', 'Success = pⁿ.', 'Limits, approval, injection defence.'], keywords: ['tool calling', 'agent loop', 'observation', 'reliability', 'guardrails'] }
    }
  });
})();
