// UNIVERSITY_EMAIL_DOMAIN may list several domains separated by commas,
// e.g. "sdu.edu.kz,stu.sdu.edu.kz". Each one must match exactly after the "@".
export function parseDomains(domain) {
  const list = Array.isArray(domain) ? domain : String(domain ?? '').split(',');
  return list.map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);
}

export function isUniversityEmail(email, domain) {
  const domains = parseDomains(domain);
  if (typeof email !== 'string' || domains.length === 0) return false;
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+$/.test(e)) return false;
  return domains.includes(e.slice(e.indexOf('@') + 1));
}


export function isVerifiedUniversityUser(user, domain) {
  if (!user || !isUniversityEmail(user.email, domain)) {
    return false;
  }

  return Boolean(user.email_confirmed_at);
}
