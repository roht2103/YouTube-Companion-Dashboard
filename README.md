# YouTube Companion Dashboard

A comprehensive dashboard for managing YouTube videos, comments, and notes using Next.js, TypeScript, and the YouTube Data API v3.

## Features

### 🔐 Authentication
- **Clerk Authentication**: Secure sign-in/sign-up with social providers
- **User Management**: Store user profiles in PostgreSQL
- **Session Management**: Persistent authentication across app

### 📺 YouTube Integration
- **OAuth 2.0**: Secure YouTube account connection
- **Auto Token Refresh**: Automatic access token renewal
- **Scope Management**: YouTube and YouTube Force SSL permissions

### 🎥 Video Management
- **Video Details**: Fetch title, description, statistics, thumbnails
- **Edit Capabilities**: Update video title and description
- **Real-time Updates**: Live synchronization with YouTube

### 💬 Comment Management
- **List Comments**: View top-level comments with replies
- **Post Comments**: Add new comments to videos
- **Reply System**: Respond to existing comments
- **Delete Comments**: Remove your own comments

### 📝 Notes System
- **Personal Notes**: Add private notes for each video
- **CRUD Operations**: Create, read, update, delete notes
- **Video Association**: Notes linked to specific videos

### 📊 Activity Logging
- **Event Tracking**: Log all user actions
- **Audit Trail**: Complete history of changes
- **Metadata Storage**: Detailed action information

## Tech Stack

- **Frontend**: Next.js 15 with App Router, TypeScript, Tailwind CSS
- **Authentication**: Clerk
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **APIs**: YouTube Data API v3 via googleapis
- **Deployment**: Vercel-ready
- **Package Manager**: Bun

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/google/
│   │   │   ├── url/route.ts         # Generate OAuth URL
│   │   │   └── callback/route.ts     # Handle OAuth callback
│   │   ├── video/[videoId]/
│   │   │   ├── route.ts             # Get video details
│   │   │   ├── edit/route.ts        # Update video
│   │   │   ├── comments/route.ts    # Comments CRUD
│   │   │   └── notes/route.ts       # Notes for video
│   │   ├── comment/[commentId]/route.ts  # Comment operations
│   │   ├── note/[noteId]/route.ts        # Note operations
│   │   └── events/route.ts               # Activity logs
│   ├── dashboard/page.tsx            # Main dashboard
│   ├── layout.tsx                    # Root layout with Clerk
│   ├── page.tsx                      # Landing page
│   └── globals.css                   # Tailwind styles
├── components/
│   ├── ui/                          # Reusable UI components
│   ├── VideoManager.tsx             # Video management interface
│   └── YouTubeConnector.tsx         # OAuth connection button
├── lib/
│   ├── db/
│   │   ├── index.ts                 # Database connection
│   │   └── schema.ts                # Drizzle schema
│   ├── events.ts                    # Event logging utilities
│   ├── youtube.ts                   # YouTube API helpers
│   └── utils.ts                     # Utility functions
└── middleware.ts                     # Clerk route protection
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Google Tokens Table
```sql
CREATE TABLE google_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  scope TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Notes Table
```sql
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Events Table
```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  video_id TEXT,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## API Endpoints

### Authentication
- `GET /api/auth/google/url` - Generate Google OAuth consent URL
- `GET /api/auth/google/callback` - Handle OAuth callback and store tokens

### Video Management
- `GET /api/video/[videoId]` - Fetch video details
- `POST /api/video/[videoId]/edit` - Update video title/description

### Comments
- `GET /api/video/[videoId]/comments` - List comments for video
- `POST /api/video/[videoId]/comments` - Post new comment
- `POST /api/comment/[commentId]` - Reply to comment
- `DELETE /api/comment/[commentId]` - Delete comment

### Notes
- `GET /api/video/[videoId]/notes` - Get notes for video
- `POST /api/video/[videoId]/notes` - Create new note
- `PUT /api/note/[noteId]` - Update note
- `DELETE /api/note/[noteId]` - Delete note

### Events
- `GET /api/events` - Get activity logs (optional: ?videoId=xxx&limit=50)

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd youtube-companion-dashboard
bun install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Database (Neon)
DATABASE_URL=postgresql://username:password@hostname/database?sslmode=require

# Google OAuth (YouTube API)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database Setup

```bash
# Generate migrations
bun run db:generate

# Apply migrations
bun run db:migrate

# Optional: Open Drizzle Studio
bun run db:studio
```

### 4. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable YouTube Data API v3
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/api/auth/google/callback`
   - For production: `https://your-domain.com/api/auth/google/callback`
5. Copy Client ID and Client Secret to `.env.local`

### 5. Clerk Setup

1. Go to [Clerk Dashboard](https://dashboard.clerk.com/)
2. Create a new application
3. Copy publishable key and secret key to `.env.local`
4. Configure sign-in options (email, social providers, etc.)

### 6. Development

```bash
# Start development server
bun run dev

# Build for production
bun run build

# Start production server
bun run start
```

## Deployment

### Vercel Deployment

1. **Push to GitHub**: Ensure your code is in a GitHub repository

2. **Connect to Vercel**:
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository

3. **Environment Variables**:
   Add all environment variables from `.env.local` to Vercel:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `DATABASE_URL`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXT_PUBLIC_APP_URL` (set to your Vercel domain)

4. **Update OAuth Redirect**:
   - Update Google OAuth redirect URI to `https://your-vercel-domain.vercel.app/api/auth/google/callback`
   - Update Clerk allowed domains

5. **Deploy**: Vercel will automatically build and deploy

### Database Migration

```bash
# After deployment, run migrations
bun run db:migrate
```

## Usage

### 1. Sign In
- Visit the application
- Click "Sign In" and authenticate with Clerk

### 2. Connect YouTube
- Click "Connect YouTube" button
- Authorize the application with your YouTube account
- You'll be redirected back to the dashboard

### 3. Manage Videos
- Enter a YouTube video ID in the input field
- Click "Load Video" to view details
- Use tabs to navigate between:
  - **Details**: Edit title and description
  - **Comments**: View and post comments
  - **Notes**: Add personal notes
  - **Events**: View activity log

### 4. Features Available
- Edit video metadata (title, description)
- Read and post comments
- Reply to existing comments
- Delete your own comments
- Create and manage personal notes
- View comprehensive activity logs

## Development Features

### Auto Token Refresh
The application automatically refreshes YouTube access tokens when they expire, ensuring uninterrupted service.

### Event Logging
All user actions are logged with detailed metadata for audit trails and analytics.

### Error Handling
Comprehensive error handling with user-friendly messages and proper HTTP status codes.

### Type Safety
Full TypeScript implementation with strict typing for all API responses and database models.

## Troubleshooting

### Common Issues

1. **"Video not found"**
   - Verify the video ID is correct
   - Ensure the video is public or you have access

2. **OAuth Errors**
   - Check Google OAuth redirect URIs
   - Verify client credentials are correct

3. **Database Connection**
   - Confirm DATABASE_URL is correct
   - Run database migrations

4. **Clerk Issues**
   - Verify Clerk keys are correct
   - Check allowed domains in Clerk dashboard

### Logs
Check application logs in:
- Development: Browser console and terminal
- Production: Vercel Functions logs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please open an issue in the GitHub repository or contact the development team.
