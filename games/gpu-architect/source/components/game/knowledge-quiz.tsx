'use client';

import { useState } from 'react';
import { GPU_STAGES } from '../../game/content/stages';
import { componentById } from '../../game/content/components';
import { TRAINING_CONTENT } from '../../game/content/training-content';
import { gpuSpriteUrl } from './gpu-artwork';

function shuffle<T,>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

const componentIds = GPU_STAGES.flatMap(
  stage => [...stage.componentIds]
);

function createQuiz() {
  return shuffle(componentIds).slice(0, 10).map(id => ({
    id,
    question: componentById(id).clue,
    explanation: TRAINING_CONTENT[id].function,
    options: shuffle([
      id,
      ...shuffle(
        componentIds.filter(other => other !== id)
      ).slice(0, 3),
    ]),
  }));
}

export default function KnowledgeQuiz({
  onBack,
}: {
  onBack: () => void;
}) {
  const [questions, setQuestions] = useState(createQuiz);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);

  const current = questions[index];

  function nextQuestion() {
    if (index === questions.length - 1) {
      setComplete(true);
    } else {
      setIndex(value => value + 1);
      setSelected(null);
    }
  }

  function restart() {
    setQuestions(createQuiz());
    setIndex(0);
    setScore(0);
    setSelected(null);
    setComplete(false);
  }

  return (
    <div className="knowledge-quiz">

      <button
        className="quiz-back"
        onClick={onBack}
      >
        ← Return to Training
      </button>

      <header className="quiz-heading">
        <span>GPU ARCHITECT / KNOWLEDGE ASSESSMENT</span>
        <h1>Knowledge Quiz</h1>
        <p className="system-typewriter">
  Test your understanding of GPU hardware.
</p>
      </header>

      {complete ? (
        <div className="quiz-results">
          <span>ASSESSMENT COMPLETE</span>

          <h2>{score * 10}%</h2>

          <p>
            {score} out of {questions.length} correct
          </p>

          <p>
            {score >= 8
              ? 'Excellent work, Architect!'
              : 'Keep practicing to strengthen your knowledge.'}
          </p>

          <button onClick={restart}>
            Retake Quiz
          </button>

          <button onClick={onBack}>
            Return to Training
          </button>
        </div>
      ) : (
        <div className="quiz-panel">

          <div className="quiz-status">
            <span>
              QUESTION {index + 1} / {questions.length}
            </span>

            <span>{score} CORRECT</span>
          </div>

          <div className="quiz-progress">
            <div
              style={{
                width: `${(
                  (index + (selected !== null ? 1 : 0))
                  / questions.length
                ) * 100}%`,
              }}
            />
          </div>

          <h2>{current.question}</h2>

          <p>Which hardware component am I?</p>

          <div className="quiz-options">
            {current.options.map(id => (
              <button
                key={id}
                disabled={selected !== null}
                data-correct={
                  selected !== null && id === current.id
                }
                data-wrong={
                  selected === id && id !== current.id
                }
                onClick={() => {
                  if (selected !== null) return;

                  setSelected(id);

                  if (id === current.id) {
                    setScore(value => value + 1);
                  }
                }}
              >
                <img
                  src={gpuSpriteUrl(id)}
                  alt=""
                />

                <strong>
                  {componentById(id).name}
                </strong>
              </button>
            ))}
          </div>

          {selected !== null && (
            <div
              className="quiz-feedback"
              data-correct={selected === current.id}
              role="status"
            >
              <h3>
                {selected === current.id
                  ? 'Correct!'
                  : 'Not quite!'}
              </h3>

              <strong>
                {componentById(current.id).name}
              </strong>

              <p>{current.explanation}</p>

              <button onClick={nextQuestion}>
                {index === questions.length - 1
                  ? 'View Results →'
                  : 'Next Question →'}
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
}