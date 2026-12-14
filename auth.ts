
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Credentials({
      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();

        const password = String(credentials?.password ?? "");

        if (!email || !password) {
          console.log("[ADMIN AUTH] Input kosong");
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email },
          });

          if (!user) {
            console.log("[ADMIN AUTH] User tidak ditemukan");
            return null;
          }

          if (user.status !== "ACTIVE") {
            console.log("[ADMIN AUTH] Akun tidak aktif");
            return null;
          }

          if (!["GA", "ADMIN", "BRANCH_HEAD", "TREASURER"].includes(user.role)) {
            console.log("[ADMIN AUTH] Role tidak diizinkan");
            return null;
          }

          const isValid = await compare(password, user.password);

          console.log(
            "[ADMIN AUTH] Password:",
            isValid ? "MATCH" : "NOT MATCH"
          );

          if (!isValid) return null;

          return {
            id: user.id,
            email: user.email,
            role: user.role,
          };
        } catch (error) {
          console.error("[ADMIN AUTH] Error:", error);
          throw error;
        }
      }
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }

      return session;
    },
  },
});
