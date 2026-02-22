import axios from "axios";
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import connectDb from "@/lib/connectDb";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const { usersCollection } = await connectDb();
          const user = await usersCollection.findOne({
            email: credentials.email,
          });

          if (!user) {
            return null;
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!isPasswordValid) {
            return null;
          }

          // ✅ IMPORTANT: Return plain object (NOT Mongo Document)
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role || "user",
            image: user.image || null,
            isVerified: user.isVerified || false,
          };
        } catch (error) {
          console.log("Authorize error:", error);
          return null; // 🔥 Never return undefined
        }
      },
    }),

    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
  },

  secret: process.env.NEXTAUTH_SECRET,

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          const { usersCollection } = await connectDb();

          const existingUser = await usersCollection.findOne({
            email: user.email,
          });

          if (!existingUser) {
            await usersCollection.insertOne({
              name: user.name,
              email: user.email,
              image: user.image,
              provider: "google",
              role: "user",
              isVerified: true,
              createdAt: new Date(),
            });
          }
        } catch (error) {
          console.log("Google signIn error:", error);
        }
      }

      return true;
    },

    async jwt({ token, user }) {
      // 🔥 When user logs in first time
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.isVerified = (user as any).isVerified;
      }

      if (token?.email) {
        try {
          const { usersCollection } = await connectDb();
          const existingUser = await usersCollection.findOne({
            email: token.email,
          });

          if (!existingUser) {
            token.tokenExpired = true;
          } else {
            token.name = existingUser.name;
            token.role = existingUser.role;
            token.image = existingUser.image;
            token.isVerified = existingUser.isVerified;
          }
        } catch (error) {
          console.log("JWT error:", error);
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.image = token.image as string;
        session.user.isVerified = token.isVerified as boolean;
        (session.user as any).tokenExpired =
          (token as any).tokenExpired || false;
      }

      return session;
    },
  },
};