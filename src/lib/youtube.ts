import { google, youtube_v3 } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import { db } from "@/lib/db";
import { googleTokens, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ensureUserExists } from "@/lib/user";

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
    const { tokens } = await oauth2Client.getToken(code);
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
    // Ensure user exists in database
    const user = await ensureUserExists(clerkUserId);

    // Calculate expiry date correctly
    // tokens.expiry_date is a timestamp in milliseconds
    // If it's not provided, default to 1 hour from now
    let expiresAt: Date;
    
    if (tokens.expiry_date) {
      expiresAt = new Date(tokens.expiry_date);
      console.log("Using provided expiry date:", expiresAt.toISOString());
    } else {
      expiresAt = new Date(Date.now() + 3600000); // 1 hour from now
      console.log("Using default expiry date (1 hour):", expiresAt.toISOString());
    }

    // Validate the expiry date is reasonable (not too far in the future)
    const maxValidExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    if (expiresAt > maxValidExpiry) {
      console.warn("Expiry date seems too far in future, using 1 hour default");
      expiresAt = new Date(Date.now() + 3600000);
    }

    console.log("Saving tokens with expiry:", expiresAt.toISOString());

    // Delete existing tokens for this user
    await db.delete(googleTokens).where(eq(googleTokens.userId, user.id));

    // Insert new tokens
    await db.insert(googleTokens).values({
      userId: user.id,
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token!,
      expiresAt,
      scope: SCOPES.join(" "),
    });

    console.log("Tokens saved successfully");
  } catch (error) {
    console.error("Error saving tokens:", error);
    throw new Error("Failed to save tokens");
  }
}

export async function getYoutubeClientForUser(
  clerkUserId: string
): Promise<youtube_v3.Youtube> {
  try {
    console.log("Getting YouTube client for user:", clerkUserId);
    
    // Ensure user exists in database
    const user = await ensureUserExists(clerkUserId);
    console.log("User found:", user.id);

    const userTokens = await db
      .select()
      .from(googleTokens)
      .where(eq(googleTokens.userId, user.id))
      .limit(1);

    if (userTokens.length === 0) {
      console.log("No tokens found for user");
      throw new Error("YouTube account not connected. Please connect your YouTube account first.");
    }

    const tokenData = userTokens[0];
    console.log("Token data:", {
      id: tokenData.id,
      expiresAt: tokenData.expiresAt,
      hasAccessToken: !!tokenData.accessToken,
      hasRefreshToken: !!tokenData.refreshToken
    });

    const oauth2Client = createOAuth2Client();

    // Set the credentials
    oauth2Client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      expiry_date: tokenData.expiresAt.getTime(),
    });

    // Check if token needs refresh (add 5 minutes buffer)
    const now = new Date();
    const expiryWithBuffer = new Date(tokenData.expiresAt.getTime() - 5 * 60 * 1000);
    
    console.log("Token expiry check:", {
      now: now.toISOString(),
      expiresAt: tokenData.expiresAt.toISOString(),
      expiryWithBuffer: expiryWithBuffer.toISOString(),
      needsRefresh: now >= expiryWithBuffer
    });
    
    // FORCE REFRESH if the expiry date looks incorrect (year > 2030)
    const forceRefresh = tokenData.expiresAt.getFullYear() > 2030;
    console.log("Force refresh check:", { 
      tokenYear: tokenData.expiresAt.getFullYear(), 
      forceRefresh 
    });
    
    if (now >= expiryWithBuffer || forceRefresh) {
      console.log("Token expired, expiring soon, or has invalid expiry date - attempting refresh...");
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        console.log("Refresh response:", {
          hasAccessToken: !!credentials.access_token,
          hasRefreshToken: !!credentials.refresh_token,
          expiryDate: credentials.expiry_date
        });
        
        if (!credentials.access_token) {
          throw new Error("Failed to get new access token");
        }

        // Calculate new expiry date
        const newExpiryDate = credentials.expiry_date 
          ? new Date(credentials.expiry_date) 
          : new Date(Date.now() + 3600 * 1000); // Default to 1 hour from now

        console.log("Updating tokens in database with new expiry:", newExpiryDate.toISOString());

        // Update tokens in database
        await db
          .update(googleTokens)
          .set({
            accessToken: credentials.access_token,
            expiresAt: newExpiryDate,
            updatedAt: new Date(),
          })
          .where(eq(googleTokens.id, tokenData.id));

        // Update the OAuth client with new credentials
        oauth2Client.setCredentials({
          access_token: credentials.access_token,
          refresh_token: credentials.refresh_token || tokenData.refreshToken,
          expiry_date: newExpiryDate.getTime(),
        });

        console.log("Token refreshed successfully");
      } catch (refreshError) {
        console.error("Error refreshing token:", refreshError);
        
        // Delete the invalid tokens from database
        await db.delete(googleTokens).where(eq(googleTokens.id, tokenData.id));
        
        throw new Error("YouTube access token expired and could not be refreshed. Please reconnect your YouTube account.");
      }
    } else {
      console.log("Token is still valid, no refresh needed");
    }

    // Create YouTube client
    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client,
    });

    console.log("YouTube client created successfully");
    return youtube;
  } catch (error) {
    console.error("Error creating YouTube client:", error);
    throw error; // Re-throw to preserve the specific error message
  }
}

export async function getUserTokens(clerkUserId: string) {
  try {
    // Try to get existing user first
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

// Helper function to manually test token refresh
export async function testTokenRefresh(clerkUserId: string) {
  try {
    const user = await ensureUserExists(clerkUserId);
    const userTokens = await db
      .select()
      .from(googleTokens)
      .where(eq(googleTokens.userId, user.id))
      .limit(1);

    if (userTokens.length === 0) {
      return { success: false, error: "No tokens found" };
    }

    const tokenData = userTokens[0];
    const oauth2Client = createOAuth2Client();

    oauth2Client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      expiry_date: tokenData.expiresAt.getTime(),
    });

    const { credentials } = await oauth2Client.refreshAccessToken();
    
    return { 
      success: true, 
      oldExpiry: tokenData.expiresAt,
      newExpiry: credentials.expiry_date ? new Date(credentials.expiry_date) : null,
      hasNewAccessToken: !!credentials.access_token
    };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}
