(function () {
  'use strict';

  const QUIZ_SUBS_KEY = 'duburi_quiz_submissions_v63';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeQId() {
    return 'q-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function normalizeQuestion(q) {
    if (!q || typeof q !== 'object') return null;
    const type = ['single', 'multiple', 'boolean', 'open'].includes(q.type) ? q.type : 'single';
    const prompt = String(q.prompt || '').trim();
    const explanation = String(q.explanation || '').trim();
    const id = String(q.id || makeQId());

    if (type === 'open') {
      return {
        id: id,
        type: 'open',
        prompt: prompt,
        placeholder: String(q.placeholder || '').trim(),
        explanation: explanation
      };
    }

    if (type === 'boolean') {
      const correctBool = q.correctBool === false ? false : true;
      return {
        id: id,
        type: 'boolean',
        prompt: prompt,
        options: ['True', 'False'],
        correct: [correctBool ? 0 : 1],
        correctBool: correctBool,
        explanation: explanation
      };
    }

    let options = Array.isArray(q.options) ? q.options.map(o => String(o == null ? '' : o)) : ['', ''];
    if (options.length < 2) options = options.concat(new Array(2 - options.length).fill(''));
    options = options.slice(0, 6);

    let correct = Array.isArray(q.correct)
      ? q.correct.map(n => parseInt(n, 10)).filter(n => Number.isFinite(n) && n >= 0 && n < options.length)
      : [0];
    correct = Array.from(new Set(correct)).sort((a, b) => a - b);
    if (type === 'single') {
      correct = [correct.length ? correct[0] : 0];
    } else if (!correct.length) {
      correct = [0];
    }

    return {
      id: id,
      type: type,
      prompt: prompt,
      options: options,
      correct: correct,
      explanation: explanation
    };
  }

  function sanitizeQuizForSave(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    list.forEach(function (raw) {
      const q = normalizeQuestion(raw);
      if (!q || !q.prompt) return;
      if (q.type === 'open') {
        out.push({
          id: q.id,
          type: 'open',
          prompt: q.prompt,
          placeholder: q.placeholder || '',
          explanation: q.explanation
        });
        return;
      }
      if (q.type === 'boolean') {
        out.push({
          id: q.id,
          type: 'boolean',
          prompt: q.prompt,
          correctBool: Boolean(q.correctBool),
          explanation: q.explanation
        });
        return;
      }
      const keptOptions = [];
      const indexMap = {};
      q.options.forEach(function (opt, idx) {
        const clean = opt.trim();
        if (clean) {
          indexMap[idx] = keptOptions.length;
          keptOptions.push(clean);
        }
      });
      if (keptOptions.length < 2) return;
      let remapped = q.correct
        .filter(idx => Object.prototype.hasOwnProperty.call(indexMap, idx))
        .map(idx => indexMap[idx]);
      remapped = Array.from(new Set(remapped)).sort((a, b) => a - b);
      if (!remapped.length) remapped = [0];
      if (q.type === 'single') remapped = [remapped[0]];
      out.push({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: keptOptions,
        correct: remapped,
        explanation: q.explanation
      });
    });
    return out;
  }

  function saveOpenEndedSubmissions(entries) {
    if (!Array.isArray(entries) || !entries.length) return;
    // 1. Save immediately in localStorage so Admin Panel sees it right away
    try {
      const existing = JSON.parse(localStorage.getItem(QUIZ_SUBS_KEY) || '[]');
      const arr = Array.isArray(existing) ? existing : [];
      const merged = entries.concat(arr);
      localStorage.setItem(QUIZ_SUBS_KEY, JSON.stringify(merged));
    } catch (_) {}

    // 2. Also persist to Cloudflare Worker D1 if deployed on Workers
    entries.forEach(function (entry) {
      try {
        fetch('/api/quiz-submissions', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        }).catch(function () {});
      } catch (_) {}
    });
  }

  /* ========================================================================
     1. ADMIN QUIZ BUILDER (Mounted inside admin.html Editor)
     ======================================================================== */
  function mountBuilder(hostEl, initialQuiz, onChange) {
    if (!hostEl) return null;
    let questions = (Array.isArray(initialQuiz) ? initialQuiz : [])
      .map(normalizeQuestion)
      .filter(Boolean);

    function emitChange() {
      if (typeof onChange === 'function') onChange(sanitizeQuizForSave(questions));
    }

    function createBlank(type) {
      if (type === 'open') {
        return {
          id: makeQId(),
          type: 'open',
          prompt: '',
          placeholder: 'Write your reflection or answer here...',
          explanation: ''
        };
      }
      if (type === 'boolean') {
        return {
          id: makeQId(),
          type: 'boolean',
          prompt: '',
          options: ['True', 'False'],
          correct: [0],
          correctBool: true,
          explanation: ''
        };
      }
      return {
        id: makeQId(),
        type: type === 'multiple' ? 'multiple' : 'single',
        prompt: '',
        options: ['', '', ''],
        correct: type === 'multiple' ? [0, 1] : [0],
        explanation: ''
      };
    }

    function render() {
      const countTxt = questions.length
        ? (questions.length + (questions.length === 1 ? ' question' : ' questions'))
        : 'No questions yet';

      const cardsHtml = questions.length
        ? questions.map(function (q, qi) {
            const typeHint = q.type === 'open'
              ? 'Readers write their own response (saved to Admin -> Quiz Answers)'
              : (q.type === 'single'
                ? 'Select the single correct answer'
                : (q.type === 'multiple'
                  ? 'Check all correct answers'
                  : 'Choose whether the statement is True or False'));

            let answersHtml = '';
            if (q.type === 'open') {
              answersHtml =
                '<input type="text" value="' + escHtml(q.placeholder || '') + '" placeholder="Optional hint inside the reader\'s answer box..." data-qb-placeholder="' + qi + '">';
            } else if (q.type === 'boolean') {
              answersHtml =
                '<div class="qb-bool-row" role="radiogroup" aria-label="Correct answer">' +
                  '<label class="qb-bool-opt' + (q.correctBool ? ' is-correct' : '') + '">' +
                    '<input type="radio" name="qb-bool-' + escHtml(q.id) + '" value="true"' + (q.correctBool ? ' checked' : '') + ' data-qb-bool="' + qi + '">' +
                    '<span>True (Correct)</span>' +
                  '</label>' +
                  '<label class="qb-bool-opt' + (!q.correctBool ? ' is-correct' : '') + '">' +
                    '<input type="radio" name="qb-bool-' + escHtml(q.id) + '" value="false"' + (!q.correctBool ? ' checked' : '') + ' data-qb-bool="' + qi + '">' +
                    '<span>False (Correct)</span>' +
                  '</label>' +
                '</div>';
            } else {
              const isMulti = q.type === 'multiple';
              answersHtml =
                '<div class="qb-options">' +
                  q.options.map(function (opt, oi) {
                    const isCorr = q.correct.includes(oi);
                    return (
                      '<div class="qb-opt-row' + (isCorr ? ' is-correct' : '') + '">' +
                        '<label class="qb-opt-check" title="Mark as correct answer">' +
                          '<input type="' + (isMulti ? 'checkbox' : 'radio') + '" name="qb-corr-' + escHtml(q.id) + '"' + (isCorr ? ' checked' : '') + ' data-qb-corr="' + qi + '" data-qb-oi="' + oi + '">' +
                          '<span class="sr-only">Correct option</span>' +
                        '</label>' +
                        '<input type="text" class="qb-opt-input" value="' + escHtml(opt) + '" placeholder="Option ' + (oi + 1) + '" data-qb-opt="' + qi + '" data-qb-oi="' + oi + '">' +
                        (q.options.length > 2
                          ? '<button type="button" class="qb-icon-btn" data-qb-del-opt="' + qi + '" data-qb-oi="' + oi + '" aria-label="Remove option">&times;</button>'
                          : '') +
                      '</div>'
                    );
                  }).join('') +
                  (q.options.length < 6
                    ? '<button type="button" class="qb-add-opt-btn" data-qb-add-opt="' + qi + '">+ Add Option</button>'
                    : '') +
                '</div>';
            }

            return (
              '<div class="qb-card" data-qb-idx="' + qi + '">' +
                '<div class="qb-card__head">' +
                  '<span class="qb-card__num">Question ' + (qi + 1) + '</span>' +
                  '<div class="qb-card__tools">' +
                    '<select class="qb-type-select" data-qb-type="' + qi + '" aria-label="Question type">' +
                      '<option value="single"' + (q.type === 'single' ? ' selected' : '') + '>Multiple Choice (Single)</option>' +
                      '<option value="multiple"' + (q.type === 'multiple' ? ' selected' : '') + '>Multiple Selection</option>' +
                      '<option value="boolean"' + (q.type === 'boolean' ? ' selected' : '') + '>True / False</option>' +
                      '<option value="open"' + (q.type === 'open' ? ' selected' : '') + '>Open-Ended Answer</option>' +
                    '</select>' +
                    (qi > 0 ? '<button type="button" class="qb-icon-btn" data-qb-move="' + qi + '" data-dir="-1" title="Move up" aria-label="Move question up">&uarr;</button>' : '') +
                    (qi < questions.length - 1 ? '<button type="button" class="qb-icon-btn" data-qb-move="' + qi + '" data-dir="1" title="Move down" aria-label="Move question down">&darr;</button>' : '') +
                    '<button type="button" class="qb-icon-btn qb-icon-btn--del" data-qb-del="' + qi + '" title="Delete question" aria-label="Delete question">&times;</button>' +
                  '</div>' +
                '</div>' +
                '<div class="field">' +
                  '<label>' + (q.type === 'boolean' ? 'Statement' : (q.type === 'open' ? 'Open-Ended Question / Prompt' : 'Question')) + '</label>' +
                  '<input type="text" value="' + escHtml(q.prompt) + '" placeholder="' + (q.type === 'boolean' ? 'e.g., Gratitude in hardship means denying real grief.' : (q.type === 'open' ? 'e.g., Which habit will you guard for the next 7 days and why?' : 'Write your question here...')) + '" data-qb-prompt="' + qi + '">' +
                '</div>' +
                '<div class="field">' +
                  '<label>' + escHtml(typeHint) + '</label>' +
                  answersHtml +
                '</div>' +
                '<div class="field">' +
                  '<label>' + (q.type === 'open' ? 'Author Reflection Note (Shown After Reader Submits — Optional)' : 'Short Explanation (Shown After Submission — Optional)') + '</label>' +
                  '<input type="text" value="' + escHtml(q.explanation) + '" placeholder="' + (q.type === 'open' ? 'Optional guiding thought shown after submission...' : 'Brief reflection or reason explaining the right answer...') + '" data-qb-exp="' + qi + '">' +
                '</div>' +
              '</div>'
            );
          }).join('')
        : '<div class="qb-empty">Add a short comprehension or reflection quiz below this article (Single Choice, Multiple Selection, True/False, or Open-Ended written answers).</div>';

      hostEl.innerHTML =
        '<div class="qb-shell">' +
          '<div class="qb-list">' + cardsHtml + '</div>' +
          '<div class="qb-footer">' +
            '<span class="qb-count">' + escHtml(countTxt) + '</span>' +
            '<div class="qb-add-btns">' +
              '<button type="button" class="studio-btn studio-btn--subtle" data-qb-add="single">+ Single Choice</button>' +
              '<button type="button" class="studio-btn studio-btn--subtle" data-qb-add="multiple">+ Multi-Select</button>' +
              '<button type="button" class="studio-btn studio-btn--subtle" data-qb-add="boolean">+ True / False</button>' +
              '<button type="button" class="studio-btn studio-btn--subtle" data-qb-add="open">+ Open-Ended</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    if (!hostEl._qbBound) {
      hostEl._qbBound = true;

      hostEl.addEventListener('click', function (e) {
        const addBtn = e.target.closest('[data-qb-add]');
        if (addBtn) {
          questions.push(createBlank(addBtn.getAttribute('data-qb-add')));
          render();
          emitChange();
          const lastInput = hostEl.querySelector('[data-qb-prompt="' + (questions.length - 1) + '"]');
          if (lastInput) lastInput.focus();
          return;
        }
        const delBtn = e.target.closest('[data-qb-del]');
        if (delBtn) {
          const qi = parseInt(delBtn.getAttribute('data-qb-del'), 10);
          questions.splice(qi, 1);
          render();
          emitChange();
          return;
        }
        const moveBtn = e.target.closest('[data-qb-move]');
        if (moveBtn) {
          const qi = parseInt(moveBtn.getAttribute('data-qb-move'), 10);
          const dir = parseInt(moveBtn.getAttribute('data-dir'), 10);
          const target = qi + dir;
          if (target >= 0 && target < questions.length) {
            const tmp = questions[qi];
            questions[qi] = questions[target];
            questions[target] = tmp;
            render();
            emitChange();
          }
          return;
        }
        const addOpt = e.target.closest('[data-qb-add-opt]');
        if (addOpt) {
          const qi = parseInt(addOpt.getAttribute('data-qb-add-opt'), 10);
          if (questions[qi] && questions[qi].options.length < 6) {
            questions[qi].options.push('');
            render();
            emitChange();
          }
          return;
        }
        const delOpt = e.target.closest('[data-qb-del-opt]');
        if (delOpt) {
          const qi = parseInt(delOpt.getAttribute('data-qb-del-opt'), 10);
          const oi = parseInt(delOpt.getAttribute('data-qb-oi'), 10);
          const q = questions[qi];
          if (q && q.options.length > 2) {
            q.options.splice(oi, 1);
            q.correct = q.correct
              .filter(idx => idx !== oi)
              .map(idx => (idx > oi ? idx - 1 : idx));
            if (!q.correct.length) q.correct = [0];
            render();
            emitChange();
          }
        }
      });

      hostEl.addEventListener('change', function (e) {
        const typeSel = e.target.closest('[data-qb-type]');
        if (typeSel) {
          const qi = parseInt(typeSel.getAttribute('data-qb-type'), 10);
          const nextType = typeSel.value;
          const prev = questions[qi];
          if (prev) {
            const fresh = createBlank(nextType);
            fresh.id = prev.id;
            fresh.prompt = prev.prompt;
            fresh.explanation = prev.explanation;
            if ((prev.type === 'single' || prev.type === 'multiple') && (nextType === 'single' || nextType === 'multiple') && prev.options.length >= 2) {
              fresh.options = prev.options.slice();
              fresh.correct = nextType === 'single' ? [prev.correct[0] || 0] : (prev.correct.length ? prev.correct.slice() : [0]);
            }
            questions[qi] = fresh;
            render();
            emitChange();
          }
          return;
        }

        const boolIn = e.target.closest('[data-qb-bool]');
        if (boolIn) {
          const qi = parseInt(boolIn.getAttribute('data-qb-bool'), 10);
          if (questions[qi]) {
            const val = boolIn.value === 'true';
            questions[qi].correctBool = val;
            questions[qi].correct = [val ? 0 : 1];
            render();
            emitChange();
          }
          return;
        }

        const corrIn = e.target.closest('[data-qb-corr]');
        if (corrIn) {
          const qi = parseInt(corrIn.getAttribute('data-qb-corr'), 10);
          const oi = parseInt(corrIn.getAttribute('data-qb-oi'), 10);
          const q = questions[qi];
          if (q) {
            if (q.type === 'single') {
              q.correct = [oi];
            } else {
              if (corrIn.checked) {
                if (!q.correct.includes(oi)) q.correct.push(oi);
              } else {
                q.correct = q.correct.filter(x => x !== oi);
                if (!q.correct.length) {
                  q.correct = [oi];
                  corrIn.checked = true;
                }
              }
              q.correct.sort((a, b) => a - b);
            }
            render();
            emitChange();
          }
        }
      });

      hostEl.addEventListener('input', function (e) {
        const pIn = e.target.closest('[data-qb-prompt]');
        if (pIn) {
          const qi = parseInt(pIn.getAttribute('data-qb-prompt'), 10);
          if (questions[qi]) { questions[qi].prompt = pIn.value; emitChange(); }
          return;
        }
        const phIn = e.target.closest('[data-qb-placeholder]');
        if (phIn) {
          const qi = parseInt(phIn.getAttribute('data-qb-placeholder'), 10);
          if (questions[qi]) { questions[qi].placeholder = phIn.value; emitChange(); }
          return;
        }
        const oIn = e.target.closest('[data-qb-opt]');
        if (oIn) {
          const qi = parseInt(oIn.getAttribute('data-qb-opt'), 10);
          const oi = parseInt(oIn.getAttribute('data-qb-oi'), 10);
          if (questions[qi]) { questions[qi].options[oi] = oIn.value; emitChange(); }
          return;
        }
        const eIn = e.target.closest('[data-qb-exp]');
        if (eIn) {
          const qi = parseInt(eIn.getAttribute('data-qb-exp'), 10);
          if (questions[qi]) { questions[qi].explanation = eIn.value; emitChange(); }
        }
      });
    }

    render();

    return {
      getQuestions: function () { return sanitizeQuizForSave(questions); },
      setQuestions: function (nextList) {
        questions = (Array.isArray(nextList) ? nextList : [])
          .map(normalizeQuestion)
          .filter(Boolean);
        render();
        emitChange();
      }
    };
  }

  /* ========================================================================
     2. READER INTERACTIVE ARTICLE QUIZ (Mounted on writing.html)
     ======================================================================== */
  function mountReader(hostEl, rawQuestions, ctx) {
    if (!hostEl) return;
    const context = (ctx && typeof ctx === 'object') ? ctx : {};
    const questions = sanitizeQuizForSave(rawQuestions).map(normalizeQuestion).filter(Boolean);
    if (!questions.length) {
      hostEl.innerHTML = '';
      hostEl.hidden = true;
      return;
    }

    const hasOpenQuestions = questions.some(q => q.type === 'open');
    hostEl.hidden = false;
    let submitted = false;
    let guestName = '';
    const selections = {}; // qi -> array of option indices (for single/multiple/boolean)
    const openAnswers = {}; // qi -> string (for open-ended questions)

    function isQuestionCorrect(q, qi) {
      if (q.type === 'open') return true;
      const picked = (selections[qi] || []).slice().sort((a, b) => a - b);
      const expected = q.correct.slice().sort((a, b) => a - b);
      if (picked.length !== expected.length) return false;
      for (let i = 0; i < expected.length; i++) {
        if (picked[i] !== expected[i]) return false;
      }
      return true;
    }

    function render() {
      const total = questions.length;
      const gradedQuestions = questions.filter(q => q.type !== 'open');
      const gradedTotal = gradedQuestions.length;
      let correctTotal = 0;
      if (submitted) {
        questions.forEach(function (q, qi) {
          if (q.type !== 'open' && isQuestionCorrect(q, qi)) correctTotal++;
        });
      }
      const pct = gradedTotal ? Math.round((correctTotal / gradedTotal) * 100) : 100;

      const qHtml = questions.map(function (q, qi) {
        if (q.type === 'open') {
          const val = openAnswers[qi] || '';
          const fbHtml = submitted
            ? '<div class="quiz-feedback quiz-feedback--open" role="status">' +
                '<div class="quiz-feedback__head">&#10003; Response submitted</div>' +
                '<p class="quiz-feedback__ans"><strong>Your answer:</strong> ' + escHtml(val).replace(/\n/g, '<br>') + '</p>' +
                (q.explanation ? '<p class="quiz-feedback__exp"><strong>Reflection Note:</strong> ' + escHtml(q.explanation) + '</p>' : '') +
              '</div>'
            : '';
          return (
            '<fieldset class="quiz-q' + (submitted ? ' quiz-q--ok' : '') + '">' +
              '<legend class="quiz-q__legend">' +
                '<span class="quiz-q__meta">' +
                  '<span class="quiz-q__num">Question ' + (qi + 1) + ' of ' + total + '</span>' +
                  '<span class="quiz-q__type">Open-Ended Reflection</span>' +
                '</span>' +
                '<span class="quiz-q__prompt">' + escHtml(q.prompt) + '</span>' +
              '</legend>' +
              (!submitted
                ? '<textarea class="quiz-open-textarea" rows="3" maxlength="2000" placeholder="' + escHtml(q.placeholder || 'Write your reflection or answer here...') + '" data-rq-open="' + qi + '">' + escHtml(val) + '</textarea>'
                : '') +
              fbHtml +
            '</fieldset>'
          );
        }

        const picked = selections[qi] || [];
        const isMulti = q.type === 'multiple';
        const isBool = q.type === 'boolean';
        const typeTag = isBool ? 'True or False' : (isMulti ? 'Select all that apply' : 'Choose one answer');
        const right = submitted ? isQuestionCorrect(q, qi) : false;

        const optsHtml = q.options.map(function (opt, oi) {
          const checked = picked.includes(oi);
          const isAns = q.correct.includes(oi);
          let cls = 'quiz-opt';
          if (checked) cls += ' is-selected';
          if (submitted) {
            if (isAns && checked) cls += ' is-correct';
            else if (!isAns && checked) cls += ' is-wrong';
            else if (isAns && !checked) cls += ' is-missed';
          }
          const badge = submitted
            ? (isAns ? '<span class="quiz-opt__tag quiz-opt__tag--ok">Correct</span>' : (checked ? '<span class="quiz-opt__tag quiz-opt__tag--no">Incorrect</span>' : ''))
            : '';

          return (
            '<label class="' + cls + '">' +
              '<input type="' + (isMulti ? 'checkbox' : 'radio') + '" name="rq-' + qi + '" value="' + oi + '"' +
                (checked ? ' checked' : '') + (submitted ? ' disabled' : '') + ' data-rq-idx="' + qi + '" data-rq-opt="' + oi + '">' +
              '<span class="quiz-opt__ctrl" aria-hidden="true"></span>' +
              '<span class="quiz-opt__text">' + escHtml(opt) + '</span>' +
              badge +
            '</label>'
          );
        }).join('');

        const fbHtml = submitted
          ? '<div class="quiz-feedback ' + (right ? 'quiz-feedback--ok' : 'quiz-feedback--no') + '" role="status">' +
              '<div class="quiz-feedback__head">' +
                (right ? '&#10003; Correct!' : '&#10007; Not quite right.') +
              '</div>' +
              (!right
                ? '<p class="quiz-feedback__ans">Correct answer: <strong>' +
                    q.correct.map(idx => escHtml(q.options[idx])).join(', ') +
                  '</strong></p>'
                : '') +
              (q.explanation ? '<p class="quiz-feedback__exp">' + escHtml(q.explanation) + '</p>' : '') +
            '</div>'
          : '';

        return (
          '<fieldset class="quiz-q' + (submitted ? (right ? ' quiz-q--ok' : ' quiz-q--no') : '') + '">' +
            '<legend class="quiz-q__legend">' +
              '<span class="quiz-q__meta">' +
                '<span class="quiz-q__num">Question ' + (qi + 1) + ' of ' + total + '</span>' +
                '<span class="quiz-q__type">' + escHtml(typeTag) + '</span>' +
              '</span>' +
              '<span class="quiz-q__prompt">' + escHtml(q.prompt) + '</span>' +
            '</legend>' +
            '<div class="quiz-opts' + (isBool ? ' quiz-opts--bool' : '') + '">' + optsHtml + '</div>' +
            fbHtml +
          '</fieldset>'
        );
      }).join('');

      const guestInputHtml = (!submitted && hasOpenQuestions && !(context.session && context.session.name))
        ? '<div class="quiz-guest-name">' +
            '<label for="rq-guest-name">Your Name (Optional — shown with your written answer in Admin review)</label>' +
            '<input id="rq-guest-name" type="text" maxlength="60" value="' + escHtml(guestName) + '" placeholder="e.g., Abdullah (or leave blank for Guest Reader)">' +
          '</div>'
        : '';

      let scoreTitleHtml = '';
      let scoreMsg = '';
      if (gradedTotal > 0) {
        scoreTitleHtml = 'Your Score: <strong>' + correctTotal + ' / ' + gradedTotal + '</strong> (' + pct + '%)';
        scoreMsg = pct === 100
          ? (hasOpenQuestions ? 'MashaAllah! Every graded answer is spot on, and your written reflection has been submitted.' : 'MashaAllah! Every answer is spot on.')
          : (hasOpenQuestions ? 'Review the notes above. Your written reflection has also been sent for review.' : (pct >= 70 ? 'Well reflected! Review any notes above to deepen your understanding.' : 'Good effort. Take a moment to review the explanations and try again.'));
      } else {
        scoreTitleHtml = '<strong>Reflections Submitted</strong>';
        scoreMsg = 'JazakAllahu khayran! Your written answers have been recorded for review by Duburi.';
      }

      hostEl.innerHTML =
        '<div class="reader-quiz__card">' +
          '<div class="reader-quiz__head">' +
            '<div>' +
              '<span class="reader-quiz__kicker">Quick Reflection Check</span>' +
              '<h2 class="reader-quiz__title">Test Your Understanding</h2>' +
            '</div>' +
            '<span class="reader-quiz__pill">' + total + (total === 1 ? ' Question' : ' Questions') + '</span>' +
          '</div>' +
          '<form id="reader-quiz-form" class="reader-quiz__form" novalidate>' +
            qHtml +
            guestInputHtml +
            '<div id="reader-quiz-error" class="reader-quiz__err" role="alert" hidden></div>' +
            (submitted
              ? '<div class="quiz-score-banner" role="status">' +
                  '<div>' +
                    '<div class="quiz-score-banner__score">' + scoreTitleHtml + '</div>' +
                    '<p class="quiz-score-banner__msg">' + escHtml(scoreMsg) + '</p>' +
                  '</div>' +
                  '<button type="button" id="reader-quiz-retry" class="btn btn--ocean btn--sm">Retry Quiz &#8635;</button>' +
                '</div>'
              : '<div class="reader-quiz__submit-row">' +
                  '<button type="submit" class="btn btn--coral">' + (hasOpenQuestions && gradedTotal === 0 ? 'Submit Reflections &rarr;' : 'Check Answers &rarr;') + '</button>' +
                '</div>') +
          '</form>' +
        '</div>';
    }

    if (!hostEl._rqBound) {
      hostEl._rqBound = true;

      hostEl.addEventListener('input', function (e) {
        if (submitted) return;
        const ta = e.target.closest('[data-rq-open]');
        if (ta) {
          const qi = parseInt(ta.getAttribute('data-rq-open'), 10);
          openAnswers[qi] = ta.value;
          const errEl = hostEl.querySelector('#reader-quiz-error');
          if (errEl) errEl.hidden = true;
          return;
        }
        if (e.target && e.target.id === 'rq-guest-name') {
          guestName = e.target.value;
        }
      });

      hostEl.addEventListener('change', function (e) {
        if (submitted) return;
        const inp = e.target.closest('[data-rq-idx]');
        if (!inp) return;
        const qi = parseInt(inp.getAttribute('data-rq-idx'), 10);
        const oi = parseInt(inp.getAttribute('data-rq-opt'), 10);
        const q = questions[qi];
        if (!q) return;

        if (q.type === 'multiple') {
          const cur = selections[qi] ? selections[qi].slice() : [];
          if (inp.checked) {
            if (!cur.includes(oi)) cur.push(oi);
          } else {
            const idx = cur.indexOf(oi);
            if (idx >= 0) cur.splice(idx, 1);
          }
          selections[qi] = cur;
        } else {
          selections[qi] = [oi];
        }

        const fs = inp.closest('.quiz-q');
        if (fs) {
          fs.querySelectorAll('.quiz-opt').forEach(function (lbl) {
            const box = lbl.querySelector('input');
            lbl.classList.toggle('is-selected', Boolean(box && box.checked));
          });
        }
        const errEl = hostEl.querySelector('#reader-quiz-error');
        if (errEl) errEl.hidden = true;
      });

      hostEl.addEventListener('submit', function (e) {
        if (e.target.id !== 'reader-quiz-form') return;
        e.preventDefault();
        const unanswered = [];
        questions.forEach(function (q, qi) {
          if (q.type === 'open') {
            if (!String(openAnswers[qi] || '').trim()) unanswered.push(qi + 1);
          } else if (!selections[qi] || !selections[qi].length) {
            unanswered.push(qi + 1);
          }
        });
        if (unanswered.length) {
          const errEl = hostEl.querySelector('#reader-quiz-error');
          if (errEl) {
            errEl.textContent = 'Please answer Question ' + unanswered.join(', ') + ' before submitting.';
            errEl.hidden = false;
          }
          return;
        }

        // Collect and save all Open-Ended question submissions!
        const sess = context.session || null;
        const userName = (sess && sess.name) ? sess.name : (guestName.trim() || 'Guest Reader');
        const userEmail = (sess && sess.email) ? sess.email : '';
        const nowIso = new Date().toISOString();
        const openEntries = [];
        questions.forEach(function (q, qi) {
          if (q.type === 'open') {
            openEntries.push({
              id: 'qs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
              writing_id: String(context.writingId || ''),
              writing_slug: String(context.writingSlug || ''),
              writing_title: String(context.writingTitle || document.title || 'Duburi Writing'),
              question_id: q.id,
              question_prompt: q.prompt,
              answer_text: String(openAnswers[qi] || '').trim(),
              user_name: userName,
              user_email: userEmail,
              is_reviewed: false,
              created_at: nowIso
            });
          }
        });
        if (openEntries.length) {
          saveOpenEndedSubmissions(openEntries);
        }

        submitted = true;
        render();
        const banner = hostEl.querySelector('.quiz-score-banner');
        if (banner) banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      hostEl.addEventListener('click', function (e) {
        if (e.target.closest('#reader-quiz-retry')) {
          submitted = false;
          Object.keys(selections).forEach(k => delete selections[k]);
          Object.keys(openAnswers).forEach(k => delete openAnswers[k]);
          render();
          hostEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    render();
  }

  window.DuburiQuiz = {
    mountBuilder: mountBuilder,
    mountReader: mountReader,
    sanitizeQuizForSave: sanitizeQuizForSave
  };
})();
