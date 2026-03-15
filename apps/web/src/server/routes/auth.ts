import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import type { RouteRegister } from "../context";

export const registerAuthRoutes: RouteRegister = (app, useCases) => {
  app.post(
    "/auth/forgot-password",
    zValidator(
      "json",
      z.object({
        email: z.string().email(),
      }),
    ),
    async (c) => {
      const { email } = c.req.valid("json");
      await useCases.passwordReset.requestPasswordReset(email);
      return c.json({
        message: "If an account exists, a password reset link has been sent.",
      });
    },
  );

  app.post(
    "/auth/reset-password",
    zValidator(
      "json",
      z.object({
        email: z.string().email(),
        token: z
          .string()
          .min(1)
          .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
          ),
        password: z.string().min(8),
      }),
    ),
    async (c) => {
      const { email, token, password } = c.req.valid("json");
      const success = await useCases.passwordReset.resetPassword(
        email,
        token,
        password,
      );

      if (!success) {
        throw new HTTPException(400, { message: "Invalid or expired token" });
      }

      return c.json({ message: "Password has been reset successfully." });
    },
  );
};
