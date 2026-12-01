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
  const alternative = form.querySelector('.os-contact-form__alternative');
  const urlField = form.querySelector('input[name="_url"]');
  if (urlField) urlField.value = window.location.origin + window.location.pathname;

  function notice(message, state) {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state || '';
    status.hidden = !message;
    if (alternative) alternative.hidden = state !== 'error';
  }

  // FormSubmit often returns HTTP 200 even when the recipient needs activation.
  // Never turn a provider refusal into a success message or hide its cause.
  function providerError(data, response) {
    const details = typeof data?.message === 'string' ? data.message : '';
    if (/activat|confirm.*email|verify.*email/i.test(details)) {
      return 'This contact form is awaiting email activation. Please use the email option below for now.';
    }
    if (/referer|referrer|web server|unable to submit|invalid/i.test(details)) {
      return 'The form service could not verify this submission. Please use the email option below.';
    }
    if (/spam|captcha|rate limit|too many|blocked/i.test(details)) {
      return 'The form service is temporarily limiting submissions. Please use the email option below.';
    }
    if (!response.ok) {
      return 'The form service is currently unavailable. Please use the email option below.';
    }
    return 'Your enquiry was not accepted by the form service. Please use the email option below.';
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
        throw new Error(providerError(data, response));
      }
      form.reset();
      notice('Thank you — your enquiry has been accepted by our contact service.', 'success');
    } catch (error) {
      const friendly = error instanceof Error ? error.message : '';
      const message = /^(This contact form|The form service|Your enquiry was not accepted)/.test(friendly)
        ? friendly
        : (error?.name === 'AbortError'
          ? 'The form service timed out. Please use the email option below.'
          : 'We could not reach the form service. Please use the email option below.');
      notice(message, 'error');
    } finally {
      if (timeout) clearTimeout(timeout);
      button.disabled = false;
      button.innerHTML = buttonText;
    }
  });
})();
