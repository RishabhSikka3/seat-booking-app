import { scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password, salt) {
  return scryptSync(password, salt, 64);
}

export function passwordMatches(password, user) {
  const actual = hashPassword(password, user.salt);
  const expected = Buffer.from(user.passwordHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function establishSession(request, user) {
  return new Promise((resolvePromise, rejectPromise) => {
    request.session.regenerate((error) => {
      if (error) {
        rejectPromise(error);
        return;
      }
      request.session.user = user;
      request.session.save((saveError) => {
        if (saveError) rejectPromise(saveError);
        else resolvePromise();
      });
    });
  });
}
