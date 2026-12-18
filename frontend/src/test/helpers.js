// Makes a token that looks like the API's JWT. The app only reads it (jwt-decode),
// it never checks the signature, so a fake signature is fine in tests.
export function fakeToken({ sub = 7, role = 'rider', minutesLeft = 60 } = {}) {
  const part = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const exp = Math.floor(Date.now() / 1000) + minutesLeft * 60
  return `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub, role, exp })}.signature`
}
