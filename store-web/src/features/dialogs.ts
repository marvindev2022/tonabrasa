import './dialogs.css';

const element = <T extends keyof HTMLElementTagNameMap>(tag: T, className: string, text = '') => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

const action = (className: string, label: string, value: string) => {
  const button = element('button', className, label);
  button.value = value;
  return button;
};

const open = (message: string, confirmLabel: string, input?: HTMLInputElement): Promise<boolean> => {
  const dialog = element('dialog', 'ask');
  const form = element('form', 'ask-form');
  const actions = element('div', 'ask-actions');
  const cancel = action('button secondary', 'Cancelar', '');
  form.method = 'dialog';
  cancel.formNoValidate = true;
  actions.append(action('button', confirmLabel, 'ok'), cancel);
  form.append(element('p', 'ask-message', message), ...(input ? [input] : []), actions);
  dialog.setAttribute('aria-label', message);
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
  (input ?? cancel).focus();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'ok');
    });
  });
};

export const confirmDialog = (message: string, confirmLabel = 'Confirmar') => open(message, confirmLabel);

export const promptDialog = async (message: string, initial = '', confirmLabel = 'Salvar', maxLength = 60): Promise<string | null> => {
  const input = element('input', 'ask-input');
  input.value = initial;
  input.required = true;
  input.maxLength = maxLength;
  return (await open(message, confirmLabel, input)) ? input.value.trim() : null;
};
