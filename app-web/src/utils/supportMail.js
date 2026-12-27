export const SUPPORT_EMAIL = 'help@uzarticle.online';

export function buildSupportMailto(category = 'support', options = {}) {
  const username = options.username ? `@${options.username}` : '(not signed in)';
  const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://uzarticle.online';
  const device = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';

  const templates = {
    bug: {
      subject: '[Bug] Issue on Article',
      body: [
        'Hello Article Team,',
        '',
        'I found a bug on the platform:',
        '- What happened: ',
        '- Steps to reproduce: ',
        '- Expected behavior: ',
        '',
        'Details:',
        `Page: ${pageUrl}`,
        `Account: ${username}`,
        `Device/Browser: ${device}`,
      ].join('\n'),
    },
    support: {
      subject: '[Support] Help Request',
      body: [
        'Hello Article Support,',
        '',
        'I need help with:',
        '',
        'Details:',
        `Account: ${username}`,
        `Page: ${pageUrl}`,
      ].join('\n'),
    },
    partnership: {
      subject: '[Partnership] Collaboration with Article',
      body: [
        'Hello Article Team,',
        '',
        'I would like to discuss a partnership / collaboration:',
        '- Name / Organization: ',
        '- Proposal: ',
        '- Contact (Telegram / Phone): ',
      ].join('\n'),
    },
    feedback: {
      subject: '[Feedback] Suggestion for Article',
      body: [
        'Hello Article Team,',
        '',
        'My suggestion / feedback:',
        '',
        `Account: ${username}`,
      ].join('\n'),
    },
  };

  const tpl = templates[category] || templates.support;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(tpl.subject)}&body=${encodeURIComponent(tpl.body)}`;
}
