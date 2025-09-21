import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            YouTube Companion
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Manage your YouTube videos, comments, and notes in one place
          </p>
        </div>

        <SignedOut>
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-semibold text-center text-gray-900 mb-6">
              Get Started
            </h2>
            <p className="text-gray-600 text-center mb-6">
              Sign in to access your YouTube dashboard and start managing your content.
            </p>
            <div className="flex justify-center">
              <SignInButton mode="modal">
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
                  Sign In
                </button>
              </SignInButton>
            </div>
          </div>
        </SignedOut>

        <SignedIn>
          {redirect("/dashboard")}
        </SignedIn>
      </div>
    </div>
  );
}
