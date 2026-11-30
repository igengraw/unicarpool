// Loaded by `npm test` (node --import) before any test file.
// Gives every test fake configuration so tests never need a .env file or a real Supabase project.
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY ||= 'test-anon-key';
process.env.UNIVERSITY_EMAIL_DOMAIN ||= 'sdu.edu.kz';
