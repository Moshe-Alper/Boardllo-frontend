import { Check } from 'lucide-react'
import { boardService } from '../../../services/board'
import { patchBoard } from '../../../store/actions/board.actions'
import { showErrorMsg } from '../../../services/event-bus.service'

const { colors, gradients } = boardService.getBoardBackgrounds()

// "Change background" view of the board menu. The choice is saved in board.style.background
export function ChangeBackground({ board }) {
  const current = board.style?.background || null

  async function onPick(background) {
    if (background === current) return
    try {
      await patchBoard(board._id, { style: { ...board.style, background } })
    } catch {
      showErrorMsg('Could not change the background')
    }
  }

  return (
    <div className="change-background">
      <section>
        <h4>Gradients</h4>
        <BackgroundGrid options={gradients} current={current} onPick={onPick} />
      </section>

      <section>
        <h4>Colors</h4>
        <BackgroundGrid options={colors} current={current} onPick={onPick} />
      </section>

      {current && (
        <button className="btn-outlined" onClick={() => onPick(null)}>
          Use the default background
        </button>
      )}
    </div>
  )
}

function BackgroundGrid({ options, current, onPick }) {
  return (
    <ul className="background-grid">
      {options.map((background) => {
        const isSelected = background === current
        return (
          <li key={background}>
            <button
              className={`background-option ${isSelected ? 'selected' : ''}`}
              style={{ background }}
              onClick={() => onPick(background)}
              aria-pressed={isSelected}
              title={isSelected ? 'Current background' : 'Use this background'}
            >
              {isSelected && <Check size={18} />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
