/* OutbreakSafe footer enquiries — third-party email delivery with no client-side secrets.
 * FormSubmit sends submissions to enquiries@outbreaksafe.com after one-time inbox
 * confirmation. The company must activate the address before it receives mail.
 */
(() => {
  'use strict';
  const form = document.querySelector('.os-contact-form');
  if (!form) return;
  const status = form.querySelector('.os-contact-form__status');
  const button = form.querySelector('.os-contact-form__submit');
  const urlField = form.querySelector('input[name="_url"]');
  if (urlField) urlField.value = window.location.origin + window.location.pathname;

  function notice(message, state) {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state || '';
    status.hidden = !message;
  }

  form.addEventListener('submit', async (event) => {
    // The non-JavaScript fallback is the form's standard POST action.
    if (!window.fetch || !window.FormData) return;
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;

    const values = new FormData(form);
    if (String(values.get('_honey') || '').trim()) {
      // Bots filling the hidden honeypot receive no delivery confirmation.
      notice('We could not submit your enquiry. Please try again.', 'error');
      return;
    }
    const name = String(values.get('name') || '').trim();
    const email = String(values.get('email') || '').trim();
    const organisation = String(values.get('organisation') || '').trim();
    const message = String(values.get('message') || '').trim();
    if (!name || name.length > 110 || !email || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        organisation.length > 150 || message.length < 3 || message.length > 3000) {
      notice('Please complete your name, a valid email address and a message.', 'error');
      return;
    }

    button.disabled = true;
    const buttonText = button.innerHTML;
    button.textContent = 'Sending…';
    notice('', '');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 15000) : null;

    try {
      const response = await fetch(form.dataset.ajaxEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name, email, organisation, message,
          _subject: 'New OutbreakSafe website enquiry',
          _template: 'table',
          _captcha: 'false',
          _url: window.location.origin + window.location.pathname
        }),
        ...(controller ? { signal: controller.signal } : {})
      });
      const data = await response.json().catch(() => ({}));
      const accepted = response.ok && (data.success === true || data.success === 'true');
      if (!accepted) {
        throw new Error('Form provider has not accepted the enquiry');
      }
      form.reset();
      notice('Thank you — your enquiry has been submitted.', 'success');
    } catch (error) {
      notice('We could not submit your enquiry. Please try again shortly.', 'error');
    } finally {
      if (timeout) clearTimeout(timeout);
      button.disabled = false;
      button.innerHTML = buttonText;
    }
  });
})();
