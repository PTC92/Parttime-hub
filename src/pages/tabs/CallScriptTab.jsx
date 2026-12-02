import { useState } from 'react'
import s from './CallScriptTab.module.css'

const STEPS = [
  {
    id: 'open',
    emoji: '👋',
    title: 'Opening',
    time: '~1 min',
    lines: [
      'Hey [Name], this is [Your name] calling from SidelineSwap. Thanks so much for applying — do you have about 10 minutes to chat?',
      'Awesome. So I just wanted to do a quick intro call, learn a little about you, and give you a sense of what the role looks like.',
    ],
  },
  {
    id: 'background',
    emoji: '🏒',
    title: 'Sports background',
    time: '~3 min',
    prompt: 'Tell me about yourself — what sports are you into?',
    questions: [
      'What sports did you play growing up — or are you still involved with?',
      'How comfortable are you with identifying different types of gear? (hockey, lacrosse, baseball, football, etc.)',
      'Have you ever worked in a sporting goods store or coached?',
    ],
  },
  {
    id: 'familiarity',
    emoji: '📱',
    title: 'SidelineSwap familiarity',
    time: '~2 min',
    prompt: 'Were you familiar with SidelineSwap before you applied?',
    questions: [
      'Have you ever bought or sold anything on the platform?',
      'Have you ever been to one of our trade-in events at a Dick\'s Sporting Goods or MonkeySports?',
      'If yes → What was your experience like?',
    ],
  },
  {
    id: 'motivation',
    emoji: '💡',
    title: 'Why they applied',
    time: '~2 min',
    prompt: 'What drew you to this role?',
    questions: [
      'What are you looking for in a part-time job right now?',
      'Their application said they\'re available on weekends — does that still hold?',
      'How far are you willing to drive to an event?',
    ],
  },
  {
    id: 'overview',
    emoji: '📋',
    title: 'Job overview',
    time: '~3 min',
    note: 'Give them a quick picture of what the job looks like in practice.',
    bullets: [
      'You\'d be working trade-in events at retail partners like Dick\'s Sporting Goods and MonkeySports — mostly weekends.',
      'Your job is to greet customers, assess and take in their used gear, photograph it for the SidelineSwap marketplace, and keep things moving.',
      'You\'ll also help with setup and breakdown — setting up our signage and table at the start of the shift.',
      'Pay is $15–$20/hr depending on experience. Shifts are typically 4–8 hours.',
      'We assign you to events in your area and confirm schedules a week or two in advance.',
      'It\'s a pretty social role — you\'re talking to customers all day — so being friendly and knowing your sports gear goes a long way.',
    ],
  },
  {
    id: 'close',
    emoji: '✅',
    title: 'Close',
    time: '~1 min',
    lines: [
      'That\'s really all I had for today — quick call, just wanted to put a face to the name.',
      'Based on what you\'ve told me, [I think you\'d be a great fit / I\'ll pass your info along to our team] and we\'ll be in touch about next steps.',
      'Any questions for me before I let you go?',
      'Great — thanks so much [Name], talk soon!',
    ],
  },
]

export default function CallScriptTab() {
  const [activeStep, setActiveStep] = useState(null)

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div className={s.headerTitle}>📞 Interview Call Script</div>
        <div className={s.headerSub}>10–15 min intro call · Tap each section to expand</div>
      </div>

      <div className={s.timeline}>
        {STEPS.map((step, i) => {
          const open = activeStep === step.id
          return (
            <div key={step.id} className={`${s.step} ${open ? s.stepOpen : ''}`}>
              <button className={s.stepHeader} onClick={() => setActiveStep(open ? null : step.id)}>
                <div className={s.stepLeft}>
                  <span className={s.stepNum}>{i + 1}</span>
                  <span className={s.stepEmoji}>{step.emoji}</span>
                  <span className={s.stepTitle}>{step.title}</span>
                </div>
                <div className={s.stepRight}>
                  <span className={s.stepTime}>{step.time}</span>
                  <span className={s.chevron}>{open ? '▲' : '▼'}</span>
                </div>
              </button>

              {open && (
                <div className={s.stepBody}>
                  {step.prompt && (
                    <div className={s.prompt}>
                      <span className={s.promptLabel}>Open with</span>
                      <span className={s.promptText}>"{step.prompt}"</span>
                    </div>
                  )}
                  {step.note && (
                    <div className={s.note}>{step.note}</div>
                  )}
                  {step.lines && (
                    <div className={s.lines}>
                      {step.lines.map((line, j) => (
                        <div key={j} className={s.line}>
                          <span className={s.lineDot}>›</span>
                          <span>"{line}"</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {step.questions && (
                    <div className={s.questions}>
                      <div className={s.questionsLabel}>Follow-up questions</div>
                      {step.questions.map((q, j) => (
                        <div key={j} className={s.question}>
                          <span className={s.qDot}>?</span>
                          <span>{q}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {step.bullets && (
                    <div className={s.bullets}>
                      {step.bullets.map((b, j) => (
                        <div key={j} className={s.bullet}>
                          <span className={s.bulletDot}>•</span>
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className={s.tip}>
        💡 <strong>Tip:</strong> Keep it conversational — this is a quick vibe check, not a formal interview. You're looking for sports knowledge, reliability, and a friendly personality.
      </div>
    </div>
  )
}
