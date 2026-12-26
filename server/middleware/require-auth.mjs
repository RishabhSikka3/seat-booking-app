import { publicUser } from "../services/passwords.mjs";

export function createAuthMiddleware(userStore) {
  function requireUser(request, response, next) {
    const sessionUser = request.session.user;
    const account = sessionUser ? userStore.findById(sessionUser.id) : null;

    if (!account || account.role !== sessionUser.role) {
      response.status(401).json({ message: "Sign in to continue." });
      return;
    }

    request.authenticatedUser = publicUser(account);
    next();
  }

  function requireRole(role) {
    return (request, response, next) => {
      requireUser(request, response, () => {
        if (request.authenticatedUser.role !== role) {
          response
            .status(403)
            .json({ message: "You are not allowed to do that." });
          return;
        }
        next();
      });
    };
  }

  return { requireUser, requireRole };
}
