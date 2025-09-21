import { google, youtube_v3 } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import { db } from "@/lib/db";
import { googleTokens, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/google/callback`;

const SCOPES = [
  "https://www.googleapis.com/auth/youtube",
  "https://www.googleapis.com/auth/youtube.force-ssl",
];

export function createOAuth2Client(): OAuth2Client {
  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    REDIRECT_URI
  );
}

export function generateAuthUrl(): string {
  const oauth2Client = createOAuth2Client();
  
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent", // Force consent to get refresh token
  });
}

export async function exchangeCodeForTokens(code: string) {
  const oauth2Client = createOAuth2Client();
  
  try {
    const { tokens } = await oauth2Client.getTokens(code);
    return tokens;
  } catch (error) {
    console.error("Error exchanging code for tokens:", error);
    throw new Error("Failed to exchange authorization code");
  }
}

export async function saveTokensForUser(
  clerkUserId: string,
  tokens: any
): Promise<void> {
  try {
    // First find the user by Clerk ID
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (user.length === 0) {
      throw new Error("User not found");
    }

    const userId = user[0].id;
    const expiresAt = new Date(Date.now() + (tokens.expiry_date || 3600000));

    // Delete existing tokens for this user
    await db.delete(googleTokens).where(eq(googleTokens.userId, userId));

    // Insert new tokens
    await db.insert(googleTokens).values({
      userId,
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token!,
      expiresAt,
      scope: SCOPES.join(" "),
    });
  } catch (error) {
    console.error("Error saving tokens:", error);
    throw new Error("Failed to save tokens");
  }
}

export async function getYoutubeClientForUser(
  clerkUserId: string
): Promise<youtube_v3.Youtube> {
  try {
    // Get user and their tokens
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (user.length === 0) {
      throw new Error("User not found");
    }

    const userTokens = await db
      .select()
      .from(googleTokens)
      .where(eq(googleTokens.userId, user[0].id))
      .limit(1);

    if (userTokens.length === 0) {
      throw new Error("No Google tokens found for user");
    }

    const tokenData = userTokens[0];
    const oauth2Client = createOAuth2Client();

    // Set the credentials
    oauth2Client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      expiry_date: tokenData.expiresAt.getTime(),
    });

    // Check if token needs refresh
    const now = new Date();
    if (tokenData.expiresAt <= now) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        
        // Update tokens in database
        await db
          .update(googleTokens)
          .set({
            accessToken: credentials.access_token!,
            expiresAt: new Date(credentials.expiry_date!),
            updatedAt: new Date(),
          })
          .where(eq(googleTokens.id, tokenData.id));

        oauth2Client.setCredentials(credentials);
      } catch (error) {
        console.error("Error refreshing token:", error);
        throw new Error("Failed to refresh access token");
      }
    }

    // Create YouTube client
    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client,
    });

    return youtube;
  } catch (error) {
    console.error("Error creating YouTube client:", error);
    throw new Error("Failed to create YouTube client");
  }
}

export async function getUserTokens(clerkUserId: string) {
  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (user.length === 0) {
      return null;
    }

    const userTokens = await db
      .select()
      .from(googleTokens)
      .where(eq(googleTokens.userId, user[0].id))
      .limit(1);

    return userTokens.length > 0 ? userTokens[0] : null;
  } catch (error) {
    console.error("Error getting user tokens:", error);
    return null;
  }
}
