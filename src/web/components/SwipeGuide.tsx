import { actionVerb, mainAction } from '../../core/actions.ts';
import type { Direction, Pile } from '../../core/types.ts';
import { actionUi, directionArrows, directionNames } from '../action-ui.ts';
import { Modal } from './Modal.tsx';

const guideKey = 'nilmail.guide.seen';

/** Whether this device has shown the swipe guide; a browser that keeps nothing counts as having seen it. */
export function guideSeen(): boolean {
  try {
    return localStorage.getItem(guideKey) !== null;
  } catch {
    return true;
  }
}

function markGuideSeen() {
  try {
    localStorage.setItem(guideKey, '1');
  } catch {
    // Nothing to keep it in: the guide may show again, which does no harm.
  }
}

function GuideSwipe({ pile, direction }: { pile: Pile; direction: Direction }) {
  const swipe = pile.swipes[direction];
  const { Icon, tone } = actionUi[mainAction(swipe)];
  return (
    <div className={`guide-swipe guide-${direction}`}>
      <span className={`guide-icon tone-${tone}`} aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className="guide-text">
        <span className="guide-direction">
          <span aria-hidden="true">{directionArrows[direction]}</span> {directionNames[direction]}
        </span>
        <strong>{actionVerb(swipe)}</strong>
      </span>
    </div>
  );
}

/**
 * What each swipe does in a pile, laid out around a card the way the swipes go. It shows once on each device, when the
 * first card arrives, and again from Settings.
 */
export function SwipeGuide({ pile, onClose }: { pile: Pile; onClose(): void }) {
  const close = () => {
    markGuideSeen();
    onClose();
  };
  return (
    <Modal name="How to sort" onClose={close} className="swipe-guide">
      <p className="guide-intro">
        Swipe a card to do something with it in Gmail. In <strong>{pile.name}</strong>, the swipes do this:
      </p>
      <div className="guide-cross">
        <GuideSwipe pile={pile} direction="up" />
        <GuideSwipe pile={pile} direction="left" />
        <div className="guide-card" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <GuideSwipe pile={pile} direction="right" />
        <GuideSwipe pile={pile} direction="down" />
      </div>
      <p className="guide-note">
        The buttons under the card and the arrow keys do the same. Undo appears after every swipe. Each pile has its own swipes,
        which you can change in Settings.
      </p>
      <div className="dialog-actions">
        <button type="button" className="button primary" onClick={close}>
          Got it
        </button>
      </div>
    </Modal>
  );
}
