// Enhance the static screenshots with a keyboard-accessible, user-paced tour.
const dialog = document.querySelector('#gallery');
if (typeof dialog.showModal === 'function') {
  const trigger = document.querySelector('#show-tour');
  const tour = document.querySelector('#tour');
  const screens = [...tour.querySelectorAll('figure')];
  const position = dialog.querySelector('.position');
  const show = index => {
    const i = (index + screens.length) % screens.length;
    screens.forEach((screen, j) => { screen.hidden = i !== j; });
    position.textContent = (i + 1) + ' of ' + screens.length;
    current = i;
  };
  let current = 0;
  dialog.querySelector('.slides').append(tour);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', event => {
    event.preventDefault();
    show(0);
    dialog.showModal();
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.previous').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'ArrowLeft') show(current - 1);
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
