/**
 * The id of the part of the home page in view, so another locale's home can open on it (the language switch).
 * It is the last landmark whose top has passed a reading line a third of the way down the screen: a section, the job
 * block or a work row of About, or a drop. In the pinned drops stack the cards share one cell, so the landmark there is
 * the card on top (its number is the stack's counter). Null on the hero, which needs no anchor.
 */
export function anchorInView(): string | null {
  const main = document.getElementById("main");
  if (!main) return null;
  const stack = main.querySelector<HTMLElement>("[data-drops][data-stack]");
  const line = window.innerHeight / 3;
  const marks = [...main.querySelectorAll<HTMLElement>("section[id], #experience, [data-group][id], [data-drop][id]")]
    // Pinned cards are all on screen at once: the counter says which one is on top.
    .filter((el) => !(stack && el.matches("[data-drop]")));
  let here: HTMLElement | null = null;
  for (const el of marks) if (el.getBoundingClientRect().top <= line) here = el;
  if (!here) return null;
  if (here === stack) {
    const n = Number(stack.querySelector("[data-drops-current]")?.textContent);
    const card = stack.querySelectorAll<HTMLElement>("[data-drop][id]")[n - 1];
    return card?.id ?? here.id;
  }
  return here.id;
}
