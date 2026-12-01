function mensajeDe(campo) {
  const { valid, valueMissing, typeMismatch } = campo.validity;
  // Un campo desactivado está oculto: no puede tener errores.
  if (valid || !campo.willValidate) return '';
  if (valueMissing) return campo.dataset.falta;
  if (typeMismatch) return 'Revisá el correo. Por ejemplo: nombre@empresa.com';
  return `Ingresá un número entero entre ${campo.min} y ${campo.max}.`;
}

/** Muestra u oculta el error junto al campo. Devuelve true si el campo está bien. */
export function revisar(campo) {
  const id = `${campo.id}-error`;
  const mensaje = mensajeDe(campo);
  let error = document.getElementById(id);
  if (!error && mensaje) {
    error = document.createElement('p');
    error.id = id;
    error.className = 'campo__error';
    campo.after(error);
  }
  if (error) {
    error.textContent = mensaje;
    error.hidden = !mensaje;
  }
  if (mensaje) {
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('aria-describedby', id);
  } else {
    campo.removeAttribute('aria-invalid');
    campo.removeAttribute('aria-describedby');
  }
  return !mensaje;
}

/**
 * Reemplaza los avisos del navegador por mensajes propios. Avisa al salir de
 * un campo con un dato incorrecto y borra el aviso apenas se corrige.
 */
export function prepararValidacion(formulario) {
  formulario.noValidate = true;
  formulario.addEventListener('focusout', ({ target }) => {
    if (target.validity && (target.value || target.validity.badInput)) revisar(target);
  });
  formulario.addEventListener('input', ({ target }) => {
    if (target.hasAttribute('aria-invalid')) revisar(target);
  });
}

/** Revisa todo y lleva el foco al primer error. Devuelve true si se puede enviar. */
export function revisarTodo(formulario) {
  const malos = [...formulario.elements].filter((e) => e.name && !revisar(e));
  malos[0]?.focus();
  return !malos.length;
}
