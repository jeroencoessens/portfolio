/** On a phone you can also pull a menu down by its title to close it. */
const START = 8; // pixels. Less is a tap
const FAR = 90; // pixels
const FAST = 0.5; // pixels per millisecond, when you let go
const REST = 80; // milliseconds without moving, and it is no flick any more

/** @param {HTMLElement} handle where you pull @param {HTMLElement} el what moves @param {() => void} close */
export function pullDown(handle, el, close) {
  let from = null, last, speed; // where it began, the last movement and how fast that was
  const move = (y) => { el.style.translate = y > 0 ? `0 ${y}px` : ''; };
  const letGo = () => {
    from = null;
    el.classList.remove('pulled'); // and it slides back
    move(0);
  };
  const pulled = ({ clientY }) => (from === null ? 0 : clientY - from);
  handle.addEventListener('pointerdown', (e) => {
    from = e.clientY;
    last = e;
    speed = 0;
  });
  handle.addEventListener('pointermove', (e) => {
    if (from === null) return;
    const time = e.timeStamp - last.timeStamp;
    if (time > 0) speed = (speed + (e.clientY - last.clientY) / time) / 2;
    last = e;
    if (pulled(e) < START) return;
    if (!handle.hasPointerCapture(e.pointerId)) handle.setPointerCapture(e.pointerId); // and no button is pressed
    el.classList.add('pulled');
    move(pulled(e) - START);
  });
  handle.addEventListener('pointerup', (e) => {
    const far = pulled(e), flick = speed > FAST && e.timeStamp - last.timeStamp < REST;
    if (far > FAR || (far > START * 3 && flick)) close();
    else letGo();
  });
  handle.addEventListener('pointercancel', letGo);
}
